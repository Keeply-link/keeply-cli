import chalk from 'chalk';
import { conf } from './config.js';

/** Tells the user about telemetry, once, when they connect their account. */
export function showTelemetryNotice(): void {
  if (conf.get('telemetryNoticeSeen')) return;
  process.stdout.write(
    chalk.dim(
      '\n  Keeply CLI sends the command name, version, and platform after each run.\n  No URLs, arguments, or personal data are sent.\n  To opt out: keeply config telemetry off\n\n',
    ),
  );
  conf.set('telemetryNoticeSeen', true);
}

export async function sendTelemetry(command: string, version: string): Promise<void> {
  if (!conf.get('telemetryEnabled')) return;

  const apiKey = conf.get('apiKey');
  const apiUrl = conf.get('apiUrl');
  if (!apiKey) return;

  try {
    await fetch(`${apiUrl}/telemetry/cli`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `ApiKey ${apiKey}`,
      },
      body: JSON.stringify({ command, version, platform: process.platform }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Fire-and-forget — never surface telemetry errors to the user
  }
}
