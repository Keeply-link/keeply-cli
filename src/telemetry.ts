import { conf } from './config.js';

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
