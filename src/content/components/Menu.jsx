import React, { useState, useEffect } from 'react';
import NavPanel from './NavPanel';
import PanelContainer from './PanelContainer';
import { getFloatingButtonEnabled } from '../utils/deviceDetector';
import '../styles/menu.css';

const Menu = ({ isVisible: propIsVisible, onToggle }) => {
    const [isVisible, setIsVisible] = useState(() => {
        const stored = localStorage.getItem('jklm-mini-menu-visible');
        return stored !== null ? stored === 'true' : propIsVisible;
    });
    const [floatingButtonEnabled, setFloatingButtonEnabled] = useState(() => getFloatingButtonEnabled());

    useEffect(() => {
        const handleVisibilityChange = (e) => {
            if (typeof e.detail?.visible === 'boolean') {
                setIsVisible(e.detail.visible);
            }
        };
        window.addEventListener('jklm-mini-menu-visibility-change', handleVisibilityChange);
        return () => {
            window.removeEventListener('jklm-mini-menu-visibility-change', handleVisibilityChange);
        };
    }, []);

    useEffect(() => {
        const handleSettingsChange = () => {
            setFloatingButtonEnabled(getFloatingButtonEnabled());
        };
        window.addEventListener('jklm-mini-settings-change', handleSettingsChange);
        return () => {
            window.removeEventListener('jklm-mini-settings-change', handleSettingsChange);
        };
    }, []);

    useEffect(() => {
        setIsVisible(propIsVisible);
    }, [propIsVisible]);

    const [activePanels, setActivePanels] = useState(() => {
        const stored = localStorage.getItem('jklm-mini-active-panels');
        return stored ? JSON.parse(stored) : [];
    });

    useEffect(() => {
        localStorage.setItem('jklm-mini-active-panels', JSON.stringify(activePanels));
    }, [activePanels]);

    const handleSelectPanel = (panelId) => {
        setActivePanels(prev => {
            if (prev.includes(panelId)) {
                return prev.filter(id => id !== panelId);
            } else {
                return [...prev, panelId];
            }
        });
    };

    const handleCloseMenu = () => {
        if (onToggle) {
            onToggle(false);
        } else {
            window.dispatchEvent(new CustomEvent('jklm-mini-toggle-menu', {
                detail: { visible: false }
            }));
        }
    };

    const handleBackdropClick = (e) => {
        if (floatingButtonEnabled && e.target === e.currentTarget) {
            handleCloseMenu();
        }
    };

    return (
        <div
            className={`jklm-mini ${isVisible ? 'visible' : ''}`}
            onClick={handleBackdropClick}
        >
            <div className="jklm-menu-container">
                <NavPanel 
                    onSelectPanel={handleSelectPanel} 
                    activePanels={activePanels}
                    onClose={handleCloseMenu}
                />
                {activePanels.length > 0 && (
                    <PanelContainer activePanels={activePanels} />
                )}
            </div>
        </div>
    );
};

export default Menu;