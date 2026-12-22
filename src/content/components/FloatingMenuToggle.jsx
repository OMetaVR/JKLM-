import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTheme } from '../context/ThemeContext';
import { getFloatingButtonEnabled } from '../utils/deviceDetector';
import '../styles/floatingMenuToggle.css';

const POSITION_STORAGE_KEY = 'jklm-mini-floating-toggle-position';
const BUTTON_SIZE = 44;
const EDGE_MARGIN = 10;
const EDGE_SNAP_THRESHOLD = 28;
const DRAG_THRESHOLD = 8;

const clampPosition = (x, y) => {
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - BUTTON_SIZE - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, window.innerHeight - BUTTON_SIZE - EDGE_MARGIN);
  return {
    x: Math.min(Math.max(EDGE_MARGIN, x), maxX),
    y: Math.min(Math.max(EDGE_MARGIN, y), maxY)
  };
};

const snapToEdge = (x, y) => {
  const clamped = clampPosition(x, y);
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - BUTTON_SIZE - EDGE_MARGIN);

  if (clamped.x <= EDGE_MARGIN + EDGE_SNAP_THRESHOLD) {
    clamped.x = EDGE_MARGIN;
  } else if (clamped.x >= maxX - EDGE_SNAP_THRESHOLD) {
    clamped.x = maxX;
  }

  return clamped;
};

const getDefaultPosition = () => {
  return clampPosition(
    window.innerWidth - BUTTON_SIZE - 14,
    Math.round(window.innerHeight * 0.18)
  );
};

const loadSavedPosition = () => {
  try {
    const saved = localStorage.getItem(POSITION_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (typeof parsed?.x === 'number' && typeof parsed?.y === 'number') {
        return clampPosition(parsed.x, parsed.y);
      }
    }
  } catch (e) {}
  return getDefaultPosition();
};

const FloatingMenuToggle = () => {
  const { isDark: themeIsDark, accentColor: themeAccent } = useTheme();
  const [isDark, setIsDark] = useState(themeIsDark);
  const [accentColor, setAccentColor] = useState(themeAccent);
  const [isEnabled, setIsEnabled] = useState(() => getFloatingButtonEnabled());
  const [isMenuVisible, setIsMenuVisible] = useState(() => localStorage.getItem('jklm-mini-menu-visible') === 'true');
  const [position, setPosition] = useState(() => loadSavedPosition());
  const [isDragging, setIsDragging] = useState(false);

  const buttonRef = useRef(null);
  const pointerStateRef = useRef({
    active: false,
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    startPosX: 0,
    startPosY: 0,
    moved: false
  });
  const latestPosRef = useRef(position);
  latestPosRef.current = position;

  useEffect(() => {
    const handleMenuVisibility = (e) => {
      setIsMenuVisible(Boolean(e.detail?.visible));
    };
    window.addEventListener('jklm-mini-menu-visibility-change', handleMenuVisibility);
    return () => {
      window.removeEventListener('jklm-mini-menu-visibility-change', handleMenuVisibility);
    };
  }, []);

  useEffect(() => {
    const handleSettingsChange = () => {
      setIsEnabled(getFloatingButtonEnabled());
    };
    window.addEventListener('jklm-mini-settings-change', handleSettingsChange);
    return () => {
      window.removeEventListener('jklm-mini-settings-change', handleSettingsChange);
    };
  }, []);

  useEffect(() => {
    const handleThemeChange = (e) => {
      if (typeof e.detail?.isDark === 'boolean') {
        setIsDark(e.detail.isDark);
      }
      if (e.detail?.accent) {
        setAccentColor(e.detail.accent);
      }
    };
    window.addEventListener('jklm-mini-theme-change', handleThemeChange);
    return () => {
      window.removeEventListener('jklm-mini-theme-change', handleThemeChange);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => {
        const clamped = clampPosition(prev.x, prev.y);
        return clamped.x === prev.x && clamped.y === prev.y ? prev : clamped;
      });
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  const handlePointerDown = useCallback((e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    e.stopPropagation();

    const state = pointerStateRef.current;
    state.active = true;
    state.pointerId = e.pointerId;
    state.startClientX = e.clientX;
    state.startClientY = e.clientY;
    state.startPosX = latestPosRef.current.x;
    state.startPosY = latestPosRef.current.y;
    state.moved = false;

    if (buttonRef.current && typeof buttonRef.current.setPointerCapture === 'function') {
      try {
        buttonRef.current.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
  }, []);

  const handlePointerMove = useCallback((e) => {
    const state = pointerStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const dx = e.clientX - state.startClientX;
    const dy = e.clientY - state.startClientY;

    if (!state.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      state.moved = true;
      setIsDragging(true);
    }

    if (state.moved) {
      e.preventDefault();
      const nextPos = clampPosition(state.startPosX + dx, state.startPosY + dy);
      setPosition(nextPos);
    }
  }, []);

  const finishPointer = useCallback((e, cancelled = false) => {
    const state = pointerStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const wasMoved = state.moved;
    state.active = false;
    state.pointerId = null;
    state.moved = false;
    setIsDragging(false);

    if (buttonRef.current && typeof buttonRef.current.releasePointerCapture === 'function') {
      try {
        if (buttonRef.current.hasPointerCapture(e.pointerId)) {
          buttonRef.current.releasePointerCapture(e.pointerId);
        }
      } catch (err) {}
    }

    if (wasMoved) {
      const snapped = snapToEdge(latestPosRef.current.x, latestPosRef.current.y);
      setPosition(snapped);
      localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(snapped));
      window.dispatchEvent(new CustomEvent('jklm-mini-settings-change', {
        detail: { action: 'floating-toggle-moved', position: snapped }
      }));
    } else if (!cancelled) {
      window.dispatchEvent(new CustomEvent('jklm-mini-toggle-menu', {
        detail: { visible: true }
      }));
    }
  }, []);

  const handlePointerUp = useCallback((e) => {
    finishPointer(e, false);
  }, [finishPointer]);

  const handlePointerCancel = useCallback((e) => {
    finishPointer(e, true);
  }, [finishPointer]);

  if (!isEnabled || isMenuVisible) {
    return null;
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      className={`jklm-floating-toggle ${isDragging ? 'dragging' : ''} ${isDark ? 'dark' : 'light'}`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        '--floating-accent': accentColor?.primary || '#9b59b6'
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="Open JKLM+ menu"
      title="Open JKLM+ menu (drag to move)"
    >
      <span className="jklm-floating-toggle-mark" aria-hidden="true">
        <span className="jklm-floating-toggle-letter">J</span>
        <span className="jklm-floating-toggle-plus">+</span>
      </span>
    </button>
  );
};

export default FloatingMenuToggle;
