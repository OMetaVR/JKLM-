const FLOATING_BUTTON_STORAGE_KEY = 'jklm-mini-floating-button-enabled';

export const isMobileDevice = () => {
  try {
    if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') {
      if (navigator.userAgentData.mobile) {
        return true;
      }
    }

    const ua = navigator.userAgent || '';
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)) {
      return true;
    }

    const hasCoarsePointer = typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches &&
      window.matchMedia('(hover: none)').matches;
    const hasTouch = (navigator.maxTouchPoints || 0) > 0;

    return hasCoarsePointer && hasTouch;
  } catch (e) {
    return false;
  }
};

export const getFloatingButtonEnabled = () => {
  const stored = localStorage.getItem(FLOATING_BUTTON_STORAGE_KEY);
  if (stored !== null) {
    return stored === 'true';
  }
  return isMobileDevice();
};

export const setFloatingButtonEnabled = (enabled) => {
  localStorage.setItem(FLOATING_BUTTON_STORAGE_KEY, String(Boolean(enabled)));
  window.dispatchEvent(new CustomEvent('jklm-mini-settings-change', {
    detail: {
      action: 'toggle-floating-button',
      floatingButtonEnabled: Boolean(enabled)
    }
  }));
};
