import React from 'react';

interface ReasoningToggleProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
}

export const ReasoningToggle: React.FC<ReasoningToggleProps> = ({ enabled, onToggle }) => {
  return (
    <div className="reasoning-toggle">
      <div className="reasoning-toggle-info">
        <div className="reasoning-toggle-label">Reasoning Mode</div>
        <div className="reasoning-toggle-desc">
          Applies reasoning_effort workaround for supported models
        </div>
      </div>
      <button
        className={`toggle-switch ${enabled ? 'active' : ''}`}
        onClick={() => onToggle(!enabled)}
        role="switch"
        aria-checked={enabled}
        aria-label="Toggle reasoning mode"
      >
        <span className="toggle-switch-knob" />
      </button>
    </div>
  );
};