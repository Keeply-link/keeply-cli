import Conf from 'conf';
import { homedir } from 'os';
import { join } from 'path';

interface Schema {
  apiKey: string;
  apiUrl: string;
}

export const conf = new Conf<Schema>({
  projectName: 'keeply-cli',
  cwd: join(homedir(), '.config', 'keeply-cli'),
  defaults: {
    apiKey: '',
    apiUrl: 'https://api.keeply.tools',
  },
});

export function getConfig(): Schema {
  return {
    apiKey: conf.get('apiKey'),
    apiUrl: conf.get('apiUrl'),
  };
}

export function requireConfig(): Schema {
  const config = getConfig();
  if (!config.apiKey) {
    console.error('Not configured. Run: keeply config set-key <api-key>');
    process.exit(1);
  }
  return config;
}
