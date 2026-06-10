import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import path from 'path';
import http from 'http';
import fs from 'fs';

export class BackendManager extends EventEmitter {
  private process: ChildProcess | null = null;
  private port: number = 8000;
  private ready: boolean = false;
  private backendPath: string = '';
  private buffer: string = '';

  constructor() {
    super();
    // In development, the backend is in the sibling directory
    // In production (packaged), it's in the extraResources folder
    this.backendPath = this.resolveBackendPath();
  }

  private resolveBackendPath(): string {
    // In development mode
    const devPath = path.join(__dirname, '..', '..', '..', 'backend');
    // In production (packaged electron app)
    const prodPath = path.join(process.resourcesPath || '', 'backend');
    
    // Check which path exists
    if (fs.existsSync(path.join(devPath, 'main.py'))) {
      return devPath;
    }
    return prodPath;
  }

  async start(): Promise<number> {
    return new Promise((resolve, reject) => {
      const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
      
      // Try the venv python first
      const venvPython = path.join(this.backendPath, 'venv', 'bin', 'python3');
      const python = fs.existsSync(venvPython) ? venvPython : pythonCmd;

      console.log(`[BackendManager] Starting backend with: ${python}`);
      console.log(`[BackendManager] Backend path: ${this.backendPath}`);

      const env = {
        ...process.env,
        PYTHONUNBUFFERED: '1',
      };

      this.process = spawn(python, ['main.py'], {
        cwd: this.backendPath,
        env,
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let started = false;

      this.process.stdout?.on('data', (data: Buffer) => {
        const output = data.toString();
        console.log(`[Backend] ${output.trim()}`);
        this.emit('log', output.trim());

        // Accumulate buffer to handle partial line reads
        this.buffer += output;

        // Parse BACKEND_PORT:{port} format (primary - used by updated backend)
        if (!started) {
          const portMatch = this.buffer.match(/BACKEND_PORT[=:](\d+)/);
          if (portMatch) {
            started = true;
            this.port = parseInt(portMatch[1], 10);
            this.ready = true;
            this.buffer = '';
            console.log(`[BackendManager] Backend ready on port ${this.port}`);
            this.emit('ready', this.port);
            resolve(this.port);
            return;
          }
        }

        // Parse port from uvicorn output: "Uvicorn running on http://0.0.0.0:8000"
        if (!started) {
          const portMatch = output.match(/Uvicorn running on .*?:(\d+)/);
          if (portMatch) {
            started = true;
            this.port = parseInt(portMatch[1], 10);
            this.ready = true;
            console.log(`[BackendManager] Backend ready on port ${this.port}`);
            this.emit('ready', this.port);
            resolve(this.port);
            return;
          }
        }

        // Also check for "Application startup complete"
        if (output.includes('Application startup complete') && !started) {
          started = true;
          this.ready = true;
          console.log(`[BackendManager] Backend ready (startup complete)`);
          this.emit('ready', this.port);
          resolve(this.port);
        }
      });

      this.process.stderr?.on('data', (data: Buffer) => {
        const output = data.toString();
        console.error(`[Backend:err] ${output.trim()}`);
        this.emit('log', `[ERROR] ${output.trim()}`);

        // Sometimes uvicorn logs port info to stderr
        if (!started) {
          const portMatch = output.match(/BACKEND_PORT[=:](\d+)/);
          if (portMatch) {
            started = true;
            this.port = parseInt(portMatch[1], 10);
            this.ready = true;
            this.emit('ready', this.port);
            resolve(this.port);
            return;
          }
        }

        if (!started) {
          const portMatch = output.match(/Uvicorn running on .*?:(\d+)/);
          if (portMatch) {
            started = true;
            this.port = parseInt(portMatch[1], 10);
            this.ready = true;
            this.emit('ready', this.port);
            resolve(this.port);
          }
        }
      });

      this.process.on('error', (err) => {
        console.error(`[BackendManager] Failed to start backend:`, err);
        this.emit('error', err);
        reject(err);
      });

      this.process.on('exit', (code, signal) => {
        console.log(`[BackendManager] Backend exited with code ${code}, signal ${signal}`);
        this.ready = false;
        this.emit('exit', code, signal);
      });

      // Timeout after 15 seconds
      setTimeout(() => {
        if (!started) {
          console.log('[BackendManager] Backend start timeout - assuming port 8000');
          started = true;
          this.port = 8000;
          this.ready = true;
          this.emit('ready', this.port);
          resolve(this.port);
        }
      }, 15000);
    });
  }

  isReady(): boolean {
    return this.ready;
  }

  getPort(): number {
    return this.port;
  }

  getBaseUrl(): string {
    return `http://127.0.0.1:${this.port}`;
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    return new Promise((resolve, reject) => {
      const url = new URL(path, this.getBaseUrl());
      
      const options: http.RequestOptions = {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', (chunk: Buffer) => {
          data += chunk.toString();
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve(parsed as T);
          } catch {
            resolve(data as unknown as T);
          }
        });
      });

      req.on('error', (err) => {
        reject(err);
      });

      if (body) {
        req.write(JSON.stringify(body));
      }

      req.end();
    });
  }

  /**
   * SSE streaming request for chat.
   * Calls onToken for each SSE data chunk and onDone when complete.
   */
  async requestStream(
    path: string,
    body: unknown,
    onToken: (token: string) => void,
    onDone: (fullText: string) => void,
    onError: (err: Error) => void
  ): Promise<void> {
    const url = new URL(path, this.getBaseUrl());
    
    const options: http.RequestOptions = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream',
      },
    };

    const req = http.request(options, (res) => {
      let fullText = '';
      let buffer = '';

      res.on('data', (chunk: Buffer) => {
        buffer += chunk.toString();
        
        // Parse SSE format: "data: {...}\n\n"
        const lines = buffer.split('\n');
        // Keep the last incomplete line in buffer
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (trimmed.startsWith('data: ')) {
            const data = trimmed.slice(6);
            if (data === '[DONE]') {
              onDone(fullText);
              return;
            }
            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content || 
                             parsed.choices?.[0]?.text || '';
              if (content) {
                fullText += content;
                onToken(content);
              }
            } catch {
              // Non-JSON data line
              if (data) {
                fullText += data;
                onToken(data);
              }
            }
          }
        }
      });

      res.on('end', () => {
        if (fullText) {
          onDone(fullText);
        }
      });
    });

    req.on('error', (err) => {
      onError(err);
    });

    req.write(JSON.stringify(body));
    req.end();
  }

  async stop(): Promise<void> {
    if (this.process) {
      this.process.kill('SIGTERM');
      // Wait a bit then force kill
      setTimeout(() => {
        if (this.process) {
          this.process.kill('SIGKILL');
        }
      }, 3000);
      this.process = null;
      this.ready = false;
    }
  }
}