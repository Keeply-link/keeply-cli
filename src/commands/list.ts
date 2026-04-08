import { Command } from "commander";
import chalk from "chalk";
import { requireConfig } from "../config.js";
import { KeeplyApi } from "../api.js";
import type { Bookmark } from "../types.js";
import {
  formatBookmark,
  formatBookmarkShort,
  paginate,
  printPaginationInfo,
  printError,
} from "../format.js";

interface ListOptions {
  folder?: string;
  tag?: string;
  archived?: boolean;
  sort: "newest" | "oldest";
  limit: string;
  page: string;
  short: boolean;
  json: boolean;
  urls: boolean;
}

export function registerListCommand(program: Command): void {
  program
    .command("list")
    .alias("ls")
    .description("List bookmarks")
    .option("-f, --folder <name|id>", "Filter by folder name or ID")
    .option("-t, --tag <name>", "Filter by tag name")
    .option("-a, --archived", "Show archived bookmarks only")
    .option(
      "--sort <order>",
      "Sort by date: newest (default) or oldest",
      "newest",
    )
    .option("-l, --limit <n>", "Results per page (0 = no pagination)", "20")
    .option("-p, --page <n>", "Page number", "1")
    .option("-s, --short", "Compact one-line output")
    .option("--json", "Output raw JSON (for piping to AI agents)")
    .option("--urls", "Output URLs only, one per line (for piping)")
    .action(async (opts: ListOptions) => {
      const { apiKey, apiUrl } = requireConfig();
      const api = new KeeplyApi(apiKey, apiUrl);

      try {
        let bookmarks = await api.listBookmarks();

        // Filters
        if (opts.folder) {
          const folders = await api.listFolders();
          const match = folders.find(
            (f) =>
              f.name.toLowerCase() === opts.folder!.toLowerCase() ||
              f.id === opts.folder,
          );
          if (!match) {
            printError(`Folder "${opts.folder}" not found`);
            process.exit(1);
          }
          bookmarks = bookmarks.filter((b) => b.folderId === match.id);
        }

        if (opts.tag) {
          const tagLower = opts.tag.toLowerCase();
          bookmarks = bookmarks.filter((b) =>
            b.tags.some((t) => t.tag.name.toLowerCase() === tagLower),
          );
        }

        if (opts.archived) {
          bookmarks = bookmarks.filter((b) => b.archived);
        } else {
          bookmarks = bookmarks.filter((b) => !b.archived && !b.deletedAt);
        }

        // Sort
        bookmarks.sort((a, b) => {
          const diff =
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
          return opts.sort === "oldest" ? -diff : diff;
        });

        // URLs-only output (no pagination)
        if (opts.urls) {
          bookmarks.forEach((b) => process.stdout.write(b.url + "\n"));
          return;
        }

        // JSON output (no pagination)
        if (opts.json) {
          process.stdout.write(JSON.stringify(bookmarks, null, 2));
          return;
        }

        // Paginate
        const limit = parseInt(opts.limit, 10);
        const page = parseInt(opts.page, 10);
        const { items, total, pages } = paginate(bookmarks, page, limit);

        if (items.length === 0) {
          console.log(chalk.dim("No bookmarks found."));
          return;
        }

        console.log("");
        if (opts.short) {
          items.forEach((b: Bookmark, i: number) =>
            console.log(formatBookmarkShort(b, (page - 1) * limit + i)),
          );
        } else {
          items.forEach((b: Bookmark, i: number) => {
            console.log(formatBookmark(b, (page - 1) * limit + i));
            if (i < items.length - 1) console.log("");
          });
        }

        printPaginationInfo(page, pages, total, items.length);
      } catch (err) {
        printError(
          err instanceof Error ? err.message : "Failed to list bookmarks",
        );
        process.exit(1);
      }
    });
}
