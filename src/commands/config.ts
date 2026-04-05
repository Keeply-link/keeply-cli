import { Command } from 'commander';
import chalk from 'chalk';
import { conf, getConfig } from '../config.js';
import { KeeplyApi } from '../api.js';
import { printError, printSuccess } from '../format.js';

export function registerConfigCommands(program: Command): void {
  const config = program.command('config').description('Manage CLI configuration');

  config
    .command('set-key <api-key>')
    .description('Set your Keeply API key')
    .action(async (apiKey: string) => {
      const url = conf.get('apiUrl');

      process.stdout.write('Verifying API key… ');
      try {
        const api = new KeeplyApi(apiKey, url);
        const user = await api.whoami();
        conf.set('apiKey', apiKey);
        process.stdout.write('\n');
        printSuccess(`Connected as ${chalk.bold(user.email)}${user.isPro ? chalk.cyan(' (Pro)') : ''}`);
        console.log(chalk.dim(`Config saved to ${conf.path}`));
        if (!conf.get('telemetryNoticeSeen')) {
          console.log(chalk.dim('\n  Keeply CLI sends the command name, version, and platform after each run.\n  No URLs, arguments, or personal data are sent.\n  To opt out: keeply config telemetry off\n'));
          conf.set('telemetryNoticeSeen', true);
        }
      } catch (err) {
        process.stdout.write('\n');
        printError(err instanceof Error ? err.message : 'Failed to verify key');
        process.exit(1);
      }
    });

  config
    .command('show')
    .description('Show current configuration')
    .action(() => {
      const { apiKey } = getConfig();
      console.log(`API Key  ${apiKey ? chalk.dim(`${apiKey.slice(0, 8)}…`) : chalk.red('not set')}`);
      console.log(chalk.dim(`\nConfig file: ${conf.path}`));
    });

  config
    .command('clear')
    .description('Remove stored API key')
    .action(() => {
      conf.set('apiKey', '');
      printSuccess('API key cleared');
    });

  config
    .command('telemetry <state>')
    .description('Enable or disable usage telemetry (on/off)')
    .action((state: string) => {
      if (state !== 'on' && state !== 'off') {
        printError('Usage: keeply config telemetry on|off');
        process.exit(1);
      }
      conf.set('telemetryEnabled', state === 'on');
      printSuccess(`Telemetry ${state === 'on' ? 'enabled' : 'disabled'}`);
    });
}
