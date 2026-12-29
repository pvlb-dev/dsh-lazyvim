<div align="center">

<img src="assets/lazyvim-icon.png" alt="dsh-lazyvim icon: a carved V on a wooden plaque with a sleeping whale" width="96" height="96">

# dsh-lazyvim

<sup><i>or: how to co-edit with an agent in the terminal you already have</i></sup>

**LazyVim in the DSH core terminal. The Session's editor and the agent share the same live buffers.**

<a href="https://git.pvlb.dev/dsh-plugins/dsh-lazyvim"><img src="https://pvlb.dev/static/img/favicon.svg" width="16" height="16" alt="" /> Home repo - https://git.pvlb.dev/dsh-plugins/dsh-lazyvim</a><br>
<small>GitHub mirror: <a href="https://github.com/pvlb-dev/dsh-lazyvim" target="_blank" rel="noreferrer">https://github.com/pvlb-dev/dsh-lazyvim</a></small>

[Issues](https://git.pvlb.dev/dsh-plugins/dsh-lazyvim/issues) · [Releases](https://git.pvlb.dev/dsh-plugins/dsh-lazyvim/releases) · [Install](#install) · [Use](#use) · [Screenshots](#screenshots) · [Settings](#settings-and-project-info) · [Development](#development)

[![license](https://img.shields.io/badge/license-Apache--2.0-8b5cf6?style=flat-square)](LICENSE)
[![master package](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fgit.pvlb.dev%2Fdsh-plugins%2Fdsh-lazyvim%2Fraw%2Fbranch%2Fmaster%2Fpackage.json&query=%24.version&label=master%20package&color=f04e6e&style=flat-square)](https://git.pvlb.dev/dsh-plugins/dsh-lazyvim/releases)
![DSH](https://img.shields.io/badge/DSH-0.2.2%20line%20%7C%200.3.x-22d3ee?style=flat-square)
![Neovim](https://img.shields.io/badge/Neovim-0.13.0-57d6a0?style=flat-square)
![LazyVim](https://img.shields.io/badge/LazyVim-bundled-ffd166?style=flat-square)
![Lazygit](https://img.shields.io/badge/Lazygit-0.69.0-3fb950?style=flat-square)
![platform](https://img.shields.io/badge/platform-linux%20x64%20%7C%20arm64-f97316?style=flat-square)
[![Listed on dsh-plugin.org](https://dsh-plugin.org/badges/listed.svg)](https://dsh-plugin.org/plugins/pvlb-dev/dsh-lazyvim)

</div>

<img src="assets/lazyvim_hero.jpeg" alt="A cozy wooden cabin at night: a sleepy whale in bed under a patchwork quilt, a CRT showing LazyVim on a desk, and a sign reading DSH-LAZYVIM." width="100%">

> **The short version:** LazyVim embedded in DeepSeek Harness: a full Neovim
> IDE with LSP, Treesitter, fuzzy finding, file explorer, Git, debugging and the
> Lazygit TUI, running in the core terminal you already use — with the agent
> reading, showing and editing the same live buffers and a composer button to
> quote the selection.

**dsh-lazyvim** opens **LazyVim** in DeepSeek Harness's existing core terminal,
from the right sidebar's Start guide, and links the calling Session's agent to
the same live buffers. You edit in the terminal you already have; the agent
reads, reveals, changes and quotes from that exact editor over a Session-scoped
Neovim RPC socket. No second editor, no custom terminal renderer, no tmux layer.

**Latest release:** `0.3.2` keeps distro-specific install hints out of healthy
launches and fixes batched `vim_keysend` prefixes such as `gg`; it also carries
the `0.3.1` runtime and Attach fixes and the `0.3.0` tools, settings, on-demand
editor start and embedded Lazygit half with lazygit 0.69.0. **Master:** tracks
changes after `0.3.2`.
The `master package` badge follows `master`; see [Releases](#releases) for the
registry/npm state and maintainer approval.

The Start guide gets one **LazyVim | Lazygit** capsule. The package carries its
own Lazygit Host and Client integration (adapted from the independent
[dsh-lazygit](https://git.pvlb.dev/dsh-plugins/dsh-lazygit) 0.2.2) and the
pinned lazygit 0.69.0 binaries for Linux x64/arm64, so both halves work without
another plugin. The dsh-lazygit plugin itself remains available for Git-only
profiles; keep its bundle disabled if it is installed alongside `dsh-lazyvim`.
The core terminal owns the renderer, window holds, reconnect and cleanup.

The agent contract is [`AGENTS.md`](AGENTS.md).

## What you get

| piece | what it is |
|---|---|
| **Capsule** | One Start-guide card for LazyVim with the V plaque and settings gear, plus the Lazygit half with its G plaque. |
| **Editor** | Neovim 0.13.0 and LazyVim in the existing core terminal, with the starter, extras and bundled tools. |
| **Lazygit** | The embedded Git TUI provider and pinned lazygit 0.69.0 for Linux x64/arm64; opens from the capsule's G half in a core terminal. |
| **Shared buffers** | Session-scoped RPC tools for reading, previewing, revealing, editing and driving the real editor. |
| **Composer** | **Attach** inside the composer's tool row quotes the current visual selection as an atomic quote. |
| **Profile** | Isolated at `~/.config/dsh-lazyvim`, with config export/import and dotfiles backup/restore from the settings tab. |

## Screenshots

<img src="assets/screenshots/co-editing.png" alt="A DSH Web Session: the chat is on the left and the Session's LazyVim editor is open on the right at src/host/tools.js." width="100%">

**Co-editing.** The agent points into `src/host/tools.js` while the same live buffer is open in LazyVim.

<img src="assets/screenshots/explaining-code.png" alt="A DSH Web Session: the agent answers 'explain pls' about src/host/tools.js while the file is open in LazyVim." width="100%">

**Ask about the code.** The agent explains the live buffer in the Session chat while the file stays open in the editor.

<img src="assets/screenshots/lazyvim-dashboard.png" alt="LazyVim running in the DSH core terminal with the repository explorer open and the LazyVim dashboard showing Find File, Config, Lazy Extras and Quit." width="100%">

**Startscreen.** LazyVim opens the workspace in the existing core terminal; the Explorer and dashboard are ready.

## Requirements

- DeepSeek Harness on the 0.2.2 line, or 0.3.x; 0.3.0-rc.4 is the
  compatibility reference.
- Node.js 24.9 or newer.
- Linux x64 or arm64; the package ships Neovim 0.13.0, lazygit 0.69.0 and the
  helper binaries for these platforms. Other POSIX hosts need Neovim 0.11.2 or
  newer on `PATH`; the Git half can use a system `lazygit` on `PATH`.
- No separate browser Nerd Font installation. The bundle serves
  JetBrainsMono Nerd Font and sets DSH's terminal font to it by default. DSH's
  terminal font is a global setting; a profile that explicitly chose another
  font keeps its choice.
- Bundled on Linux x64/arm64: `lazygit` 0.69.0, `fzf` 0.76.0, `fd` 10.5.2 and
  the `rust-analyzer` 2026-12-21 language server. The Rust extra is enabled by
  default; it still uses your system `rustc`/`cargo`.
- For the full language experience: Git and, depending on LazyVim's own
  checks, a C compiler for Treesitter and a Rust compiler/cargo for building
  Rust. LazyVim and its `:checkhealth` show what is optional or missing; the
  editor is usable without them. The package does not bundle compilers or
  full toolchains.

## Install

Install LazyVim from npmjs:

```bash
dsh plugin --profile web add dsh-lazyvim
```

The package contains its own Lazygit integration and lazygit 0.69.0; there is
no second plugin install. The standalone `dsh-lazygit` bundle remains the
separate Git-only plugin; if it is installed, keep it disabled alongside
`dsh-lazyvim`.

### Local development

<details>
<summary><b>Build the checkout and add it locally</b></summary>

<br>

```bash
cd ~/Projects/dsh-lazyvim && npm ci && npm run build
```

Use **Plugins → Add plugin** or `plugin_manager` with the absolute directory.
The Lazygit integration lives in this checkout; the separate dsh-lazygit
checkout is only for developing the Git-only plugin.

</details>

Reload the DSH Web page after installing or changing the plugin; the running
client can keep the old Start-guide card until then.

The package pins Neovim 0.13.0 and lazygit 0.69.0 for Linux x64/arm64 and
carries a preinstalled LazyVim core and extras plugin set, plus fzf, fd and
rust-analyzer binaries. On first LazyVim use the Host seeds the isolated profile at
`~/.config/dsh-lazyvim` (and plugin data at
`~/.local/share/dsh-lazyvim/lazy`) and never touches `~/.config/nvim`.
Existing profiles are not overwritten: enable the Rust extra via LazyExtras
(`x`) or merge the new starter if you want it in an older profile.

Language extras are declared in the normal LazyVim file
`lazyvim.json`: TypeScript/JavaScript, JSON, YAML, Markdown, Python, Rust,
Docker, TOML, debugger core, Prettier and ESLint. The declared extra plugins are
already in the package (including `crates.nvim` and `rustaceanvim`), and the
Rust language server is bundled. Other language servers and tools they need may
install on demand through Mason. The core editor itself does not send you to a
terminal to install Neovim.

## Use

Open a Session and the right sidebar's Start guide. The package carries its own
Lazygit integration, so the guide shows one **LazyVim | Lazygit** capsule.
Choose **LazyVim** in the capsule. A core terminal tab named LazyVim opens in
the Session workspace with `nvim --listen <socket> .` and the isolated LazyVim
profile; the trailing `.` opens the workspace, so LazyVim's file explorer is
visible immediately. The terminal survives tab and Session switches and page
reloads while Neovim lives; closing it ends the process and unlinks the Session
socket lazily.

The Lazygit half opens the embedded provider and uses the bundled binary. The
separate dsh-lazygit plugin is only for Git-only profiles; do not select both
plugins at once.

The starter options enable line wrap with the `+++` wrapped-line marker, mouse
support, and spaces with two-space indentation; Python's recommended four-space
filetype style is turned off. These are defaults in the packaged starter. An
existing profile keeps its own options file, so merge the settings if it was
seeded before they changed.

### Co-editing loop

1. Open LazyVim from the Start guide.
2. Select the lines you want to discuss or change.
3. Click **Attach** in the composer and send the quote with your request.
4. The agent reads or reveals the buffer and edits it on request; review and
   save the result in Neovim.

Before a release, with LazyVim live for the Session, run `npm run health`; it
uses the same filtered report as the agent tool and exits non-zero unless the
core LazyVim health section and required readiness are green. Known limits of
DSH's terminal (the Kitty graphics protocol and optional image/media tools) are
reported as warnings; errors are reserved for actionable plugin problems.

## Settings and project info

The gear at the end of the LazyVim guide card opens **LazyVim settings** in the
right sidebar. The same card carries its Lazygit half using the embedded G
plaque, and the settings page also opens the **Lazygit info** tab. The capsule
has no separate info button. The
LazyVim settings tab carries an always-visible **About dsh-lazyvim** section:
what the bundle is and can do, links to LazyVim, Neovim and this project, a
clear notice that this is not the LazyVim/Neovim project, and license links.
Nothing is shown in Vim at startup.

The settings tab lets you:
- **Export config** as `dsh-lazyvim-config.tar.gz` (the config folder without
  `.git`) or **Import config** from such an archive; an import keeps a backup
  under `~/.local/share/dsh-lazyvim/backups/` and preserves the existing `.git`,
  and takes effect after restarting LazyVim;
- configure a **dotfiles repository** (URL and branch) and use **Back up** /
  **Restore**. The repository root mirrors the LazyVim config folder; backup
  commits and pushes, restore keeps a backup first. Git authentication is the
  user's normal git/SSH setup.

Importing a config runs its Lua on the next LazyVim start. Only import archives
and repositories you trust. The archive excludes plugin data; the dotfile repo
is separate from the config's own `.git`. Export, import and dotfiles actions
report their result inline in their card.

The agent has these tools in the Session's own editor:

| tool | what it does |
|---|---|
| `vim_read` | Read-only: active file, cursor, visual selection and bounded LSP diagnostics. It never changes the buffer. |
| `vim_notify` | Read-only floating preview of a file or line range; it leaves the active buffer, cursor, selection and unsaved state alone. |
| `vim_show` | Read-only real-file reveal: opens the file at a line/range in a **new tab** (even when already visible). The previous tab, cursor and unsaved state stay untouched; in the new tab it moves the cursor, marks the range and intentionally leaves visual/insert mode. It never edits text or saves. |
| `vim_edit` | Read/write buffer edit: replaces an inclusive line range, undoable in Neovim, never saving to disk. |
| `vim_exec` | Read/write Ex command: runs an Ex command or multi-line Ex script and returns bounded output/errors. It can save, quit, run a shell and open plugin UIs. |
| `vim_keysend` | Read/write key input: sends actual keys in Neovim key notation; mappings and the current mode apply. It can drive any keyboard interaction. |
| `lazyvim_health` | Runs the `:LazyHealth` command and returns a filtered core/warning/error report with notable findings. |

`vim_show` can start LazyVim in a new core-terminal tab when no editor is live
and the Web client is open. `lazyvim_health` returns the filtered overview, not
the full multi-thousand-line buffer; pass `section` to get one section's full
findings.

All tools are scoped to the calling Session and its workspace; the Vim tools
also accept the live LazyVim config root (`~/.config/dsh-lazyvim`). A second
Session cannot use this Session's editor. `vim_read`, `vim_notify`, `vim_edit`,
`vim_exec` and `vim_keysend` report a missing editor.

While a LazyVim editor is live, the **composer's right tool row** offers
**Attach editor selection** (short label **Attach**). It lives inside the
composer card, so it disappears when the composer closes. It asks the Host for
the same Session socket's current visual selection and inserts it as an atomic
composer quote through the public input action face. The control tracks the
editor's live state while the composer is open, so it appears and disappears
without a page reload. It is a composer control, not an agent tool. The
selection is read only when the control is clicked; there is no live cursor
stream or follow mode.

<details>
<summary><b>First-run notes</b></summary>

<br>

- The pinned LazyVim core and declared extra plugins are already in the package.
  LazyVim may still fetch language servers and tools on demand and shows that
  work through Mason. User config lives outside the package after seeding.
- The profile has `checker.enabled = false` and Lazy.nvim's luarocks support
  disabled; the preinstalled LazyVim core and extras are shipped pinned and
  without git history, so plugin updates come with the DSH package. Your own
  additions under `lua/plugins/local.lua` are normal lazy.nvim plugins and can
  be managed there.
- A missing C compiler or Treesitter parser does not block the editor. LazyVim's
  own `:checkhealth` is the place to see language tooling status.
- The plugin serves one regular JetBrainsMono Nerd Font face through a fixed
  Host route and selects it through the normal terminal-font setting. DSH's
  client-package asset route serves image extensions only, so it cannot carry a
  font. The setting applies to all terminal tabs, not a single panel; an
  explicit profile setting wins over the bundle default. No terminal DOM
  patching is involved.

</details>

## Releases

The repository ships the four-workflow release layout in
[`.forgejo/workflows/`](.forgejo/workflows):

| workflow | trigger | what it does |
|---|---|---|
| [`ci.yml`](.forgejo/workflows/ci.yml) | push to `master`, manual | build, tests, committed-build check and `npm pack --dry-run` |
| [`publish.yml`](.forgejo/workflows/publish.yml) | tag `v*`, manual = auth check + dry run | publishes to the pvlb.dev Forgejo registry with the authorized-integration OIDC token (`AUDIENCE` variable) |
| [`publish-npmjs.yml`](.forgejo/workflows/publish-npmjs.yml) | tag `v*`, manual = checks only | stages the version on npmjs (`NPMJS_TOKEN`, stage-only); a maintainer approves with 2FA |
| [`release.yml`](.forgejo/workflows/release.yml) | tag `v*`, manual = notes preview | creates the Forgejo release from `CHANGELOG.md` and attaches the tarball |

```bash
# the tag must equal v<package.json version>
VERSION=$(node -p "require('./package.json').version")
git tag -s "v$VERSION" -m "dsh-lazyvim v$VERSION"
git push origin "v$VERSION"
```

Every workflow is idempotent: an existing registry version, npmjs version or
release page is skipped, never overwritten. No workflow runs on
`pull_request` — the runner exposes the host Docker socket and the repository is
public.

## Development

```bash
npm ci
npm run build
npm test
npm run check
```

The Host and Client are built from `src/` with esbuild; `lib/` is committed.
The generated `starter/lazy-core.tar.gz` preserves the git metadata of the
preinstalled plugin set. `bin/nvim/` contains the pinned upstream builds and
`starter/nvim/` the isolated LazyVim config. CI runs on Forgejo Actions on
`master` and manual dispatch; there is no `pull_request` trigger.

Maintainer notes live in the separate `agentic/dsh-lazyvim` repo, cloned as
`AGENTS.d/`; they are internal-only and not needed to install or use the plugin.

## DSH Plugin listing

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.

## License

Apache-2.0 for this plugin. Neovim, Lazygit, LazyVim/its plugin set and
JetBrainsMono Nerd Font retain their own licences; see
[`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
