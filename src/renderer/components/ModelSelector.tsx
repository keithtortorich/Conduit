import React from 'react';
import type { ModelInfo } from '@shared/types';

interface ModelSelectorProps {
  models: ModelInfo[];
  selectedModel: string;
  onSelectModel: (modelId: string) => void;
  onRefresh: () => void;
  onExport: () => void;
  loading: boolean;
  isPro: boolean;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  models,
  selectedModel,
  onSelectModel,
  onRefresh,
  onExport,
  loading,
  isPro,
}) => {
  const selectedModelInfo = models.find((m) => m.id === selectedModel);

  return (
    <div className="model-selector">
      <div className="sidebar-section-header">
        <span className="sidebar-section-title">Model</span>
        <button
          className="refresh-models-btn"
          onClick={onRefresh}
          disabled={loading}
          title="Refresh model list"
        >
          {loading ? '...' : '↻'}
        </button>
      </div>

      <select
        className="model-select"
        value={selectedModel}
        onChange={(e) => onSelectModel(e.target.value)}
      >
        {models.length === 0 && (
          <option value="">No models available</option>
        )}
        {models.map((model) => (
          <option key={model.id} value={model.id}>
            {model.name || model.id}
          </option>
        ))}
      </select>

      {selectedModelInfo && (
        <div className="model-info">
          <div>
            <span className="model-info-label">ID: </span>
            {selectedModelInfo.id}
          </div>
          {selectedModelInfo.owned_by && (
            <div>
              <span className="model-info-label">Provider: </span>
              {selectedModelInfo.owned_by}
            </div>
          )}
          {selectedModelInfo.context_length && (
            <div>
              <span className="model-info-label">Context: </span>
              {selectedModelInfo.context_length.toLocaleString()} tokens
            </div>
          )}
        </div>
      )}

      {models.length === 0 && !loading && (
        <div className="model-info" style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
          No models loaded. Add your API key in Settings and click ↻ to refresh.
        </div>
      )}

      {/* Export catalog button */}
      <div style={{ marginTop: 8 }}>
        <button
          onClick={onExport}
          disabled={!isPro}
          title={isPro ? 'Export model catalog as JSON' : 'Upgrade to Pro to export catalog'}
          style={{
            width: '100%',
            padding: '5px 10px',
            fontSize: 12,
            color: isPro ? 'var(--accent)' : 'var(--text-muted)',
            background: isPro ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
            border: `1px solid ${isPro ? 'var(--accent)' : 'var(--border-color)'}`,
            borderRadius: 'var(--radius-sm)',
            cursor: isPro ? 'pointer' : 'not-allowed',
            opacity: isPro ? 1 : 0.6,
          }}
        >
          📥 Export Catalog {!isPro && '· Pro'}
        </button>
      </div>
    </div>
  );
};