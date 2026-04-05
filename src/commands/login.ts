import { Command } from 'commander';
import chalk from 'chalk';
import { createHash, randomBytes } from 'crypto';
import { createServer } from 'http';
import { exec } from 'child_process';
import { hostname } from 'os';
import { conf } from '../config.js';

const APP_URL = 'https://app.keeply.tools';
const API_URL = 'https://api.keeply.tools';

export function registerLoginCommand(program: Command) {
  program
    .command('login')
    .description('Authenticate with Keeply via browser (requires Plus plan)')
    .option('--force', 'Re-authenticate even if already logged in')
    .action(async (opts: { force?: boolean }) => {
      const existingKey = conf.get('apiKey');

      if (existingKey && !opts.force) {
        process.stdout.write(chalk.yellow('Already logged in. Re-authenticating will replace your current key.\n'));
        process.stdout.write(chalk.dim('Run with --force to continue.\n'));
        process.exit(0);
      }

      try {
        const apiKey = await runOAuthFlow();
        conf.set('apiKey', apiKey);
        process.stdout.write(chalk.green('\nLogged in successfully.\n'));
        process.stdout.write(chalk.dim('Run: keeply list\n'));
      } catch (err) {
        process.stderr.write(chalk.red(`\nLogin failed: ${err instanceof Error ? err.message : String(err)}\n`));
        process.exit(1);
      }
    });
}

async function runOAuthFlow(): Promise<string> {
  const { codeVerifier, codeChallenge, state } = generatePKCE();

  // Start a local HTTP server on a random available port
  const { server, port } = await startCallbackServer(state);
  const redirectUri = `http://localhost:${port}/callback`;

  const authorizeUrl = new URL(`${APP_URL}/oauth/authorize`);
  authorizeUrl.searchParams.set('client_id', 'cli');
  authorizeUrl.searchParams.set('code_challenge', codeChallenge);
  authorizeUrl.searchParams.set('code_challenge_method', 'S256');
  authorizeUrl.searchParams.set('redirect_uri', redirectUri);
  authorizeUrl.searchParams.set('state', state);

  process.stdout.write(chalk.cyan('\nOpening browser for authentication...\n'));
  process.stdout.write(chalk.dim(`If the browser doesn't open, visit:\n${authorizeUrl.toString()}\n`));
  process.stdout.write(chalk.dim('\nWaiting for authorization (Ctrl+C to cancel)...\n'));

  openBrowser(authorizeUrl.toString());

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      server.close();
      reject(new Error('Authorization timed out after 5 minutes.'));
    }, 5 * 60 * 1000);

    server.on('auth_code', async (code: string) => {
      clearTimeout(timeout);
      server.close();

      try {
        const token = await exchangeCode(code, codeVerifier, redirectUri);
        resolve(token);
      } catch (err) {
        reject(err);
      }
    });

    server.on('auth_denied', () => {
      clearTimeout(timeout);
      server.close();
      reject(new Error('Authorization denied.'));
    });
  });
}

function startCallbackServer(expectedState: string): Promise<{ server: ReturnType<typeof createServer> & { on(event: 'auth_code', cb: (code: string) => void): void; on(event: 'auth_denied', cb: () => void): void }; port: number }> {
  return new Promise((resolve, reject) => {
    const emitter = Object.assign(createServer((req, res) => {
      const url = new URL(req.url ?? '/', `http://localhost`);
      if (url.pathname !== '/callback') {
        res.end();
        return;
      }

      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      const error = url.searchParams.get('error');

      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><body style="font-family:sans-serif;text-align:center;padding:40px"><h2>Connected! You can close this tab.</h2></body></html>');

      if (state !== expectedState) {
        emitter.emit('auth_denied');
        return;
      }

      if (error || !code) {
        emitter.emit('auth_denied');
        return;
      }

      emitter.emit('auth_code', code);
    }), require('events').prototype);

    emitter.listen(0, '127.0.0.1', () => {
      const addr = emitter.address() as { port: number };
      resolve({ server: emitter as any, port: addr.port });
    });

    emitter.on('error', reject);
  });
}

async function exchangeCode(code: string, codeVerifier: string, redirectUri: string): Promise<string> {
  const body = {
    code,
    codeVerifier,
    clientId: 'cli',
    hostname: hostname(),
  };

  const res = await fetch(`${API_URL}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({})) as { message?: string };
    throw new Error(data.message ?? `Token exchange failed (${res.status})`);
  }

  const { accessToken } = await res.json() as { accessToken: string };
  return accessToken;
}

function openBrowser(url: string) {
  const platform = process.platform;
  const cmd =
    platform === 'darwin' ? `open "${url}"` :
    platform === 'win32' ? `start "" "${url}"` :
    `xdg-open "${url}"`;
  exec(cmd, (err) => {
    if (err) process.stderr.write(chalk.dim('Could not open browser automatically.\n'));
  });
}

function generatePKCE() {
  const codeVerifier = randomBytes(32).toString('base64url');
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');
  const state = randomBytes(16).toString('hex');
  return { codeVerifier, codeChallenge, state };
}
