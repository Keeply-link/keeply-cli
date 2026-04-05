import chalk from 'chalk';
import type { Bookmark, Folder, Tag } from './types.js';

// ── Bookmark formatting ──────────────────────────────────────────────────────

export function formatBookmark(b: Bookmark, index?: number): string {
  const lines: string[] = [];
  const num = index !== undefined ? chalk.dim(`${index + 1}. `) : '';
  const title = b.title ? chalk.white.bold(b.title) : chalk.dim('(no title)');

  lines.push(`${num}${title}`);
  lines.push(`   ${chalk.cyan(b.url)}`);

  const meta: string[] = [];
  if (b.tags.length > 0) {
    const tagStr = b.tags.map((t) => chalk.magenta(`#${t.tag.name}`)).join(' ');
    meta.push(tagStr);
  }
  if (b.folder) meta.push(chalk.blue(`/${b.folder.name}`));
  if (b.archived) meta.push(chalk.yellow('[archived]'));
  if (meta.length > 0) lines.push(`   ${meta.join('  ')}`);

  if (b.note) {
    lines.push(`   ${chalk.dim('Note:')} ${chalk.italic(b.note)}`);
  }

  lines.push(`   ${chalk.dim(`id: ${b.id}  ·  ${new Date(b.createdAt).toLocaleDateString()}`)}`);

  return lines.join('\n');
}

export function formatBookmarkShort(b: Bookmark, index?: number): string {
  const num = index !== undefined ? chalk.dim(`${String(index + 1).padStart(3)}. `) : '';
  const title = (b.title ?? '(no title)').slice(0, 50).padEnd(50);
  const url = b.url.slice(0, 55);
  return `${num}${chalk.white(title)}  ${chalk.dim(url)}`;
}

// ── Folder formatting ────────────────────────────────────────────────────────

export function formatFolder(f: Folder, index?: number): string {
  const num = index !== undefined ? chalk.dim(`${index + 1}. `) : '';
  const count = f._count ? chalk.dim(` (${f._count.bookmarks})`) : '';
  return `${num}${chalk.white.bold(f.name)}${count}  ${chalk.dim(f.id)}`;
}

// ── Tag formatting ───────────────────────────────────────────────────────────

export function formatTag(t: Tag, index?: number): string {
  const num = index !== undefined ? chalk.dim(`${index + 1}. `) : '';
  return `${num}${chalk.magenta(`#${t.name}`)}  ${chalk.dim(`${t.count} bookmark${t.count !== 1 ? 's' : ''}`)}`;
}

// ── Paginate ─────────────────────────────────────────────────────────────────

export function paginate<T>(items: T[], page: number, limit: number): { items: T[]; total: number; pages: number } {
  const total = items.length;
  const pages = limit > 0 ? Math.ceil(total / limit) : 1;
  const sliced = limit > 0 ? items.slice((page - 1) * limit, page * limit) : items;
  return { items: sliced, total, pages };
}

export function printPaginationInfo(page: number, pages: number, total: number, shown: number): void {
  if (pages <= 1) {
    console.log(chalk.dim(`\n${total} bookmark${total !== 1 ? 's' : ''}`));
  } else {
    console.log(
      chalk.dim(`\nPage ${page}/${pages}  ·  showing ${shown} of ${total}  ·  use --page and --limit to navigate`),
    );
  }
}

// ── Errors ───────────────────────────────────────────────────────────────────

export function printError(msg: string): void {
  console.error(chalk.red(`✖ ${msg}`));
}

export function printSuccess(msg: string): void {
  console.log(chalk.green(`✔ ${msg}`));
}
