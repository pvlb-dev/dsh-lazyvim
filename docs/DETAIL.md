# LazyVim for DSH

LazyVim in DeepSeek Harness's existing core terminal, with the agent linked to
the same editor.

The Start guide shows one **LazyVim | Lazygit** capsule. The package embeds the
dsh-lazygit Host/Client integration (0.2.2) and the pinned lazygit 0.69.0
binaries, so it has its own Lazygit provider without a second plugin install.
Selecting LazyVim opens a normal core terminal in the Session workspace, starts
Neovim with the isolated `dsh-lazyvim` profile and names the tab LazyVim; the
Lazygit half opens the embedded provider. dsh-lazyvim does not replace the core
terminal. The card shows the V plaque and ends with the LazyVim settings gear;
it uses the embedded G plaque and the settings page opens the **Lazygit info**
tab. The independent dsh-lazygit plugin remains a separate Git-only product;
keep its bundle disabled if it is installed alongside dsh-lazyvim.

## What is included

- The Lazygit integration adapted from dsh-lazygit 0.2.2: its provider, G
  plaque, launcher and info tab, plus pinned lazygit 0.69.0 binaries for Linux
  x64 and arm64. The standalone dsh-lazygit plugin remains a separate Git-only
  product.
- Neovim 0.13.0, pinned for Linux x64 and arm64, with archive and binary
  checksums. A compatible system `nvim` is the fallback.
- The pinned LazyVim starter, core and default extra plugins. The language
  extras live in the normal `lazyvim.json`, so the good defaults load without a
  custom `lua/plugins/` tree.
- JetBrainsMono Nerd Font 3.5.1 Regular, served by a fixed Host route and
  selected through DSH's terminal-font setting.
- Default language extras: TypeScript/JavaScript, JSON, YAML, Markdown, Python,
  Docker, TOML, debugger core, Prettier and ESLint.
- Starter options: wrap with the `+++` continuation marker, mouse, and
  spaces-for-tabs with two-space indentation (Python's four-space recommended
  style is disabled).
- Agent tools `vim_read`, `vim_notify`, `vim_show`, `vim_edit`, `vim_exec` and
  `vim_keysend` over the Session's Neovim RPC socket; the Vim tools may also
  address the live LazyVim config root. `vim_read`, `vim_notify` and `vim_show`
  are read-only: the first reads editor state, the second previews without
  moving focus, and the third opens the real file in a new tab. `vim_edit`
  changes only the buffer and never saves. `vim_exec` and `vim_keysend` are
  read/write and can save, quit, run a shell or drive any keyboard interaction.
  `lazyvim_health` runs LazyHealth and returns a filtered core/warning report;
  `vim_show` can start LazyVim in a core terminal when none is live.
- A composer control that attaches the current live visual selection as a
  quote through the public input action face; it is not an agent tool.

## Boundaries

The plugin does not own a terminal renderer, window holds or reconnect loop.
Those stay with the core terminal. The editor tools are Session- and
workspace-scoped; edits are unsaved buffer changes, not silent file writes.
JetBrainsMono Nerd Font is bundled and selected through DSH's global terminal
font setting; LazyVim's own `:checkhealth` reports missing optional language
tooling.

`dsh-lazygit` is not a dependency of this package. The Git half is embedded
here, and the standalone dsh-lazygit plugin is its own product. See the README
for the local install and first-run notes.


## Settings and project info

The gear in the LazyVim guide card opens the LazyVim settings tab:
export/import the LazyVim config as `dsh-lazyvim-config.tar.gz` (with a backup
kept), back up or restore the config through an optional dotfiles repository, and
read an always-visible About section with the project links, non-affiliation
notice and license links. Nothing is shown in Vim at startup.
