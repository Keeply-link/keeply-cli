import { Command } from 'commander';
import chalk from 'chalk';
import { requireConfig } from '../config.js';
import { KeeplyApi } from '../api.js';
import { formatBookmark, formatBookmarkShort, printError } from '../format.js';

interface SearchOptions {
  short: boolean;
  json: boolean;
}

export function registerSearchCommand(program: Command): void {
  program
    .command('search <query>')
    .description('Full-text search across your bookmarks')
    .option('-s, --short', 'Compact one-line output')
    .option('--json', 'Output raw JSON')
    .action(async (query: string, opts: SearchOptions) => {
      const { apiKey, apiUrl } = requireConfig();
      const api = new KeeplyApi(apiKey, apiUrl);

      try {
        const bookmarks = await api.searchBookmarks(query);

        if (opts.json) {
          process.stdout.write(JSON.stringify(bookmarks, null, 2));
          return;
        }

        if (bookmarks.length === 0) {
          console.log(chalk.dim(`No results for "${query}"`));
          return;
        }

        console.log('');
        if (opts.short) {
          bookmarks.forEach((b, i) => console.log(formatBookmarkShort(b, i)));
        } else {
          bookmarks.forEach((b, i) => {
            console.log(formatBookmark(b, i));
            if (i < bookmarks.length - 1) console.log('');
          });
        }

        console.log(chalk.dim(`\n${bookmarks.length} result${bookmarks.length !== 1 ? 's' : ''} for "${query}"`));
      } catch (err) {
        printError(err instanceof Error ? err.message : 'Search failed');
        process.exit(1);
      }
    });
}
