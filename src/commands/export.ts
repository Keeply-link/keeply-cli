import { Command } from 'commander';
import { writeFile } from 'fs/promises';
import { requireConfig } from '../config.js';
import { KeeplyApi } from '../api.js';
import { printError } from '../format.js';

interface ExportOptions {
  format: string;
  output?: string;
  includeTrashed?: boolean;
}

export function registerExportCommand(program: Command): void {
  program
    .command('export')
    .description('Export bookmarks as JSON or HTML')
    .option('--format <format>', 'Output format: json or html', 'json')
    .option('--output <file>', 'Write output to a file instead of stdout')
    .option('--include-trashed', 'Include soft-deleted bookmarks')
    .action(async (opts: ExportOptions) => {
      if (opts.format !== 'json' && opts.format !== 'html') {
        printError(`Invalid --format "${opts.format}". Expected "json" or "html".`);
        process.exit(1);
      }

      const { apiKey, apiUrl } = requireConfig();
      const api = new KeeplyApi(apiKey, apiUrl);

      try {
        const text = await api.exportBookmarks(opts.format, opts.includeTrashed);

        if (opts.output) {
          await writeFile(opts.output, text, 'utf8');
          process.stderr.write(`Saved to ${opts.output}\n`);
        } else {
          process.stdout.write(text);
        }
      } catch (err) {
        printError(err instanceof Error ? err.message : 'Failed to export bookmarks');
        process.exit(1);
      }
    });
}
