# keeply-cli

Command-line interface for [Keeply](https://keeply.tools) — read, save, search, and manage your bookmarks from the terminal.

Designed to work great standalone and as a data source for AI agents and shell scripts.

> **Requires Keeply Plus.** CLI access is a Plus-plan feature.

---

## Installation

### Homebrew (macOS and Linux) — recommended

```bash
brew tap keeply-link/keeply
brew install keeply
```

### npm (requires Node.js 26+)

```bash
npm install -g @keeply-link/cli
```

### From source (requires Node.js 26+)

```bash
git clone https://github.com/keeply-link/keeply-cli
cd keeply-cli
npm install && npm run build
npm link
```

---

## Setup

```bash
keeply login
```

This opens your browser to authenticate with your Keeply account. Once you approve, your session is saved automatically. Requires a Keeply Plus account.

```bash
# Check what's stored
keeply config show

# For CI / non-interactive environments, set an API key directly
keeply config set-key <your-api-key>
```

Config is stored at `~/.config/keeply-cli/config.json`.

---

## Commands

### `keeply login`

Authenticate via browser. Opens `app.keeply.tools` to complete the OAuth flow, then saves your credentials locally.

```bash
keeply login           # Open browser and authenticate
keeply login --force   # Re-authenticate even if already logged in
```

---

### `keeply list` · `keeply ls`

List your bookmarks with optional filters and pagination.

```bash
keeply list                          # All bookmarks, 20 per page
keeply list --folder "Reading List"  # Filter by folder name
keeply list --folder <folder-id>     # Filter by folder ID
keeply list --tag typescript         # Filter by tag
keeply list --archived               # Archived bookmarks only
keeply list --page 2                 # Go to page 2
keeply list --limit 50               # 50 results per page
keeply list --limit 0                # No pagination
keeply list --sort oldest            # Oldest first
keeply list --urls                   # URLs only, one per line
keeply list --short                  # Compact one-line output
keeply list --json                   # Raw JSON output, not paginated
```

**Options**

| Flag                      | Description                                       |
| ------------------------- | ------------------------------------------------- |
| `-f, --folder <name\|id>` | Filter by folder name or ID                       |
| `-t, --tag <name>`        | Filter by tag name                                |
| `-a, --archived`          | Show archived bookmarks only                      |
| `--sort <order>`          | `newest` (default) or `oldest`                    |
| `-l, --limit <n>`         | Results per page (default: 20, 0 = no pagination) |
| `-p, --page <n>`          | Page number (default: 1)                          |
| `-s, --short`             | Compact one-line output                           |
| `--json`                  | Raw JSON, not paginated (great for piping)        |
| `--urls`                  | URLs only, one per line, not paginated            |

---

### `keeply search <query>`

Search across titles, URLs, descriptions, and notes.

```bash
keeply search "rust async"
keeply search "machine learning" --short
keeply search "react hooks" --json
```

**Options**

| Flag          | Description             |
| ------------- | ----------------------- |
| `-s, --short` | Compact one-line output |
| `--json`      | Raw JSON output         |

---

### `keeply get <id>`

Fetch a single bookmark by its ID.

```bash
keeply get cm3x7abc123
keeply get cm3x7abc123 --json
```

---

### `keeply add <url>`

Save a new bookmark.

```bash
keeply add https://example.com
keeply add https://example.com --title "Example Site"
keeply add https://example.com --folder "Dev"
keeply add https://example.com --tags "web,tools,reference"
keeply add https://example.com --note "Check this out later"
keeply add https://example.com --force # Save it even if you already have it
keeply add https://example.com --json  # Returns created bookmark as JSON
```

**Options**

| Flag                      | Description                                              |
| ------------------------- | -------------------------------------------------------- |
| `-t, --title <title>`     | Bookmark title                                           |
| `-n, --note <note>`       | Personal note                                            |
| `-f, --folder <name\|id>` | Folder to save into                                      |
| `--tags <tags>`           | Comma-separated tag names (must already exist in Keeply) |
| `--force`                 | Save even if this URL is already bookmarked              |
| `--json`                  | Output created bookmark as JSON                          |

> **Note:** Tags must already exist in your Keeply account. Create new tags in the web app or browser extension.

---

### `keeply update <id>`

Update an existing bookmark.

```bash
keeply update <id> --title "Better title"
keeply update <id> --url https://new-url.com
keeply update <id> --folder "Archive"
keeply update <id> --unfolder           # Move to Unsorted
keeply update <id> --tags "rust,cli"    # Replace all tags
keeply update <id> --archive
keeply update <id> --unarchive
keeply update <id> --json               # Output updated bookmark as JSON
```

**Options**

| Flag                      | Description                              |
| ------------------------- | ---------------------------------------- |
| `--url <url>`             | New URL                                  |
| `-t, --title <title>`     | New title                                |
| `-n, --note <note>`       | New note                                 |
| `-f, --folder <name\|id>` | Move to folder                           |
| `--unfolder`              | Remove from folder (move to Unsorted)    |
| `--tags <tags>`           | Replace all tags (comma-separated names) |
| `--archive`               | Mark as archived                         |
| `--unarchive`             | Remove archived status                   |
| `--json`                  | Output updated bookmark as JSON          |

---

### `keeply folders`

List all your folders.

```bash
keeply folders
keeply folders --json
```

---

### `keeply tags`

List all your tags, sorted by usage.

```bash
keeply tags
keeply tags --json
```

---

### `keeply config`

Manage CLI configuration.

```bash
keeply config set-key <api-key>  # Set an API key manually (for CI/scripts)
keeply config show               # Show current config
keeply config clear              # Remove stored credentials
keeply config telemetry off      # Stop sending usage data
```

After a command, the CLI sends its name, the CLI version and your platform to Keeply. No URLs, arguments or bookmark
content.

---

## Using with AI agents

All commands support `--json` output for clean, machine-readable data.

```bash
# Give an AI agent your bookmark list
keeply list --json | llm "what topics do I read most about?"

# Search and summarize
keeply search "python" --json | llm "summarize these links"

# Extract just URLs
keeply list --folder "To Read" --json | jq '.[].url'

# Save a bookmark from a script
URL="https://example.com"
TITLE=$(curl -s "$URL" | grep -oP '(?<=<title>)[^<]+')
keeply add "$URL" --title "$TITLE" --folder "Inbox"

# Find bookmarks modified recently and process them
keeply list --json | jq '[.[] | select(.updatedAt > "2026-01-01")]'
```

---

## Output formats

### Default (human-readable)

```
1. My Bookmark Title
   https://example.com/some/page
   #typescript  #tools
   Note: Really useful reference
   id: cm3x7abc123  ·  3/15/2026

2. Another Bookmark
   https://another.com
   ...
```

### Short (`--short`)

```
  1. My Bookmark Title                         https://example.com/some/page
  2. Another Bookmark                          https://another.com
```

### JSON (`--json`)

Standard JSON array of bookmark objects, suitable for piping to `jq`, AI agents, or any other tool.

---

## Development

Needs Node.js 26. A new worktree needs `npm ci` first, T3 Code does it by itself (`t3.json`).

```bash
npm ci
npm run build && node dist/index.js list
npx tsc --noEmit
npm test
```

### Codemap

Update this when a file moves or a new shared part appears.

```
src/index.ts                 registers the commands, then after each one sends telemetry and checks for an update
  -> src/commands/<name>.ts  options, filters and output of one command
       -> src/config.ts      the stored key. No key: stops with "Not configured"
       -> src/api.ts         every call to api.keeply.tools
       -> src/format.ts      bookmarks, folders, tags, pages and errors as text
```

| File                            | What it is for                                                           |
| ------------------------------- | ------------------------------------------------------------------------ |
| `src/types.ts`                  | The shapes the API answers with                                          |
| `src/commands/login.ts`         | Browser login: OAuth with PKCE and a local server that receives the code |
| `src/telemetry.ts`              | Command name, version and platform, never arguments                      |
| `src/update-check.ts`           | Asks npm for the newest version, at most once a day                      |
| `src/**/*.spec.ts`              | Tests, with a faked `fetch`                                              |
| `.github/workflows/release.yml` | The release                                                              |

| To do this                    | Go to                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| Add a command                 | A file in `src/commands/`, and register it in `src/index.ts`                       |
| Add an option                 | The command's file, and its table in this README                                   |
| Use another API endpoint      | `src/api.ts` and `src/types.ts`                                                    |
| Change the output             | `src/format.ts`                                                                    |
| Change how binaries are built | `build:bundle` in `package.json`, and the same steps in `ci.yml` and `release.yml` |

| In the docs | In the code      |
| ----------- | ---------------- |
| Plus        | `isPro`          |
| Unsorted    | `folderId: null` |

### Rules

- Scripts read the output of `--json` and `--urls`. Print only the data to stdout there, and do not rename fields.
- The API returns bookmarks in pages of at most 500, as `{ data, total, page, limit }`. `listBookmarks` reads them all. Search returns `{ hits }`. There
  is no endpoint for one bookmark.
- The binary is a CommonJS bundle without `package.json` next to it. Its version is filled in by `build:bundle`.
- Imports inside `src/` end in `.js`. Without it, the npm version does not start.
- `bundle/` is build output that git does not ignore. Leave it out of commits.

### Release

1. Change the version with `npm version <x.y.z> --no-git-tag-version` and merge that to `main`.
2. Run `gh workflow run release.yml`. A manual run releases nothing, it only tests the npm and Homebrew logins.
3. Tag the merged commit `v<x.y.z>` and push the tag. The workflow makes the GitHub release, the binaries and the npm
   version. There is no npm token: npm trusts the workflow itself, so publish from there only.
4. Merge the pull request it opens in [homebrew-keeply](https://github.com/Keeply-link/homebrew-keeply). Until then
   Homebrew has the old version.

`PUBLISHING.md` describes the first release, before this workflow. Follow the steps here.
