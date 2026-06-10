import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { ChatMessage, ModelInfo } from '@shared/types';
import { useBackend } from './hooks/useBackend';
import { SetupScreen } from './components/SetupScreen';
import { ChatInterface } from './components/ChatInterface';
import { ModelSelector } from './components/ModelSelector';
import { ProviderSwitcher } from './components/ProviderSwitcher';
import { StatusBar } from './components/StatusBar';
import { SettingsPanel } from './components/SettingsPanel';
import { UpgradeModal } from './components/UpgradeModal';
import { OfflineBanner } from './components/OfflineBanner';

// Cache key for model list in localStorage
const MODELS_CACHE_KEY = 'nim-models-cache';

function loadCachedModels(): ModelInfo[] {
  try {
    const data = localStorage.getItem(MODELS_CACHE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveModelsCache(models: ModelInfo[]): void {
  try {
    localStorage.setItem(MODELS_CACHE_KEY, JSON.stringify(models));
  } catch { /* ignore quota errors */ }
}

const App: React.FC = () => {
  const {
    backendReady,
    status,
    models,
    providers,
    activeProvider,
    settings,
    tier,
    usage,
    loading,
    error,
    refreshStatus,
    refreshModels,
    switchProvider,
    updateSettings,
    fetchModels,
    fetchProviders,
    fetchTier,
    fetchUsage,
    exportCatalog,
    sendChatStream,
    sendChat,
  } = useBackend();

  const [showSetup, setShowSetup] = useState(true);
  const [selectedModel, setSelectedModel] = useState('');
  const [reasoningEnabled, setReasoningEnabled] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isWaiting, setIsWaiting] = useState(false);
  const [upgradeFeature, setUpgradeFeature] = useState<string | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);
  const [cachedModels, setCachedModels] = useState<ModelInfo[]>(loadCachedModels);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isPro = tier?.is_pro ?? false;
  const maxProviders = tier?.limits?.max_providers ?? 1;

  // Determine if we're offline
  const effectiveModels = models.length > 0 ? models : cachedModels;
  const isOffline = !backendReady || backendOffline;

  // Auto-select first model when models load
  useEffect(() => {
    if (effectiveModels.length > 0 && !selectedModel) {
      const defaultModel = effectiveModels.find(m => m.name?.toLowerCase().includes('hermes'))
        || effectiveModels.find(m => m.name?.toLowerCase().includes('llama'))
        || effectiveModels[0];
      if (defaultModel) {
        setSelectedModel(defaultModel.id);
      }
    }
  }, [effectiveModels, selectedModel]);

  // Cache models when they load from backend
  useEffect(() => {
    if (models.length > 0) {
      saveModelsCache(models);
      setCachedModels(models);
    }
  }, [models]);

  // Check if we need to show setup screen
  useEffect(() => {
    if (backendReady && status) {
      if (status.nvidia_configured) {
        setShowSetup(false);
        setBackendOffline(false);
      }
    }
  }, [backendReady, status]);

  // Track backend connectivity
  useEffect(() => {
    if (backendReady && status?.status === 'ok') {
      setBackendOffline(false);
    } else if (backendReady && status?.status === 'error') {
      setBackendOffline(true);
    } else if (!backendReady && error) {
      setBackendOffline(true);
    }
  }, [backendReady, status, error]);

  const handleRetryBackend = useCallback(async () => {
    setBackendOffline(false);
    try {
      const data = await refreshStatus();
      if (data && data.status === 'ok') {
        await fetchModels();
        await fetchProviders();
        await fetchTier();
        await fetchUsage();
        setBackendOffline(false);
      } else {
        setBackendOffline(true);
        // Schedule auto-retry
        if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
        retryTimerRef.current = setTimeout(handleRetryBackend, 5000);
      }
    } catch {
      setBackendOffline(true);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(handleRetryBackend, 5000);
    }
  }, [refreshStatus, fetchModels, fetchProviders, fetchTier, fetchUsage]);

  const handleSetupComplete = useCallback(async (apiKey: string) => {
    if (apiKey) {
      await updateSettings({ nvidia_api_key: apiKey });
    }
    setShowSetup(false);
    try {
      await fetchModels();
      await fetchProviders();
      await fetchTier();
      await fetchUsage();
    } catch {
      setBackendOffline(true);
    }
  }, [updateSettings, fetchModels, fetchProviders, fetchTier, fetchUsage]);

  const handleExportCatalog = useCallback(async () => {
    if (!isPro) {
      setUpgradeFeature('Catalog export');
      return;
    }
    try {
      const data = await exportCatalog();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `nim-catalog-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error('Export failed:', err);
    }
  }, [isPro, exportCatalog]);

  const handleSendMessage = useCallback(async (content: string) => {
    if (!selectedModel || isOffline) return;

    const userMessage: ChatMessage = {
      role: 'user', content, timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);

    const pendingAssistant: ChatMessage = {
      role: 'assistant', content: '', timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, pendingAssistant]);
    setIsWaiting(true);

    const chatMessages = messages
      .filter(m => m.role !== 'system')
      .concat(userMessage)
      .map(m => ({ role: m.role, content: m.content }));

    if (reasoningEnabled) {
      chatMessages.unshift({
        role: 'system',
        content: 'You are a helpful AI assistant with advanced reasoning capabilities. Please think step by step and provide thorough reasoning in your responses.',
      });
    }

    const request = {
      model: selectedModel,
      messages: chatMessages,
      stream: true,
      provider: activeProvider,
    };

    try {
      await sendChatStream(request, {
        onToken: (token: string) => {
          setMessages((prev) => {
            const updated = [...prev];
            const lastIdx = updated.length - 1;
            if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
              updated[lastIdx] = { ...updated[lastIdx], content: updated[lastIdx].content + token };
            }
            return updated;
          });
        },
        onDone: () => setIsWaiting(false),
        onError: async (err: Error) => {
          try {
            const response = await sendChat({ model: selectedModel, messages: chatMessages, stream: false, provider: activeProvider });
            let content = '';
            if (response.error) content = `Error: ${response.error}`;
            else if (response.choices?.[0]?.message?.content) content = response.choices[0].message.content;
            else content = 'Received unexpected response format';
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                updated[lastIdx] = { ...updated[lastIdx], content };
              }
              return updated;
            });
          } catch (fallbackErr: any) {
            setMessages((prev) => {
              const updated = [...prev];
              const lastIdx = updated.length - 1;
              if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                updated[lastIdx] = { ...updated[lastIdx], content: `⚠️ Error: ${fallbackErr.message || 'Failed to get response'}` };
              }
              return updated;
            });
          } finally {
            setIsWaiting(false);
          }
        },
      });
    } catch (err: any) {
      setMessages((prev) => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
          updated[lastIdx] = { ...updated[lastIdx], content: `⚠️ Error: ${err.message || 'Failed to get response from backend'}` };
        }
        return updated;
      });
      setIsWaiting(false);
    }
  }, [selectedModel, messages, reasoningEnabled, sendChatStream, sendChat, activeProvider, isOffline]);

  // Show setup screen when API key not configured
  if (showSetup && backendReady && status && !status.nvidia_configured) {
    return <SetupScreen onComplete={handleSetupComplete} />;
  }

  // Show loading while backend is connecting (first time)
  if (!backendReady && !error) {
    return (
      <div className="setup-screen">
        <div className="setup-card" style={{ textAlign: 'center' }}>
          <div className="setup-logo">⚡</div>
          <h1 className="setup-title">Conduit</h1>
          <p className="setup-subtitle">Starting backend...</p>
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16 }}>
            <div className="loading-spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      {/* Offline banner */}
      <OfflineBanner
        isOffline={isOffline}
        message={error ? `Backend offline: ${error}` : 'Backend is unreachable — working with cached models'}
        onRetry={handleRetryBackend}
      />

      {/* Header */}
      <div className="app-header">
        <div className="app-header-left">
          <span style={{ fontSize: 18 }}>⚡</span>
          <span className="app-title">Conduit</span>
        </div>
        <div className="app-header-right">
          {reasoningEnabled && <span className="reasoning-badge">🧠 Reasoning</span>}
          {isOffline && (
            <span style={{ fontSize: 12, color: 'var(--accent-yellow)', fontWeight: 500 }}>
              Offline
            </span>
          )}
          <button
            onClick={() => setShowSettings(true)}
            style={{
              padding: '6px 12px', fontSize: 13, color: 'var(--text-secondary)',
              background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            }}
          >
            ⚙️ Settings
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="app-content">
        {/* Sidebar */}
        <div className="app-sidebar">
          <div className="sidebar-section">
            <ModelSelector
              models={effectiveModels}
              selectedModel={selectedModel}
              onSelectModel={setSelectedModel}
              onRefresh={refreshModels}
              onExport={handleExportCatalog}
              loading={loading}
              isPro={isPro}
            />
          </div>

          <div className="sidebar-section">
            <ProviderSwitcher
              providers={providers}
              activeProvider={activeProvider}
              onSwitch={switchProvider}
              maxProviders={maxProviders}
              isPro={isPro}
            />
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-header">
              <span className="sidebar-section-title">Conversation</span>
              <button
                onClick={() => setMessages([])}
                className="refresh-models-btn"
                title="Clear conversation"
              >
                ✕ Clear
              </button>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {messages.length} message{messages.length !== 1 ? 's' : ''}
            </div>
          </div>

          <div className="sidebar-section" style={{ flex: 1 }} />
        </div>

        {/* Main chat area */}
        <div className="app-main">
          {isOffline ? (
            <div className="chat-empty">
              <div className="chat-empty-icon">🔌</div>
              <div className="chat-empty-text">Backend Offline</div>
              <div className="chat-empty-hint">
                The Python backend is not running. Models are cached locally — select one to browse, but chatting requires the backend.
              </div>
              <button
                onClick={handleRetryBackend}
                style={{
                  marginTop: 16,
                  padding: '8px 20px',
                  background: 'var(--accent)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 'var(--radius)',
                  fontSize: 14,
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                🔄 Retry Connection
              </button>
            </div>
          ) : (
            <ChatInterface
              selectedModel={selectedModel}
              activeProvider={activeProvider}
              reasoningEnabled={reasoningEnabled}
              onSendMessage={handleSendMessage}
              messages={messages}
              isWaiting={isWaiting}
            />
          )}
        </div>
      </div>

      {/* Status bar */}
      <StatusBar
        status={status}
        activeProvider={activeProvider}
        selectedModel={selectedModel}
        reasoningEnabled={reasoningEnabled}
        backendReady={backendReady}
        tier={tier?.tier ?? 'free'}
      />

      {/* Settings modal */}
      {showSettings && (
        <SettingsPanel
          settings={settings}
          onUpdateSettings={updateSettings}
          reasoningEnabled={reasoningEnabled}
          onToggleReasoning={setReasoningEnabled}
          onClose={() => setShowSettings(false)}
          tier={tier?.tier ?? 'free'}
          usage={usage}
        />
      )}

      {/* Upgrade modal */}
      {upgradeFeature && (
        <UpgradeModal
          feature={upgradeFeature}
          onClose={() => setUpgradeFeature(null)}
          onLearnMore={() => setUpgradeFeature(null)}
        />
      )}
    </div>
  );
};

export default App;