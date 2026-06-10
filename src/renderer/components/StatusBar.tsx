import React from 'react';
import type { BackendStatus } from '@shared/types';
import { TierBadge } from './TierBadge';

interface StatusBarProps {
  status: BackendStatus | null;
  activeProvider: string;
  selectedModel: string;
  reasoningEnabled: boolean;
  backendReady: boolean;
  tier: 'free' | 'pro';
}

export const StatusBar: React.FC<StatusBarProps> = ({
  status,
  activeProvider,
  selectedModel,
  reasoningEnabled,
  backendReady,
  tier,
}) => {
  const providerLabel = activeProvider === 'nvidia' ? 'NVIDIA NIM' : 'OpenRouter';

  return (
    <div className="app-statusbar">
      <div className="statusbar-left">
        <TierBadge tier={tier} />

        <span className="status-item">
          <span className={`status-dot ${backendReady ? 'connected' : 'disconnected'}`} />
          {backendReady ? 'Connected' : 'Connecting...'}
        </span>

        <span className="status-item">
          Provider: {providerLabel}
        </span>

        {selectedModel && (
          <span className="status-item">
            Model: {selectedModel.split('/').pop()}
          </span>
        )}
      </div>

      <div className="statusbar-right">
        {reasoningEnabled && (
          <span className="reasoning-badge">
            🧠 Reasoning
          </span>
        )}

        {status && (
          <span className="status-item">
            <span className={`status-dot ${
              status.nvidia_configured ? 'connected' : 'warning'
            }`} />
            {status.nvidia_configured ? 'API Key Set' : 'No API Key'}
          </span>
        )}
      </div>
    </div>
  );
};