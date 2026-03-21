# Publishing keeply-cli

Steps to publish the CLI and make it installable via Homebrew.

---

## One-time setup

### 1. Create GitHub repos

Create two repositories on GitHub:

- `github.com/keeply-link/keeply-cli` — the CLI source
- `github.com/keeply-link/homebrew-keeply` — the Homebrew tap (name MUST start with `homebrew-`)

Push the code:

```bash
# keeply-cli repo
cd keeply-cli
git init
git remote add origin git@github.com:keeply-link/keeply-cli.git
git add .
git commit -m "Initial release"
git push -u origin main

# homebrew tap repo
cd ../homebrew-keeply
git init
git remote add origin git@github.com:keeply-link/homebrew-keeply.git
git add .
git commit -m "Initial formula"
git push -u origin main
```

### 2. Update placeholders in the formula

In `homebrew-keeply/Formula/keeply.rb`, replace every occurrence of `keeply-link` with your actual GitHub username. Don't fill in the SHA256 hashes yet — those come from the release in step 3.

---

## Releasing a version

### 3. Bump the version

Update the version in two places:

- `keeply-cli/package.json` → `"version": "1.0.0"`
- `homebrew-keeply/Formula/keeply.rb` → `version "1.0.0"`

### 4. Tag and push

```bash
cd keeply-cli
git add .
git commit -m "chore: release v1.0.0"
git tag v1.0.0
git push origin main --tags
```

GitHub Actions (`.github/workflows/release.yml`) automatically:
- Builds the TypeScript
- Bundles with esbuild
- Compiles three native binaries: `keeply-linux-x64`, `keeply-macos-x64`, `keeply-macos-arm64`
- Creates a GitHub Release with the binaries and `.sha256` checksum files attached

### 5. Update the Homebrew formula with real checksums

Once the release is created (check the Actions tab — takes ~2 min):

1. Go to `github.com/keeply-link/keeply-cli/releases/tag/v1.0.0`
2. Download the three `.sha256` files (or copy the hashes from the file contents)
3. Open `homebrew-keeply/Formula/keeply.rb` and replace:
   - `REPLACE_WITH_SHA256_OF_keeply-macos-arm64`
   - `REPLACE_WITH_SHA256_OF_keeply-macos-x64`
   - `REPLACE_WITH_SHA256_OF_keeply-linux-x64`

4. Push the updated formula:

```bash
cd homebrew-keeply
git add .
git commit -m "keeply 1.0.0"
git push
```

---

## Users can now install with

```bash
brew tap keeply-link/keeply
brew install keeply
```

---

## For every future release (e.g. v1.1.0)

1. Make your code changes
2. Bump `version` in `package.json` and `Formula/keeply.rb`
3. Commit, tag, push: `git tag v1.1.0 && git push origin main --tags`
4. Wait for Actions to finish, grab the new SHA256 hashes from the release
5. Update the formula and push `homebrew-keeply`
6. Users run: `brew upgrade keeply`

---

## Optional: publish to npm as well

Lets users install via `npm install -g @keeply-link/cli` in addition to Homebrew.

```bash
# First time — you need an npm account at npmjs.com
npm login

# Publish
cd keeply-cli
npm publish --access public
```

For subsequent releases, just run `npm publish` after bumping the version.
