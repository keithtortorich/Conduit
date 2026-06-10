import { app, BrowserWindow, ipcMain } from 'electron';
import { autoUpdater } from 'electron-updater';
import path from 'path';
import { BackendManager } from './backendManager';
import { keychainManager } from './keychain';
import { IPC_CHANNELS } from '../shared/types';

const backendManager = new BackendManager();
let mainWindow: BrowserWindow | null = null;
let isUpdating = false;

// ── Auto-Updater Configuration ─────────────────────────────────
autoUpdater.autoDownload = false;
autoUpdater.allowPrerelease = true;

function setupAutoUpdater(): void {
  autoUpdater.on('checking-for-update', () => {
    console.log('[AutoUpdater] Checking for updates...');
  });

  autoUpdater.on('update-available', (info) => {
    console.log('[AutoUpdater] Update available:', info.version);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC_CHANNELS.APP_UPDATE_AVAILABLE, info);
    }
  });

  autoUpdater.on('update-not-available', () => {
    console.log('[AutoUpdater] No updates available');
  });

  autoUpdater.on('download-progress', (progress) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC_CHANNELS.APP_UPDATE_PROGRESS, progress);
    }
  });

  autoUpdater.on('update-downloaded', () => {
    console.log('[AutoUpdater] Update downloaded, ready to install');
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC_CHANNELS.APP_UPDATE_DOWNLOADED);
    }
    isUpdating = true;
  });

  autoUpdater.on('error', (err) => {
    console.error('[AutoUpdater] Error:', err.message);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send(IPC_CHANNELS.APP_UPDATE_ERROR, { error: err.message });
    }
  });
}

function triggerUpdateDownload(): void {
  if (!isUpdating) {
    autoUpdater.downloadUpdate();
  }
}

function triggerUpdateInstall(): void {
  autoUpdater.quitAndInstall(false, true);
}

// ── Window Creation ────────────────────────────────────────────
function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: 'Conduit',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    show: false,
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ── Keychain sync helper ───────────────────────────────────────
async function syncKeychainToBackend(): Promise<void> {
  try {
    const creds = await keychainManager.getCredentials();
    const settings: Record<string, string> = {};
    
    if (creds.nvidiaApiKey) {
      settings.nvidia_api_key = creds.nvidiaApiKey;
    }
    if (creds.openrouterApiKey) {
      settings.openrouter_api_key = creds.openrouterApiKey;
    }
    
    if (Object.keys(settings).length > 0) {
      console.log('[Keychain] Syncing stored credentials to backend...');
      await backendManager.request('POST', '/api/settings', settings);
      console.log('[Keychain] Credentials synced to backend');
    }
  } catch (err) {
    console.error('[Keychain] Failed to sync to backend:', err);
  }
}

// ── IPC Handlers ───────────────────────────────────────────────
function registerIpcHandlers(): void {
  // Status
  ipcMain.handle(IPC_CHANNELS.GET_STATUS, async () => {
    try {
      return await backendManager.request('GET', '/api/status');
    } catch (err) {
      return {
        status: 'error',
        active_provider: 'unknown',
        nvidia_configured: false,
        openrouter_configured: false,
        error: String(err),
      };
    }
  });

  // Models
  ipcMain.handle(IPC_CHANNELS.GET_MODELS, async () => {
    try {
      return await backendManager.request('GET', '/api/models');
    } catch (err) {
      return { models: [], error: String(err) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.REFRESH_MODELS, async () => {
    try {
      return await backendManager.request('POST', '/api/models/refresh');
    } catch (err) {
      return { models: [], error: String(err) };
    }
  });

  // Chat
  ipcMain.handle(IPC_CHANNELS.SEND_CHAT, async (_event, request) => {
    try {
      return await backendManager.request('POST', '/api/chat', request);
    } catch (err) {
      return { error: String(err) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.SEND_CHAT_STREAM, async (event, request) => {
    try {
      await backendManager.requestStream(
        '/api/chat', request,
        (token: string) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send(IPC_CHANNELS.CHAT_TOKEN, token);
          }
        },
        (fullText: string) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send(IPC_CHANNELS.CHAT_DONE, { fullText });
          }
        },
        (err: Error) => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send(IPC_CHANNELS.CHAT_ERROR, { error: err.message });
          }
        }
      );
      return { streaming: true };
    } catch (err) {
      return { error: String(err) };
    }
  });

  // Providers
  ipcMain.handle(IPC_CHANNELS.GET_PROVIDERS, async () => {
    try {
      return await backendManager.request('GET', '/api/providers');
    } catch (err) {
      return { providers: [], active_provider: 'unknown', error: String(err) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.SWITCH_PROVIDER, async (_event, provider: string) => {
    try {
      return await backendManager.request('POST', '/api/providers/switch', { provider });
    } catch (err) {
      return { error: String(err) };
    }
  });

  // Settings (with keychain sync)
  ipcMain.handle(IPC_CHANNELS.GET_SETTINGS, async () => {
    try {
      const creds = await keychainManager.getCredentials();
      const backend = await backendManager.request<Record<string, string>>('GET', '/api/settings');
      return {
        ...backend,
        nvidia_api_key: creds.nvidiaApiKey || '',
        openrouter_api_key: creds.openrouterApiKey || '',
      };
    } catch (err) {
      return { error: String(err) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.UPDATE_SETTINGS, async (_event, settings) => {
    try {
      // Store API keys in OS keychain
      if (settings.nvidia_api_key !== undefined) {
        await keychainManager.setNvidiaApiKey(settings.nvidia_api_key);
      }
      if (settings.openrouter_api_key !== undefined) {
        await keychainManager.setOpenrouterApiKey(settings.openrouter_api_key);
      }

      // Also send to backend for API calls
      const backend = await backendManager.request('POST', '/api/settings', settings);
      return backend;
    } catch (err) {
      return { error: String(err) };
    }
  });

  // Tier
  ipcMain.handle(IPC_CHANNELS.GET_TIER, async () => {
    try {
      return await backendManager.request('GET', '/api/tier');
    } catch (err) {
      return { tier: 'free', limits: { max_providers: 1, catalog_export: false, history_retention_days: 7, max_fallback_chains: 0 }, features_locked: ['fallback_chains', 'catalog_export', 'analytics_dashboard', 'long_history'], can_upgrade: true, error: String(err) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.GET_USAGE, async () => {
    try {
      return await backendManager.request('GET', '/api/usage');
    } catch (err) {
      return { history: [], total_calls: 0, error: String(err) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.EXPORT_CATALOG, async () => {
    try {
      return await backendManager.request('GET', '/api/models/export');
    } catch (err) {
      return { error: String(err) };
    }
  });

  // Keychain IPC handlers
  ipcMain.handle(IPC_CHANNELS.KEYCHAIN_STORE, async (_event, key: string, value: string) => {
    try {
      if (key === 'nvidia-api-key') {
        await keychainManager.setNvidiaApiKey(value);
      } else if (key === 'openrouter-api-key') {
        await keychainManager.setOpenrouterApiKey(value);
      }
      return { success: true };
    } catch (err) {
      return { error: String(err) };
    }
  });

  ipcMain.handle(IPC_CHANNELS.KEYCHAIN_GET, async (_event, key: string) => {
    try {
      return await keychainManager.getCredential(key);
    } catch (err) {
      return null;
    }
  });

  ipcMain.handle(IPC_CHANNELS.KEYCHAIN_DELETE, async (_event, key: string) => {
    try {
      if (key === 'nvidia-api-key') {
        await keychainManager.setNvidiaApiKey('');
      } else if (key === 'openrouter-api-key') {
        await keychainManager.setOpenrouterApiKey('');
      }
      return { success: true };
    } catch (err) {
      return { error: String(err) };
    }
  });
}

// ── App Lifecycle ──────────────────────────────────────────────
app.whenReady().then(async () => {
  registerIpcHandlers();
  createWindow();
  setupAutoUpdater();

  // Start the Python backend
  try {
    const port = await backendManager.start();
    console.log(`Backend started on port ${port}`);

    // Sync credentials from keychain to backend
    await syncKeychainToBackend();
    
    // Notify renderer that backend is ready
    if (mainWindow) {
      mainWindow.webContents.send(IPC_CHANNELS.BACKEND_READY, { port });
    }
  } catch (err) {
    console.error('Failed to start backend:', err);
    if (mainWindow) {
      mainWindow.webContents.send(IPC_CHANNELS.BACKEND_ERROR, { error: String(err) });
    }
  }

  // Check for updates (only in production, after window is ready)
  if (app.isPackaged) {
    setTimeout(() => {
      autoUpdater.checkForUpdates().catch((err) => {
        console.log('[AutoUpdater] Check failed (expected in dev):', err.message);
      });
    }, 5000);
  }

  // Forward backend logs to renderer
  backendManager.on('log', (msg: string) => {
    if (mainWindow) {
      mainWindow.webContents.send(IPC_CHANNELS.BACKEND_LOG, msg);
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', async () => {
  await backendManager.stop();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', async () => {
  await backendManager.stop();
});