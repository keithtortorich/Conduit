import React from 'react';
import type { ProviderInfo } from '@shared/types';

interface ProviderSwitcherProps {
  providers: ProviderInfo[];
  activeProvider: string;
  onSwitch: (providerId: string) => void;
  maxProviders: number;
  isPro: boolean;
}

export const ProviderSwitcher: React.FC<ProviderSwitcherProps> = ({
  providers,
  activeProvider,
  onSwitch,
  maxProviders,
  isPro,
}) => {
  const configuredCount = providers.filter(p => p.is_configured).length;

  return (
    <div className="provider-switcher">
      <div className="sidebar-section-header">
        <span className="sidebar-section-title">Provider</span>
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {configuredCount}/{maxProviders}
          {!isPro && <span title="Upgrade to Pro for more providers"> · <button
            onClick={() => {}}
            style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', fontSize: 11, padding: 0 }}
          >upgrade</button></span>}
        </span>
      </div>

      <select
        className="provider-select"
        value={activeProvider}
        onChange={(e) => onSwitch(e.target.value)}
      >
        {providers.map((p) => (
          <option key={p.id} value={p.id} disabled={!p.is_configured}>
            {p.name} {!p.is_configured ? '(not configured)' : ''}
          </option>
        ))}
      </select>

      {providers.length === 0 && (
        <div className="provider-status" style={{ color: 'var(--text-muted)' }}>
          No providers available
        </div>
      )}
    </div>
  );
};