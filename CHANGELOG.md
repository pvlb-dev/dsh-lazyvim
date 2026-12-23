# Changelog

## 0.3.0 — unreleased

- Add `vim_reveal`: open/focus the real file in LazyVim at a line or range, move
  the cursor and mark the range without editing text. It intentionally leaves
  visual/insert mode; `vim_show` remains the non-intrusive floating preview.
- When no editor is live, `vim_reveal` starts LazyVim in a new core terminal tab
  through the same launch path as the guide, using a user terminal and a client
  terminal watcher. The guide and agent start share a reservation and cannot
  start two editors.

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
