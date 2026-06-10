// Shared types between main process and renderer

export interface ModelInfo {
  id: string;
  name: string;
  provider: string;
  owned_by?: string;
  context_length?: number;
  metadata?: Record<string, unknown>;
}

export interface ProviderInfo {
  id: string;
  name: string;
  is_configured: boolean;
}

export interface ProviderList {
  providers: ProviderInfo[];
  active_provider: string;
}

export interface AppSettings {
  nvidia_api_key: string;
  openrouter_api_key: string;
  active_provider: string;
}

export interface RateLimitInfo {
  current_rpm: number;
  limit_rpm: number;
  remaining: number;
}

export interface BackendStatus {
  status: string;
  active_provider: string;
  nvidia_configured: boolean;
  openrouter_configured: boolean;
  rate_limit?: RateLimitInfo;
  error?: string;
}

// Tier system types
export interface TierLimit {
  max_providers: number;
  max_fallback_chains: number;
  catalog_export: boolean;
  history_retention_days: number;
  multi_provider_routing: boolean;
  team_analytics: boolean;
}

export interface TierInfo {
  tier: 'free' | 'pro';
  limits: TierLimit;
  is_pro: boolean;
}

export interface UsageEntry {
  timestamp: string;
  model: string;
  provider: string;
  tokens: number;
}

export interface UsageInfo {
  history: UsageEntry[];
  total_calls: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
}

export interface ChatRequest {
  model: string;
  messages: { role: string; content: string }[];
  stream?: boolean;
  provider?: string | null;
}

export interface ChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// IPC channel names
export const IPC_CHANNELS = {
  GET_STATUS: 'get-status',
  GET_MODELS: 'get-models',
  REFRESH_MODELS: 'refresh-models',
  SEND_CHAT: 'send-chat',
  SEND_CHAT_STREAM: 'send-chat-stream',
  CHAT_TOKEN: 'chat-token',
  CHAT_DONE: 'chat-done',
  CHAT_ERROR: 'chat-error',
  GET_PROVIDERS: 'get-providers',
  SWITCH_PROVIDER: 'switch-provider',
  GET_SETTINGS: 'get-settings',
  UPDATE_SETTINGS: 'update-settings',
  GET_TIER: 'get-tier',
  GET_USAGE: 'get-usage',
  EXPORT_CATALOG: 'export-catalog',
  KEYCHAIN_STORE: 'keychain-store',
  KEYCHAIN_GET: 'keychain-get',
  KEYCHAIN_DELETE: 'keychain-delete',
  BACKEND_READY: 'backend-ready',
  BACKEND_ERROR: 'backend-error',
  BACKEND_LOG: 'backend-log',
  APP_UPDATE_AVAILABLE: 'app-update-available',
  APP_UPDATE_PROGRESS: 'app-update-progress',
  APP_UPDATE_DOWNLOADED: 'app-update-downloaded',
  APP_UPDATE_ERROR: 'app-update-error',
} as const;