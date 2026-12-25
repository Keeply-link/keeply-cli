import { Command } from 'commander';
import chalk from 'chalk';
import { requireConfig } from '../config.js';
import { KeeplyApi } from '../api.js';
import { printError, printSuccess } from '../format.js';

interface UpdateOptions {
  title?: string;
  url?: string;
  note?: string;
  folder?: string;
  unfolder: boolean;
  tags?: string;
  archive: boolean;
  unarchive: boolean;
  json: boolean;
}

export function registerUpdateCommand(program: Command): void {
  program
    .command('update <id>')
    .description('Update a bookmark')
    .option('--url <url>', 'New URL')
    .option('-t, --title <title>', 'New title')
    .option('-n, --note <note>', 'New note')
    .option('-f, --folder <name|id>', 'Move to folder')
    .option('--unfolder', 'Remove from folder (move to unsorted)')
    .option('--tags <tags>', 'Replace tags (comma-separated names)')
    .option('--archive', 'Mark as archived')
    .option('--unarchive', 'Remove archived status')
    .option('--json', 'Output updated bookmark as JSON')
    .action(async (id: string, opts: UpdateOptions) => {
      const { apiKey, apiUrl } = requireConfig();
      const api = new KeeplyApi(apiKey, apiUrl);

      try {
        const payload: Record<string, unknown> = {};

        if (opts.url) payload.url = opts.url;
        if (opts.title !== undefined) payload.title = opts.title;
        if (opts.note !== undefined) payload.note = opts.note;
        if (opts.archive) payload.archived = true;
        if (opts.unarchive) payload.archived = false;

        if (opts.unfolder) {
          payload.folderId = null;
        } else if (opts.folder) {
          const folders = await api.listFolders();
          const match = folders.find(
            (f) => f.name.toLowerCase() === opts.folder!.toLowerCase() || f.id === opts.folder,
          );
          if (!match) {
            printError(`Folder "${opts.folder}" not found`);
            process.exit(1);
          }
          payload.folderId = match.id;
        }

        if (opts.tags) {
          const tagNames = opts.tags.split(',').map((t) => t.trim().toLowerCase());
          const allTags = await api.listTags();
          const tagIds: string[] = [];
          for (const name of tagNames) {
            const found = allTags.find((t) => t.name === name);
            if (!found) {
              printError(`Tag "${name}" not found`);
              process.exit(1);
            }
            tagIds.push(found.id);
          }
          payload.tagIds = tagIds;
        }

        if (Object.keys(payload).length === 0) {
          printError('No changes specified. Use --help to see options.');
          process.exit(1);
        }

        const bookmark = await api.updateBookmark(id, payload);

        if (opts.json) {
          process.stdout.write(JSON.stringify(bookmark, null, 2));
          return;
        }

        printSuccess(`Updated  ${chalk.bold(bookmark.title ?? bookmark.url)}`);
      } catch (err) {
        printError(err instanceof Error ? err.message : 'Failed to update bookmark');
        process.exit(1);
      }
    });
}
