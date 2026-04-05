import Conf from 'conf';
import { homedir } from 'os';
import { join } from 'path';

interface Schema {
  apiKey: string;
  apiUrl: string;
  updateLastChecked: number;
  updateLatestVersion: string;
  telemetryEnabled: boolean;
  telemetryNoticeSeen: boolean;
}

export const conf = new Conf<Schema>({
  projectName: 'keeply-cli',
  cwd: join(homedir(), '.config', 'keeply-cli'),
  defaults: {
    apiKey: '',
    apiUrl: 'https://api.keeply.tools',
    updateLastChecked: 0,
    updateLatestVersion: '',
    telemetryEnabled: true,
    telemetryNoticeSeen: false,
  },
});

export interface ApiConfig {
  apiKey: string;
  apiUrl: string;
}

export function getConfig(): ApiConfig {
  return {
    apiKey: conf.get('apiKey'),
    apiUrl: conf.get('apiUrl'),
  };
}

export function requireConfig(): ApiConfig {
  const config = getConfig();
  if (!config.apiKey) {
    console.error('Not configured. Run: keeply login  (or: keeply config set-key <api-key>)');
    process.exit(1);
  }
  return config;
}
