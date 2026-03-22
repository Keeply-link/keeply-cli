#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { createRequire } from 'module';
import { registerConfigCommands } from './commands/config.js';
import { registerListCommand } from './commands/list.js';
import { registerGetCommand } from './commands/get.js';
import { registerAddCommand } from './commands/add.js';
import { registerUpdateCommand } from './commands/update.js';
import { registerSearchCommand } from './commands/search.js';
import { registerFoldersCommand } from './commands/folders.js';
import { registerTagsCommand } from './commands/tags.js';
import { checkForUpdate } from './update-check.js';

const require = createRequire(import.meta.url);
const { version } = require('../package.json') as { version: string };

const program = new Command();

program
  .name('keeply')
  .description('Keeply CLI — manage your bookmarks from the terminal')
  .version(version);

registerConfigCommands(program);
registerListCommand(program);
registerGetCommand(program);
registerAddCommand(program);
registerUpdateCommand(program);
registerSearchCommand(program);
registerFoldersCommand(program);
registerTagsCommand(program);

program.hook('postAction', async () => {
  const latest = await checkForUpdate(version);
  if (latest) {
    console.log(chalk.yellow(`\n  Update available: ${version} → ${latest}`));
    console.log(chalk.dim('  brew upgrade keeply  or  npm install -g @keeply-link/cli\n'));
  }
});

program.parse();
