# Changelog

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
