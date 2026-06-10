/**
 * OS Keychain integration for Conduit.
 * Uses keytar to securely store API keys in the OS credential manager
 * (macOS Keychain, Windows Credential Vault, Linux libsecret).
 */

import keytar from 'keytar';

const SERVICE_NAME = 'nim-agent-desktop';

const KEYCHAIN_KEYS = {
  NVIDIA_API_KEY: 'nvidia-api-key',
  OPENROUTER_API_KEY: 'openrouter-api-key',
} as const;

export interface StoredCredentials {
  nvidiaApiKey: string;
  openrouterApiKey: string;
}

export class KeychainManager {
  /**
   * Get all stored API keys from the OS keychain.
   */
  async getCredentials(): Promise<StoredCredentials> {
    const [nvidiaApiKey, openrouterApiKey] = await Promise.all([
      keytar.getPassword(SERVICE_NAME, KEYCHAIN_KEYS.NVIDIA_API_KEY),
      keytar.getPassword(SERVICE_NAME, KEYCHAIN_KEYS.OPENROUTER_API_KEY),
    ]);

    return {
      nvidiaApiKey: nvidiaApiKey || '',
      openrouterApiKey: openrouterApiKey || '',
    };
  }

  /**
   * Store the NVIDIA NIM API key in the OS keychain.
   */
  async setNvidiaApiKey(apiKey: string): Promise<void> {
    if (apiKey) {
      await keytar.setPassword(SERVICE_NAME, KEYCHAIN_KEYS.NVIDIA_API_KEY, apiKey);
    } else {
      await keytar.deletePassword(SERVICE_NAME, KEYCHAIN_KEYS.NVIDIA_API_KEY);
    }
  }

  /**
   * Store the OpenRouter API key in the OS keychain.
   */
  async setOpenrouterApiKey(apiKey: string): Promise<void> {
    if (apiKey) {
      await keytar.setPassword(SERVICE_NAME, KEYCHAIN_KEYS.OPENROUTER_API_KEY, apiKey);
    } else {
      await keytar.deletePassword(SERVICE_NAME, KEYCHAIN_KEYS.OPENROUTER_API_KEY);
    }
  }

  /**
   * Delete all stored credentials from the OS keychain.
   */
  async clearCredentials(): Promise<void> {
    await Promise.all([
      keytar.deletePassword(SERVICE_NAME, KEYCHAIN_KEYS.NVIDIA_API_KEY),
      keytar.deletePassword(SERVICE_NAME, KEYCHAIN_KEYS.OPENROUTER_API_KEY),
    ]);
  }

  /**
   * Check if a specific credential exists in the keychain.
   */
  async hasCredential(key: string): Promise<boolean> {
    const password = await keytar.getPassword(SERVICE_NAME, key);
    return password !== null;
  }

  /**
   * Get a single credential by key.
   */
  async getCredential(key: string): Promise<string | null> {
    return keytar.getPassword(SERVICE_NAME, key);
  }
}

export const keychainManager = new KeychainManager();
export { KEYCHAIN_KEYS };