import React, { useState, useEffect } from 'react';
import type { AppSettings, UsageInfo } from '@shared/types';
import { ReasoningToggle } from './ReasoningToggle';
import { TierBadge } from './TierBadge';

interface SettingsPanelProps {
  settings: AppSettings | null;
  onUpdateSettings: (settings: Partial<AppSettings>) => Promise<void>;
  reasoningEnabled: boolean;
  onToggleReasoning: (enabled: boolean) => void;
  onClose: () => void;
  tier: 'free' | 'pro';
  usage: UsageInfo | null;
}

const ENTERPRISE_STORAGE_KEY = 'nim-enterprise-config';

interface EnterpriseConfig {
  onPremNimEndpoint: string;
  whiteLabelAppName: string;
  whiteLabelLogoPath: string;
}

function loadEnterpriseConfig(): EnterpriseConfig {
  try {
    const data = localStorage.getItem(ENTERPRISE_STORAGE_KEY);
    return data ? JSON.parse(data) : { onPremNimEndpoint: '', whiteLabelAppName: '', whiteLabelLogoPath: '' };
  } catch {
    return { onPremNimEndpoint: '', whiteLabelAppName: '', whiteLabelLogoPath: '' };
  }
}

function saveEnterpriseConfig(config: EnterpriseConfig): void {
  localStorage.setItem(ENTERPRISE_STORAGE_KEY, JSON.stringify(config));
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onUpdateSettings,
  reasoningEnabled,
  onToggleReasoning,
  onClose,
  tier,
  usage,
}) => {
  const [nvidiaKey, setNvidiaKey] = useState('');
  const [openrouterKey, setOpenrouterKey] = useState('');
  const [enterprise, setEnterprise] = useState<EnterpriseConfig>(loadEnterpriseConfig);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setNvidiaKey(settings.nvidia_api_key || '');
      setOpenrouterKey(settings.openrouter_api_key || '');
    }
  }, [settings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdateSettings({
        nvidia_api_key: nvidiaKey,
        openrouter_api_key: openrouterKey,
      });
      saveEnterpriseConfig(enterprise);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  const uniqueModels = usage?.history
    ? [...new Set(usage.history.map(e => e.model))].length
    : 0;

  const totalTokens = usage?.history
    ? usage.history.reduce((sum, e) => sum + (e.tokens || 0), 0)
    : 0;

  const retentionDisplay = tier === 'pro' ? 'Unlimited' : '7 days';

  return (
    <div
      className="page-view"
      style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 100,
      }}
      onClick={handleBackdropClick}
    >
      <div
        className="settings-panel"
        style={{
          width: 560,
          maxHeight: '85vh',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color)',
          boxShadow: 'var(--shadow-lg)',
        }}
      >
        <div className="settings-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="settings-title">Settings</div>
            <div className="settings-subtitle">Configure providers and preferences</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <TierBadge tier={tier} />
            <button
              onClick={onClose}
              style={{ fontSize: 20, color: 'var(--text-secondary)', cursor: 'pointer', padding: '4px 8px', background: 'none', border: 'none' }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* API Keys */}
        <div className="settings-section">
          <div className="settings-section-title">API Keys</div>
          <div className="settings-field">
            <label className="settings-label" htmlFor="nvidia-key">NVIDIA NIM API Key</label>
            <input id="nvidia-key" type="password" className="settings-input"
              placeholder="nvapi-..." value={nvidiaKey}
              onChange={(e) => setNvidiaKey(e.target.value)} />
            <p className="settings-hint">Stored securely in OS keychain. Get yours at build.nvidia.com</p>
          </div>
          <div className="settings-field">
            <label className="settings-label" htmlFor="openrouter-key">OpenRouter API Key (optional)</label>
            <input id="openrouter-key" type="password" className="settings-input"
              placeholder="sk-or-..." value={openrouterKey}
              onChange={(e) => setOpenrouterKey(e.target.value)} />
            <p className="settings-hint">Fallback provider key. Get yours at openrouter.ai</p>
          </div>
        </div>

        {/* Features */}
        <div className="settings-section">
          <div className="settings-section-title">Features</div>
          <ReasoningToggle enabled={reasoningEnabled} onToggle={onToggleReasoning} />
        </div>

        {/* Usage stats */}
        <div className="settings-section">
          <div className="settings-section-title">Usage</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{usage?.total_calls || 0}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Calls</div>
            </div>
            <div style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{uniqueModels}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Models Used</div>
            </div>
            <div style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{totalTokens.toLocaleString()}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Tokens</div>
            </div>
            <div style={{ background: 'var(--bg-tertiary)', padding: 12, borderRadius: 'var(--radius-sm)' }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>{retentionDisplay}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>History Retention</div>
            </div>
          </div>
        </div>

        {/* Enterprise stubs */}
        <div className="settings-section">
          <div className="settings-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            Enterprise
            <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 400, background: 'var(--bg-hover)', padding: '1px 6px', borderRadius: 8 }}>stub</span>
          </div>
          <div className="settings-field">
            <label className="settings-label" htmlFor="onprem-endpoint">On-prem NIM Endpoint</label>
            <input id="onprem-endpoint" type="url" className="settings-input"
              placeholder="https://nim.internal.company.com/v1"
              value={enterprise.onPremNimEndpoint}
              onChange={(e) => setEnterprise(prev => ({ ...prev, onPremNimEndpoint: e.target.value }))} />
            <p className="settings-hint">Custom NVIDIA NIM endpoint for on-premise deployments (Enterprise feature)</p>
          </div>
          <div className="settings-field">
            <label className="settings-label" htmlFor="wl-app-name">White-label App Name</label>
            <input id="wl-app-name" type="text" className="settings-input"
              placeholder="Conduit"
              value={enterprise.whiteLabelAppName}
              onChange={(e) => setEnterprise(prev => ({ ...prev, whiteLabelAppName: e.target.value }))} />
            <p className="settings-hint">Custom app name for white-label deployments (Enterprise feature)</p>
          </div>
          <div className="settings-field">
            <label className="settings-label" htmlFor="wl-logo">White-label Logo Path</label>
            <input id="wl-logo" type="text" className="settings-input"
              placeholder="/path/to/logo.png"
              value={enterprise.whiteLabelLogoPath}
              onChange={(e) => setEnterprise(prev => ({ ...prev, whiteLabelLogoPath: e.target.value }))} />
            <p className="settings-hint">Custom logo path for white-label branding (Enterprise feature)</p>
          </div>
        </div>

        <div className="settings-section" style={{ borderBottom: 'none', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button className="settings-save-btn" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : saved ? '✓ Saved' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};