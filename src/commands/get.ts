import { Command } from 'commander';
import { requireConfig } from '../config.js';
import { KeeplyApi } from '../api.js';
import { formatBookmark, printError } from '../format.js';

export function registerGetCommand(program: Command): void {
  program
    .command('get <id>')
    .description('Get a single bookmark by ID')
    .option('--json', 'Output raw JSON')
    .action(async (id: string, opts: { json: boolean }) => {
      const { apiKey, apiUrl } = requireConfig();
      const api = new KeeplyApi(apiKey, apiUrl);

      try {
        const bookmark = await api.getBookmark(id);

        if (opts.json) {
          process.stdout.write(JSON.stringify(bookmark, null, 2));
          return;
        }

        console.log('');
        console.log(formatBookmark(bookmark));
        console.log('');
      } catch (err) {
        printError(err instanceof Error ? err.message : 'Failed to get bookmark');
        process.exit(1);
      }
    });
}
