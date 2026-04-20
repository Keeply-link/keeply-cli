import { Command } from "commander";
import chalk from "chalk";
import { requireConfig } from "../config.js";
import { KeeplyApi } from "../api.js";
import { printError, printSuccess } from "../format.js";

interface AddOptions {
  title?: string;
  note?: string;
  folder?: string;
  tags?: string;
  force?: boolean;
  json: boolean;
}

export function registerAddCommand(program: Command): void {
  program
    .command("add <url>")
    .description("Save a new bookmark")
    .option("-t, --title <title>", "Bookmark title")
    .option("-n, --note <note>", "Personal note")
    .option("-f, --folder <name|id>", "Folder name or ID")
    .option("--tags <tags>", "Comma-separated tag names (must already exist)")
    .option("--force", "Save even if this URL is already bookmarked")
    .option("--json", "Output created bookmark as JSON")
    .action(async (url: string, opts: AddOptions) => {
      const { apiKey, apiUrl } = requireConfig();
      const api = new KeeplyApi(apiKey, apiUrl);

      try {
        let folderId: string | undefined;
        let tagIds: string[] | undefined;

        if (opts.folder) {
          const folders = await api.listFolders();
          const match = folders.find(
            (f) =>
              f.name.toLowerCase() === opts.folder!.toLowerCase() ||
              f.id === opts.folder,
          );
          if (!match) {
            printError(
              `Folder "${opts.folder}" not found. Create it in the web app first.`,
            );
            process.exit(1);
          }
          folderId = match.id;
        }

        if (opts.tags) {
          const tagNames = opts.tags
            .split(",")
            .map((t) => t.trim().toLowerCase());
          const allTags = await api.listTags();
          tagIds = [];
          for (const name of tagNames) {
            const found = allTags.find((t) => t.name === name);
            if (!found) {
              printError(
                `Tag "${name}" not found. Create it in the web app first.`,
              );
              process.exit(1);
            }
            tagIds.push(found.id);
          }
        }

        const bookmark = await api.createBookmark({
          url,
          title: opts.title,
          note: opts.note,
          folderId,
          tagIds,
          force: opts.force,
        });

        if (opts.json) {
          process.stdout.write(JSON.stringify(bookmark, null, 2));
          return;
        }

        printSuccess(`Saved  ${chalk.bold(bookmark.title ?? url)}`);
        console.log(chalk.dim(`id: ${bookmark.id}`));
      } catch (err) {
        printError(
          err instanceof Error ? err.message : "Failed to save bookmark",
        );
        process.exit(1);
      }
    });
}
