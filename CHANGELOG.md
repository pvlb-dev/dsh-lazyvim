# Changelog

## 0.3.2 — 2026-12-29

- Keep distro-specific install hints out of healthy Neovim and Lazygit launch
  commands. The hint is only a fallback for a missing binary; previously it was
  always passed as an argument and could be seen in the echoed terminal command.
- Feed `vim_keysend` batches synchronously with which-key's prefix triggers
  temporarily detached. Batched input such as `<Esc>gg50j` no longer loses the
  `gg` to a `g` trigger; the triggers are restored before the tool returns.

## 0.3.1 — 2026-12-27

- Include the complete bundled Neovim runtime again: the `.gitignore` `dist/`
  rule had hidden `runtime/pack/dist` and `runtime/autoload/dist` files from
  clean checkouts, so the npm 0.3.0 tarball omitted 62 Neovim runtime files.
  Track those files and require them in the package verifier; drop the stray
  `nvim.log`.
- Hide the composer Attach control when the Session has no running LazyVim
  terminal. The socket poll alone can stay live if the terminal tab disappears
  before the socket does.

## 0.3.0 — 2026-12-26

- Make `dsh-lazyvim` self-contained: embed the dsh-lazygit Host/Client
  integration (0.2.2) and the pinned lazygit 0.69.0 binaries for Linux
  x64/arm64. The combined LazyVim | Lazygit capsule and Lazygit info work
  without the separate dsh-lazygit plugin; `dsh-lazygit` itself remains an
  independent Git-only plugin. The LazyVim-only fallback card is gone because
  the combined card no longer depends on another plugin.
- Rename the tools: the read-only floating preview `vim_show` is now
  `vim_notify`; the real-file reveal `vim_reveal` is now `vim_show`. Behavior
  and parameters are unchanged.
- `vim_show` opens/focuses the real file at a line or range, moves the cursor and
  marks the range without editing text. It intentionally leaves visual/insert
  mode; `vim_notify` remains the non-intrusive floating preview.
- When no editor is live, `vim_show` starts LazyVim in a new core terminal tab
  through the same launch path as the guide, using a user terminal and a client
  terminal watcher. The guide and agent start share a reservation and cannot
  start two editors.
- Clear a lingering `vim_notify` floating preview when `vim_show` opens the
  real file; a non-focusable overlay could otherwise swallow pointer input.
- Add the LazyVim settings tab (gear in the guide capsule): config
  export/import with backup, a dotfiles repository backup/restore, and an
  always-visible About section with project/attribution/license information.
- `vim_show` now always opens the target in a new tab, so a reveal never
  displaces the user's current tab or unsaved editing context.
- Add `vim_exec` (bounded Ex command output/errors; can save/quit/shell) and
  `vim_keysend` (actual keys for any keyboard interaction).
- Describe the editor tools by capability: `vim_read`, `vim_notify` and
  `vim_show` are read-only; `vim_edit` changes only the buffer;
  `vim_exec` and `vim_keysend` are read/write. Remove the earlier
  explicit-user-request and UI-only restrictions.
- Allow `vim_read`, `vim_notify`, `vim_show` and `vim_edit` to use the live
  `~/.config/dsh-lazyvim` profile root as well as the Session workspace.
- Move **Attach editor selection** into the composer input row so it hides
  when the composer closes (and label it **Attach** there).
- Follow the editor's open/closed state while the composer is mounted so
  **Attach** appears and disappears without a page reload.
- Add the new plugin icon and README hero, and restyle the README around the
  co-editing workflow with package, DSH, Neovim and platform badges.
- Add real screenshots to the README: the Session chat beside the live LazyVim
  editor, the agent explaining that code, and the LazyVim dashboard in the DSH
  core terminal.
- Tighten the README: label the package badge as the master-branch version,
  separate the latest release from `master`, split the install paths, move
  maintainer notes to Development, compute the release tag from
  `package.json`, and keep long tool edge cases out of the table.
- Link the pvlb.dev home repository and its GitHub mirror at the top of the
  README.
- Collapse the install instructions to one npmjs command for both plugins.
- Add the required DSH Plugin Marketplace listing statement to the README.
- Point the npm repository field at the GitHub mirror so dsh-plugin.org can
  resolve the npm install entry.
- Put the carved V plaque in the LazyVim guide button, reuse the G plaque from
  dsh-lazygit 0.2.x, and align the asset layout with that package. Raise the
  dsh-lazygit peer requirement to 0.2.x.
- Keep the combined guide capsule to the LazyVim settings gear; the paired
  Lazygit info tab is now reachable from the LazyVim settings page.
- Show config export/import and dotfiles action results inline in their
  settings card, with success/error tone; an imported config confirms that the
  backup was kept and LazyVim needs a restart.
- Disable Lazy.nvim's luarocks support in the seeded profile (the packaged
  plugins use none) and report known DSH terminal limitations — the missing
  Kitty graphics protocol and optional image/media tools — plus Lazy's
  no-plugins-need-rocks probe as warnings, so a fresh profile's
  `lazyvim_health` reports zero errors.
- Add `lazyvim_health`: runs LazyHealth, filters the health buffer to core
  pass/fail, warning/error totals, non-OK sections and notable findings.
- Add `npm run health` release gate: the same filtered report against the live
  Session profile, failing unless core LazyVim health and required readiness pass.
- Bundle pinned, checksummed `fzf` 0.76.0, `fd` 10.5.2 and `rust-analyzer`
  2026-12-21 for Linux x64/arm64; put them on the editor's PATH. Add the LazyVim
  Rust extra with pinned `crates.nvim`/`rustaceanvim` plugins.
- Keep `rustc`/`cargo`, `cc`, Git, ripgrep and curl as system prerequisites;
  readiness reports bundled tools separately from system compilers.

## 0.2.0 — 2026-12-23

- Add the composer **Attach editor selection** control: it reads the live
  Session socket's visual selection through the Host and inserts a quote with
  `InputActions.insertQuote`. The control is event-driven and reads the
  selection only on click.

## 0.1.0 — 2026-12-23

- First LazyVim profile: core terminal, bundled Neovim, LazyVim core plugin seed,
  language extras, Session-scoped editor sockets and `vim_read`/`vim_show`/`vim_edit`.
- Bundle the Regular JetBrainsMono Nerd Font face, serve it from a fixed Host
  route, and select it through DSH's terminal-font setting.
- Open Neovim on `.` so LazyVim's file explorer starts with the Session workspace.
- Starter options: wrap with `+++`, mouse, two-space spaces-for-tabs, and no
  Python-recommended four-space override.
