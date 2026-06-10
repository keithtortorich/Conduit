import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/types';

contextBridge.exposeInMainWorld('electronAPI', {
  // Status
  getStatus: () => ipcRenderer.invoke(IPC_CHANNELS.GET_STATUS),

  // Models
  getModels: () => ipcRenderer.invoke(IPC_CHANNELS.GET_MODELS),
  refreshModels: () => ipcRenderer.invoke(IPC_CHANNELS.REFRESH_MODELS),

  // Chat - non-streaming
  sendChat: (request: any) => ipcRenderer.invoke(IPC_CHANNELS.SEND_CHAT, request),

  // Chat - streaming
  sendChatStream: (request: any) => ipcRenderer.invoke(IPC_CHANNELS.SEND_CHAT_STREAM, request),
  onChatToken: (callback: (token: string) => void) => {
    const handler = (_event: any, token: string) => callback(token);
    ipcRenderer.on(IPC_CHANNELS.CHAT_TOKEN, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.CHAT_TOKEN, handler);
  },
  onChatDone: (callback: (data: { fullText: string }) => void) => {
    const handler = (_event: any, data: { fullText: string }) => callback(data);
    ipcRenderer.on(IPC_CHANNELS.CHAT_DONE, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.CHAT_DONE, handler);
  },
  onChatError: (callback: (data: { error: string }) => void) => {
    const handler = (_event: any, data: { error: string }) => callback(data);
    ipcRenderer.on(IPC_CHANNELS.CHAT_ERROR, handler);
    return () => ipcRenderer.removeListener(IPC_CHANNELS.CHAT_ERROR, handler);
  },

  // Providers
  getProviders: () => ipcRenderer.invoke(IPC_CHANNELS.GET_PROVIDERS),
  switchProvider: (provider: string) => ipcRenderer.invoke(IPC_CHANNELS.SWITCH_PROVIDER, provider),

  // Settings
  getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.GET_SETTINGS),
  updateSettings: (settings: any) => ipcRenderer.invoke(IPC_CHANNELS.UPDATE_SETTINGS, settings),

  // Tier
  getTier: () => ipcRenderer.invoke(IPC_CHANNELS.GET_TIER),
  getUsage: () => ipcRenderer.invoke(IPC_CHANNELS.GET_USAGE),
  exportCatalog: () => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_CATALOG),

  // Keychain
  keychainStore: (key: string, value: string) => ipcRenderer.invoke(IPC_CHANNELS.KEYCHAIN_STORE, key, value),
  keychainGet: (key: string) => ipcRenderer.invoke(IPC_CHANNELS.KEYCHAIN_GET, key),
  keychainDelete: (key: string) => ipcRenderer.invoke(IPC_CHANNELS.KEYCHAIN_DELETE, key),

  // Auto-updater events
  onUpdateAvailable: (callback: (info: any) => void) => {
    ipcRenderer.on(IPC_CHANNELS.APP_UPDATE_AVAILABLE, (_event, info) => callback(info));
  },
  onUpdateProgress: (callback: (progress: any) => void) => {
    ipcRenderer.on(IPC_CHANNELS.APP_UPDATE_PROGRESS, (_event, progress) => callback(progress));
  },
  onUpdateDownloaded: (callback: () => void) => {
    ipcRenderer.on(IPC_CHANNELS.APP_UPDATE_DOWNLOADED, () => callback());
  },
  onUpdateError: (callback: (err: any) => void) => {
    ipcRenderer.on(IPC_CHANNELS.APP_UPDATE_ERROR, (_event, err) => callback(err));
  },

  // Backend events
  onBackendReady: (callback: (data: any) => void) => {
    ipcRenderer.on(IPC_CHANNELS.BACKEND_READY, (_event, data) => callback(data));
  },
  onBackendError: (callback: (data: any) => void) => {
    ipcRenderer.on(IPC_CHANNELS.BACKEND_ERROR, (_event, data) => callback(data));
  },
  onBackendLog: (callback: (data: string) => void) => {
    ipcRenderer.on(IPC_CHANNELS.BACKEND_LOG, (_event, data) => callback(data));
  },
});