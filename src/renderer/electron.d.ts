export {};

declare global {
  interface Window {
    electronAPI: {
      getStatus: () => Promise<any>;
      getModels: () => Promise<any>;
      refreshModels: () => Promise<any>;
      sendChat: (request: any) => Promise<any>;
      sendChatStream: (request: any) => Promise<any>;
      onChatToken: (callback: (token: string) => void) => () => void;
      onChatDone: (callback: (data: { fullText: string }) => void) => () => void;
      onChatError: (callback: (data: { error: string }) => void) => () => void;
      getProviders: () => Promise<any>;
      switchProvider: (provider: string) => Promise<any>;
      getSettings: () => Promise<any>;
      updateSettings: (settings: any) => Promise<any>;
      getTier: () => Promise<any>;
      getUsage: () => Promise<any>;
      exportCatalog: () => Promise<any>;
      keychainStore: (key: string, value: string) => Promise<void>;
      keychainGet: (key: string) => Promise<string | null>;
      keychainDelete: (key: string) => Promise<void>;
      onUpdateAvailable: (callback: (info: any) => void) => void;
      onUpdateProgress: (callback: (progress: any) => void) => void;
      onUpdateDownloaded: (callback: () => void) => void;
      onUpdateError: (callback: (err: any) => void) => void;
      onBackendReady: (callback: (data: any) => void) => void;
      onBackendError: (callback: (data: any) => void) => void;
      onBackendLog: (callback: (data: string) => void) => void;
    };
  }
}