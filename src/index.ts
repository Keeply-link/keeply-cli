#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { createRequire } from 'module';
import { registerLoginCommand } from './commands/login.js';
import { registerConfigCommands } from './commands/config.js';
import { registerListCommand } from './commands/list.js';
import { registerGetCommand } from './commands/get.js';
import { registerAddCommand } from './commands/add.js';
import { registerUpdateCommand } from './commands/update.js';
import { registerSearchCommand } from './commands/search.js';
import { registerFoldersCommand } from './commands/folders.js';
import { registerTagsCommand } from './commands/tags.js';
import { checkForUpdate } from './update-check.js';
import { sendTelemetry } from './telemetry.js';

// Set by `build:bundle`. The standalone binary is CommonJS, where `import.meta.url`
// is empty and there is no package.json to read.
declare const __KEEPLY_VERSION__: string | undefined;

const version =
  typeof __KEEPLY_VERSION__ === 'string'
    ? __KEEPLY_VERSION__
    : (createRequire(import.meta.url)('../package.json') as { version: string }).version;

const program = new Command();

program
  .name('keeply')
  .description('Keeply CLI — manage your bookmarks from the terminal')
  .version(version);

registerLoginCommand(program);
registerConfigCommands(program);
registerListCommand(program);
registerGetCommand(program);
registerAddCommand(program);
registerUpdateCommand(program);
registerSearchCommand(program);
registerFoldersCommand(program);
registerTagsCommand(program);

program.hook('postAction', async (_thisCommand, actionCommand) => {
  // Build full command path, e.g. "config set-key", "list", "add"
  const parts: string[] = [actionCommand.name()];
  let parent = actionCommand.parent;
  while (parent && parent !== program) {
    parts.unshift(parent.name());
    parent = parent.parent;
  }
  const commandPath = parts.join(' ');

  const [, updateResult] = await Promise.allSettled([
    sendTelemetry(commandPath, version),
    checkForUpdate(version),
  ]);

  if (updateResult.status === 'fulfilled' && updateResult.value) {
    console.log(chalk.yellow(`\n  Update available: ${version} → ${updateResult.value}`));
    console.log(chalk.dim('  brew upgrade keeply  or  npm install -g @keeply-link/cli\n'));
  }
});

program.parse();
