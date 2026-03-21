import { Command } from 'commander';
import chalk from 'chalk';
import { requireConfig } from '../config.js';
import { KeeplyApi } from '../api.js';
import { formatTag, printError } from '../format.js';

export function registerTagsCommand(program: Command): void {
  program
    .command('tags')
    .description('List all tags')
    .option('--json', 'Output raw JSON')
    .action(async (opts: { json: boolean }) => {
      const { apiKey, apiUrl } = requireConfig();
      const api = new KeeplyApi(apiKey, apiUrl);

      try {
        const tags = await api.listTags();
        const sorted = tags.sort((a, b) => b.count - a.count);

        if (opts.json) {
          process.stdout.write(JSON.stringify(sorted, null, 2));
          return;
        }

        if (sorted.length === 0) {
          console.log(chalk.dim('No tags yet.'));
          return;
        }

        console.log('');
        sorted.forEach((t, i) => console.log(formatTag(t, i)));
        console.log(chalk.dim(`\n${sorted.length} tag${sorted.length !== 1 ? 's' : ''}`));
      } catch (err) {
        printError(err instanceof Error ? err.message : 'Failed to list tags');
        process.exit(1);
      }
    });
}
