import { useState, useEffect, useCallback } from 'react';
import type { ChatRequest, ModelInfo, ProviderInfo, AppSettings, BackendStatus, TierInfo, UsageInfo } from '@shared/types';

const API_BASE = 'http://127.0.0.1:8000';

export function useBackend() {
  const [backendReady, setBackendReady] = useState(false);
  const [status, setStatus] = useState<BackendStatus | null>(null);
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [activeProvider, setActiveProvider] = useState('nvidia');
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [tier, setTier] = useState<TierInfo | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if electronAPI is available (in Electron) or fall back to HTTP
  const isElectron = typeof window !== 'undefined' && window.electronAPI !== undefined;

  const fetchJson = useCallback(async (url: string, options?: RequestInit) => {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`HTTP ${response.status}: ${text}`);
    }
    return response.json();
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      let data: BackendStatus;
      if (isElectron) {
        data = await window.electronAPI.getStatus();
      } else {
        data = await fetchJson('/api/status');
      }
      setStatus(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, [isElectron, fetchJson]);

  const fetchModels = useCallback(async () => {
    try {
      setLoading(true);
      let data: { models: ModelInfo[] };
      if (isElectron) {
        data = await window.electronAPI.getModels();
      } else {
        data = await fetchJson('/api/models');
      }
      if (data.models) {
        setModels(data.models);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isElectron, fetchJson]);

  const refreshModels = useCallback(async () => {
    try {
      setLoading(true);
      let data: { models: ModelInfo[] };
      if (isElectron) {
        data = await window.electronAPI.refreshModels();
      } else {
        data = await fetchJson('/api/models/refresh', { method: 'POST' });
      }
      if (data.models) {
        setModels(data.models);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isElectron, fetchJson]);

  const fetchProviders = useCallback(async () => {
    try {
      let data: { providers: ProviderInfo[]; active_provider: string };
      if (isElectron) {
        data = await window.electronAPI.getProviders();
      } else {
        data = await fetchJson('/api/providers');
      }
      if (data.providers) {
        setProviders(data.providers);
        setActiveProvider(data.active_provider);
      }
    } catch (err: any) {
      setError(err.message);
    }
  }, [isElectron, fetchJson]);

  const switchProvider = useCallback(async (provider: string) => {
    try {
      if (isElectron) {
        await window.electronAPI.switchProvider(provider);
      } else {
        await fetchJson('/api/providers/switch', {
          method: 'POST',
          body: JSON.stringify({ provider }),
        });
      }
      setActiveProvider(provider);
      await fetchProviders();
    } catch (err: any) {
      setError(err.message);
    }
  }, [isElectron, fetchJson, fetchProviders]);

  const fetchSettings = useCallback(async () => {
    try {
      let data: AppSettings;
      if (isElectron) {
        data = await window.electronAPI.getSettings();
      } else {
        data = await fetchJson('/api/settings');
      }
      setSettings(data);
    } catch (err: any) {
      setError(err.message);
    }
  }, [isElectron, fetchJson]);

  const updateSettings = useCallback(async (newSettings: Partial<AppSettings>) => {
    try {
      let data: AppSettings;
      if (isElectron) {
        data = await window.electronAPI.updateSettings(newSettings);
      } else {
        data = await fetchJson('/api/settings', {
          method: 'POST',
          body: JSON.stringify(newSettings),
        });
      }
      setSettings(data);
      await refreshStatus();
      await fetchProviders();
    } catch (err: any) {
      setError(err.message);
    }
  }, [isElectron, fetchJson, refreshStatus, fetchProviders]);

  // Tier
  const fetchTier = useCallback(async () => {
    try {
      let data: TierInfo;
      if (isElectron) {
        data = await window.electronAPI.getTier();
      } else {
        data = await fetchJson('/api/tier');
      }
      setTier(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, [isElectron, fetchJson]);

  const fetchUsage = useCallback(async () => {
    try {
      let data: UsageInfo;
      if (isElectron) {
        data = await window.electronAPI.getUsage();
      } else {
        data = await fetchJson('/api/usage');
      }
      setUsage(data);
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, [isElectron, fetchJson]);

  const exportCatalog = useCallback(async () => {
    try {
      let data: any;
      if (isElectron) {
        data = await window.electronAPI.exportCatalog();
      } else {
        data = await fetchJson('/api/models/export', { method: 'GET' });
      }
      return data;
    } catch (err: any) {
      throw err;
    }
  }, [isElectron, fetchJson]);

  // Non-streaming chat
  const sendChat = useCallback(async (request: ChatRequest): Promise<any> => {
    try {
      if (isElectron) {
        return await window.electronAPI.sendChat(request);
      } else {
        return await fetchJson('/api/chat', {
          method: 'POST',
          body: JSON.stringify(request),
        });
      }
    } catch (err: any) {
      throw err;
    }
  }, [isElectron, fetchJson]);

  // Streaming chat
  const sendChatStream = useCallback((
    request: ChatRequest,
    callbacks: {
      onToken: (token: string) => void;
      onDone: (fullText: string) => void;
      onError: (err: Error) => void;
    }
  ): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (isElectron) {
        let fullText = '';
        const cleanupToken = window.electronAPI.onChatToken((token: string) => {
          fullText += token;
          callbacks.onToken(token);
        });
        const cleanupDone = window.electronAPI.onChatDone(() => {
          cleanupToken();
          cleanupDone();
          cleanupError();
          callbacks.onDone(fullText);
          resolve();
        });
        const cleanupError = window.electronAPI.onChatError((data) => {
          cleanupToken();
          cleanupDone();
          cleanupError();
          const err = new Error(data.error);
          callbacks.onError(err);
          reject(err);
        });
        window.electronAPI.sendChatStream({ ...request, stream: true });
      } else {
        fetch(`${API_BASE}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...request, stream: true }),
        }).then(async (response) => {
          if (!response.body) throw new Error('No response body');
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let fullText = '';
          let buffer = '';
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            for (const line of lines) {
              const trimmed = line.trim();
              if (trimmed.startsWith('data: ')) {
                const data = trimmed.slice(6);
                if (data === '[DONE]') { callbacks.onDone(fullText); resolve(); return; }
                try {
                  const parsed = JSON.parse(data);
                  const content = parsed.choices?.[0]?.delta?.content || parsed.choices?.[0]?.text || '';
                  if (content) { fullText += content; callbacks.onToken(content); }
                } catch { if (data) { fullText += data; callbacks.onToken(data); } }
              }
            }
          }
          if (fullText) callbacks.onDone(fullText);
          resolve();
        }).catch((err) => { callbacks.onError(err); reject(err); });
      }
    });
  }, [isElectron]);

  // Initial data fetch
  useEffect(() => {
    let mounted = true;
    let attempts = 0;
    const maxAttempts = 30;

    const check = async () => {
      try {
        const data = await refreshStatus();
        if (data && data.status === 'ok') {
          if (mounted) {
            setBackendReady(true);
            await fetchModels();
            await fetchProviders();
            await fetchSettings();
            await fetchTier();
            await fetchUsage();
          }
          return;
        }
      } catch { /* retry */ }
      attempts++;
      if (mounted && attempts < maxAttempts) {
        setTimeout(check, 1000 * Math.min(attempts, 5));
      }
    };
    check();
    return () => { mounted = false; };
  }, [refreshStatus, fetchModels, fetchProviders, fetchSettings, fetchTier, fetchUsage]);

  // Listen for Electron backend events
  useEffect(() => {
    if (isElectron) {
      window.electronAPI.onBackendReady(async () => {
        setBackendReady(true);
        await refreshStatus();
        await fetchModels();
        await fetchProviders();
        await fetchSettings();
        await fetchTier();
        await fetchUsage();
      });
      window.electronAPI.onBackendError((data) => { setError(data.error); });
    }
  }, [isElectron, refreshStatus, fetchModels, fetchProviders, fetchSettings, fetchTier, fetchUsage]);

  return {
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
    fetchModels,
    refreshModels,
    fetchProviders,
    switchProvider,
    fetchSettings,
    updateSettings,
    fetchTier,
    fetchUsage,
    exportCatalog,
    sendChat,
    sendChatStream,
    isElectron,
  };
}