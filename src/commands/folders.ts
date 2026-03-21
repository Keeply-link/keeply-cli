import { Command } from 'commander';
import chalk from 'chalk';
import { requireConfig } from '../config.js';
import { KeeplyApi } from '../api.js';
import { formatFolder, printError } from '../format.js';

export function registerFoldersCommand(program: Command): void {
  program
    .command('folders')
    .description('List all folders')
    .option('--json', 'Output raw JSON')
    .action(async (opts: { json: boolean }) => {
      const { apiKey, apiUrl } = requireConfig();
      const api = new KeeplyApi(apiKey, apiUrl);

      try {
        const folders = await api.listFolders();

        if (opts.json) {
          process.stdout.write(JSON.stringify(folders, null, 2));
          return;
        }

        if (folders.length === 0) {
          console.log(chalk.dim('No folders yet.'));
          return;
        }

        console.log('');
        folders.forEach((f, i) => console.log(formatFolder(f, i)));
        console.log(chalk.dim(`\n${folders.length} folder${folders.length !== 1 ? 's' : ''}`));
      } catch (err) {
        printError(err instanceof Error ? err.message : 'Failed to list folders');
        process.exit(1);
      }
    });
}
