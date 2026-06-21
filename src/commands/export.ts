import { Command } from "commander";
import { writeFile } from "fs/promises";
import { requireConfig } from "../config.js";
import { printError } from "../format.js";

interface ExportOptions {
  format: "json" | "html";
  output?: string;
  includeTrashed?: boolean;
}

export function registerExportCommand(program: Command): void {
  program
    .command("export")
    .description("Export bookmarks as JSON or HTML")
    .option("--format <format>", "Output format: json or html", "json")
    .option("--output <file>", "Write output to a file instead of stdout")
    .option("--include-trashed", "Include soft-deleted bookmarks")
    .action(async (opts: ExportOptions) => {
      const { apiKey, apiUrl } = requireConfig();

      const base = apiUrl.replace(/\/$/, "");
      const qs = opts.includeTrashed ? "?includeTrashed=true" : "";
      const path =
        opts.format === "html"
          ? `/bookmarks/export/html${qs}`
          : `/bookmarks/export${qs}`;
      const url = `${base}${path}`;

      try {
        const res = await fetch(url, {
          headers: { Authorization: `ApiKey ${apiKey}` },
        });

        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as {
            message?: string;
          };
          const msg = Array.isArray(body.message)
            ? body.message.join(", ")
            : (body.message ?? `HTTP ${res.status}`);
          throw new Error(msg);
        }

        const text = await res.text();

        if (opts.output) {
          await writeFile(opts.output, text, "utf8");
          process.stderr.write(`Saved to ${opts.output}\n`);
        } else {
          process.stdout.write(text);
        }
      } catch (err) {
        printError(
          err instanceof Error ? err.message : "Failed to export bookmarks",
        );
        process.exit(1);
      }
    });
}
