# Third-party notices

`dsh-lazyvim` itself is Apache-2.0 (see `LICENSE`). This package also carries a
pinned Neovim build and a preinstalled LazyVim/Neovim plugin set. The licences
of those components are reproduced or retained below.

## Neovim 0.13.0

The Linux x64 and arm64 trees under `bin/nvim/0.13.0/` are upstream Neovim
builds. Neovim is Apache-2.0, with portions under the Vim licence. The complete
notice, including the Vim licence text, is in
[`LICENSES/neovim-Apache-2.0.txt`](LICENSES/neovim-Apache-2.0.txt).

## LazyVim starter

The default configuration under `starter/nvim/` is derived from the LazyVim
starter. LazyVim is Apache-2.0; its licence is in
[`LICENSES/lazyvim-Apache-2.0.txt`](LICENSES/lazyvim-Apache-2.0.txt).

## Lazygit integration

The Lazygit Host and Client code under `src/host/lazygit/` and
`src/client/lazygit/` is adapted from the independent
[dsh-lazygit](https://git.pvlb.dev/dsh-plugins/dsh-lazygit) plugin, version
0.2.2. That code is Apache-2.0; its licence is in
[`LICENSES/dsh-lazygit-Apache-2.0.txt`](LICENSES/dsh-lazygit-Apache-2.0.txt).

## Lazygit 0.69.0

`bin/lazygit/0.69.0/` carries the upstream Linux x64/arm64 executables. Lazygit
is MIT-licensed, Copyright (c) 2018 Jesse Duffield; see
[`LICENSES/lazygit-MIT.txt`](LICENSES/lazygit-MIT.txt). The upstream notice is
also at `bin/lazygit/0.69.0/LICENSE`. Source and release assets are at
<https://github.com/jesseduffield/lazygit/releases/tag/v0.69.0>; the archive and
executable SHA-256 values are in
[`bin/lazygit/manifest.json`](bin/lazygit/manifest.json).

## fzf 0.76.0

`bin/tools/fzf/0.76.0/` carries the upstream Linux x64/arm64 builds. fzf is
MIT-licensed; see [`LICENSES/fzf-MIT.txt`](LICENSES/fzf-MIT.txt).

## fd 10.5.2

`bin/tools/fd/10.5.2/` carries the upstream musl Linux x64/arm64 builds. fd is
MIT or Apache-2.0; see [`LICENSES/fd-MIT.txt`](LICENSES/fd-MIT.txt) and
[`LICENSES/fd-Apache-2.0.txt`](LICENSES/fd-Apache-2.0.txt).

## rust-analyzer 2026-12-21

`bin/tools/rust-analyzer/2026-12-21/` carries the upstream GNU Linux
x64/arm64 server binaries. rust-analyzer is MIT or Apache-2.0; see
[`LICENSES/rust-analyzer-MIT.txt`](LICENSES/rust-analyzer-MIT.txt) and
[`LICENSES/rust-analyzer-Apache-2.0.txt`](LICENSES/rust-analyzer-Apache-2.0.txt).

## JetBrainsMono Nerd Font 3.5.1

The TTF file in `assets/fonts/` is the Regular face of the
`JetBrainsMono Nerd Font` family from
[Nerd Fonts v3.5.1](https://github.com/ryanoasis/nerd-fonts), patched from
JetBrains Mono. Both the base font and the patched family are under the SIL Open
Font License 1.1. See
[`LICENSES/jetbrains-mono-OFL.txt`](LICENSES/jetbrains-mono-OFL.txt) and
[`LICENSES/nerd-fonts-OFL.txt`](LICENSES/nerd-fonts-OFL.txt).

## Preinstalled LazyVim plugin set

`starter/lazy-core.tar.gz` contains the pinned LazyVim core and the default
extras declared in `starter/nvim/lazyvim.json`. Each plugin is extracted to
`lazy/<name>/` and retains its own upstream LICENSE, LICENCE or COPYING file in
that directory. The set is:

- `LazyVim`, `lazy.nvim`, `crates.nvim`, `rustaceanvim`
- `SchemaStore.nvim`, `blink.cmp`, `bufferline.nvim`, `catppuccin`, `conform.nvim`, `flash.nvim`, `friendly-snippets`, `gitsigns.nvim`, `grug-far.nvim`, `lazydev.nvim`, `lualine.nvim`
- `markdown-preview.nvim`, `render-markdown.nvim`
- `mason.nvim`, `mason-lspconfig.nvim`, `mason-nvim-dap.nvim`
- `mini.ai`, `mini.icons`, `mini.pairs`, `noice.nvim`, `nui.nvim`
- `nvim-dap`, `nvim-dap-python`, `nvim-dap-ui`, `nvim-dap-virtual-text`, `nvim-nio`
- `nvim-lint`, `nvim-lspconfig`, `nvim-treesitter`, `nvim-treesitter-textobjects`, `nvim-ts-autotag`
- `persistence.nvim`, `plenary.nvim`, `snacks.nvim`, `todo-comments.nvim`, `tokyonight.nvim`, `trouble.nvim`, `ts-comments.nvim`, `venv-selector.nvim`, `which-key.nvim`

The shipped tree intentionally has no `.git` metadata; the plugin versions are
pinned by `starter/nvim/lazy-lock.json`. The DSH package is the update unit for
those pinned plugins.

## Runtime npm dependencies

The generated Host bundle includes these libraries. Their licence texts are in
`LICENSES/npm/`:

- `@msgpack/msgpack` — ISC — `msgpack-ISC.txt`
- `tar` — BlueOak-1.0.0 — `tar-BlueOak.txt`
- `minizlib` — MIT — `minizlib-MIT.txt`
- `@isaacs/fs-minipass`, `chownr`, `minipass`, `yallist` — ISC/BlueOak — `fs-minipass-ISC.txt`, `chownr-BlueOak.txt`, `minipass-BlueOak.txt`, `yallist-BlueOak.txt`

`esbuild` is a development-only build tool and is not included in the runtime
bundle.
