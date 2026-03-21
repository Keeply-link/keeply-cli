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
    .option('--url <url>', 'API base URL (default: https://api.keeply.tools)')
    .action(async (apiKey: string, opts: { url?: string }) => {
      const url = (opts.url ?? conf.get('apiUrl')).replace(/\/$/, '');

      process.stdout.write('Verifying API key… ');
      try {
        const api = new KeeplyApi(apiKey, url);
        const user = await api.whoami();
        conf.set('apiKey', apiKey);
        conf.set('apiUrl', url);
        process.stdout.write('\n');
        printSuccess(`Connected as ${chalk.bold(user.email)}${user.isPro ? chalk.cyan(' (Pro)') : ''}`);
        console.log(chalk.dim(`Config saved to ${conf.path}`));
      } catch (err) {
        process.stdout.write('\n');
        printError(err instanceof Error ? err.message : 'Failed to verify key');
        process.exit(1);
      }
    });

  config
    .command('set-url <url>')
    .description('Set the API base URL')
    .action((url: string) => {
      conf.set('apiUrl', url.replace(/\/$/, ''));
      printSuccess(`API URL set to ${chalk.bold(url)}`);
    });

  config
    .command('show')
    .description('Show current configuration')
    .action(() => {
      const { apiKey, apiUrl } = getConfig();
      console.log(`API URL  ${chalk.cyan(apiUrl)}`);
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
}
