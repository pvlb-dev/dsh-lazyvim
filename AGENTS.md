# AGENTS.md — dsh-lazyvim working map

| field | value |
|---|---|
| project | dsh-lazyvim |
| purpose | LazyVim in the DSH Web core terminal, linked to the agent's Session; working means the Start guide opens it and `vim_read`, `vim_notify`, `vim_show`, `vim_edit`, `vim_exec`, `vim_keysend` and `lazyvim_health` operate on the same live buffers |
| org / repo | `dsh-plugins/dsh-lazyvim` |
| origin | `git@git.pvlb.dev:dsh-plugins/dsh-lazyvim.git` |
| knowledge repo | `git@git.pvlb.dev:agentic/dsh-lazyvim.git` |
| package | `npm:dsh-lazyvim` (npmjs + pvlb.dev Forgejo registry) |

**This file is a map, not the manual.** It carries the contract, the house
rules, the trigger table and the traps that bite first.

## What this is

`dsh-lazyvim` is a DSH Web bundle that opens Neovim with LazyVim from the right
sidebar's Start guide, using the **existing core terminal** as the editor
surface. It links the calling Session to that editor over Neovim RPC and
provides `vim_read`, `vim_notify`, `vim_show`, `vim_edit`, `vim_exec`, `vim_keysend` and `lazyvim_health`.

The primary bundle is **`dsh-lazyvim`**. It carries **`dsh-lazygit` 0.2.x** as a
regular package dependency and its bundle patch inserts the dsh-lazygit row, so
installing `dsh-lazyvim` mounts both halves and the Start guide shows one
LazyVim | Lazygit capsule. No separate dsh-lazygit install is needed.
`dsh-lazygit` remains usable alone as the Git-only plugin. If its plugin row is
disabled, the LazyVim tab contributes a LazyVim-only card as a fallback. Neovim
(Linux x64/arm64), fzf, fd,
rust-analyzer, the LazyVim core and the declared extra plugins are bundled and
pinned. rustc/cargo and a C compiler stay host prerequisites. Optional language tools
are shown through LazyVim's own health; the first open must not send the user
to a terminal for a package scavenger hunt. See `AGENTS.d/architecture.md`.

## AGENTS.d — the private knowledge repo, not part of this repo

`AGENTS.d/` is a **separate private clone**, in `.gitignore`, never committed here:

```bash
git clone git@git.pvlb.dev:agentic/dsh-lazyvim.git AGENTS.d
```

**Do not clone `agentic/deepseed-*` as AGENTS.d.** Those are templates. Cloning
one gives the seed's notes, not this project's. If the knowledge repo cannot be
reached, say so instead of guessing.

| file | holds |
|---|---|
| `AGENTS.d/GIT.md` | commit identity, signing and credentials |
| `AGENTS.d/forge.md` | CI, package identity, bundled assets, public release path |
| `AGENTS.d/architecture.md` | bundle composition, terminal handoff, Neovim/RPC bridge |
| `AGENTS.d/deployment.md` | local profile installation and the operator smoke checklist |
| `AGENTS.d/gotchas.md` | terminal ownership, client composition, fonts, RPC traps |

**If a document named here is absent, this file stands.** `AGENTS.d/forge.md` wins
over the house rules *once it exists*; until then, the house rules below are the
authority, not a reason to stop.

## The contract

- **Commits are signed as `dsh <dsh@pvlb.dev>` and pushed.** A change that is not
  pushed does not exist. Convention: `type(scope): sentence`, e.g.
  `fix(ci): pin the runner label`.
- **Default branch is `master`.** Branch as `feat/<slug>`, `fix/<slug>`.
- **Work state lives in Forgejo issues**, not in a file. Label at creation:
  `type/task`, `type/bug`, `area/*`, `priority/now|next|later`.
  Two bare labels beyond those families: `needs-operator` (a human must act) and
  `NaNs` (needs a fresh context; handoff in the body).
- **Milestones for anything longer than a couple of weeks.** The milestone is the
  *question* ("does local inference work on a mid-range phone?"), the issues are
  the steps, and the milestone body says what "done" means. Create them in
  Forgejo, not only in prose. Below two weeks, skip it.
- **A PR is free to be self-merged once CI is green** — and the branch gate is
  `workflow_dispatch`, not a `pull_request` trigger: run the CI workflow manually
  against `feat/<slug>`. If a repo has stricter rules, `AGENTS.d/forge.md` says so
  and wins.
- **No secrets in a commit.** Credentials live in the DSH credential store
  (`refs:`), referenced by name. CI cannot read that store; CI secrets are a
  different mechanism (below).
- **Small, reversible steps**, verified with a real command rather than an
  assumption.
- **Machine and tooling issues go elsewhere.** File them in the repository that
  owns the machine or tool, never in a commit message.

## House rules — the same in every project, do not re-derive them

**CI is Forgejo Actions**, workflows in `.forgejo/workflows/*.yml`.

- **`runs-on: docker`** — the only label you need. The runner is
  `ghcr.io/catthehacker/ubuntu:act-22.04` with node, git, docker CLI and build
  tools pre-pulled.
- **Never add a `pull_request` trigger.** The runner hands every job the host
  Docker socket, so only maintainer-controlled events may execute a workflow:
  `push` on `master` and `workflow_dispatch`. This is not caution, it is the
  condition under which the runner is safe.
- **Runner capacity is 1** and the job timeout is 30 minutes. One job at a time,
  keep a job under ~1 GB, aim for 15 minutes.
- **Publish on `v*` tags only**, never on a branch.
- **External registries skip themselves when their secret is absent.** A missing
  `PYPI_TOKEN` or `NPMJS_TOKEN` must never block the Forgejo publish — write the
  job as `if: ${{ secrets.X != '' }}`.
- **Release notes come from `CHANGELOG.md`** and the release job is idempotent
  and fails independently, so a release-page problem never blocks a publish.
- **npm publishes are staged**, not direct: CI stages with a stage-only token and
  a maintainer approves with 2FA.
- **Tags are signed with the same key as commits** (`git tag -s`).
- **The agent may tag on a green `master`.** Shipping a version is not an
  operator-only action; creating repo secrets is (see `AGENTS.d/forge.md`).

`.forgejo/workflows/ci.yml` is the real check job: one Node 24 job that builds,
runs the unit and bundled-Neovim tests, and verifies the packed artifact. The
release workflow set is `ci.yml`, `publish.yml`, `publish-npmjs.yml`,
`release.yml` plus `scripts/release-notes.mjs`; it follows the public
`dsh-plugins` layout. The Forgejo registry publishes through the
authorized-integration OIDC audience; npm stages with `NPMJS_TOKEN` and needs a
maintainer's 2FA approval.

## Trigger table

Add a row the first time a task makes you read a file twice.

| if the task touches… | read first |
|---|---|
| CI, secrets, the registry, this repo's workflow set | `AGENTS.d/forge.md` |
| how it is built, the data model, the moving parts | `AGENTS.d/architecture.md` |
| how it runs, where, and how it gets updated | `AGENTS.d/deployment.md` |
| a machine problem, not a code problem | the repository that owns the machine or tool |
| something that broke once already | `AGENTS.d/gotchas.md` |
| git identity, signing, credentials | `AGENTS.d/GIT.md` |
| what is open and who owns it | the Forgejo issues |

## Project traps

- **The core terminal owns the terminal.** Do not add a custom terminal view,
  xterm dependency, window holds or reconnect loop.
- **Guide-card composition:** `dsh-lazyvim` carries `dsh-lazygit` and mounts its
  row, so the default is one LazyVim | Lazygit capsule. While a dsh-lazygit
  guide entry is present, the LazyVim tab registers no guide entry of its own
  and replaces the dsh-lazygit guide entry. Only when that entry is absent
  (the dependency row is disabled) does the tab contribute its own LazyVim
  Start-guide entry (see `needsOwnGuideEntry` in
  `src/client/guide-seat.js`). Never show both LazyVim cards at once. The
  capsule uses the V plaque and keeps the LazyVim settings gear; its Lazygit
  half takes the G plaque from dsh-lazygit's guide registration and keeps the
  paired Lazygit info reachable from settings, not as a guide-side info button.
- **dsh-lazygit is delivered, not installed separately.** Keep it in
  `dependencies` and keep its Host row in `cordis.patch.yml`. Installing
  `dsh-lazyvim` must deliver the Lazygit provider and binaries like any other
  dependency; do not turn it back into a peer or tell users to add a second
  plugin. The standalone dsh-lazygit bundle remains for Git-only users.
- **Fonts are not client-package assets.** `/plugins/<package>/assets/...`
  serves images only; the regular Nerd Font is on the Host route.
- **dsh-plugin.org resolves the npm entry through the GitHub mirror.** The hub
  crawls `github.com/pvlb-dev/dsh-lazyvim` (topic `dsh-plugin`, README listing
  statement). Its in-app resolver only accepts the npm install command when the
  package's `repository` resolves to that GitHub repo and the package has the
  `dsh-plugin` keyword or `dsh` manifest. `homepage` and `bugs` may stay on
  Forgejo.
- **Seeding never overwrites.** New starter defaults apply only to fresh
  profiles; merge them into an existing profile by hand.
- **The editor tools are capability-based, not permission-gated.** `vim_read`,
  `vim_notify` and `vim_show` are read-only; `vim_edit` changes only the buffer
  and never saves; `vim_exec` and `vim_keysend` are read/write and can save,
  quit, run a shell, open plugin UIs and drive any keyboard interaction. Do not
  add explicit-user-request or UI-only restrictions; the operator rejected that
  wording. `vim_notify` is the non-intrusive floating preview and `vim_show`
  the real-file reveal in a new tab; both never edit text or save. Keep the
  real-Neovim tests.
- **The live config root is trusted.** `~/.config/dsh-lazyvim` is accepted by
  the Vim tools in addition to the Session workspace; the repo starter remains
  the template for new profiles and seeding never overwrites.
- **The project info lives in the settings tab, not in Vim startup.** The old
  plugin-loaded welcome float and its `--cmd` injection were removed by operator
  direction. The About card in the right-sidebar settings tab is always visible
  and carries the project links, non-affiliation notice and license links.
- **Config import is explicit and backed up.** Export excludes `.git`; import
  keeps a backup and preserves an existing `.git`. Dotfile repositories mirror
  the config root and need the user's git credentials. Imported config runs Lua.
- **Settings use the guide gear, not a fifth guide entry.** A new
  `lazyvim-settings` tab kind and the gear inside the existing LazyVim
  Start-guide card (standalone or combined) open the right-sidebar settings
  page. Do not add a Vim-startup info float back.
- **Editor selection is a composer input control.** Register it in
  `conversation.input.right`, inside the composer card, so it hides with the
  composer. Do not put it in `conversation.composer.dock`: that seat is ambient
  below the card and stayed visible when the composer was closed. The live
  editor is the core terminal; a floating pill there would need a core chrome
  slot. Presence must keep polling the Session socket while the composer is
  mounted: a check that stops once the editor is live leaves open/close stale
  until a page reload.
- **`lazyvim_health` is a filtered diagnostic.** Run `:LazyHealth`, capture the
  health buffer, return core/warning/error summary and notable findings; never
  dump the full multi-thousand-line buffer by default. Core is the LazyVim
  health section plus required readiness. The starter disables Lazy rocks (no
  packaged rockspec plugins), and known DSH-terminal image-protocol/optional
  media-tool errors are downgraded to warnings; any other error stays visible.
- **`vim_show` is intentionally intrusive.** It opens the real buffer in a new
  tab (preserving the current tab/window/editing context), moves the cursor and
  marks the range, but never edits text. Without a live
  editor it starts LazyVim in a new core terminal tab through the guide's launch
  reservation and a user terminal; do not add a second terminal owner.

## Repo layout

```text
AGENTS.md               this map
README.md               what this is and how to install it
.gitignore              AGENTS.d/ and build/staging noise
.forgejo/workflows/     CI, Forgejo/npm publish and release workflows
AGENTS.d/               private knowledge clone (ignored, never committed)
  GIT.md                auth and signing
  architecture.md       bundle, terminal handoff, Neovim and agent RPC
  deployment.md         local profile installation and smoke checks
  forge.md              CI, package and release reality
  gotchas.md            traps that cost a round
src/                    Host and Client sources
starter/nvim/           isolated LazyVim starter (extras in lazyvim.json)
starter/lazy-core.tar.gz  pinned LazyVim core + extras plugin set
bin/nvim/               pinned Neovim trees and manifest
scripts/                build, package checks and release notes
test/                   unit, seed and real-Neovim tests
lib/                    generated Host and Client bundles (committed)
```

## Working commands

```bash
npm ci
npm run build
npm test
npm run check
npm run health   # live Session profile; release gate
```

Install the local `dsh-lazyvim` checkout through the DSH plugin manager; its
`dsh-lazygit` dependency comes with it. The Web client needs a page refresh
after a new client bundle or plugin enable/disable is installed.
Details and the smoke checklist live in `AGENTS.d/deployment.md`.

## House rule: keep this file small

The harness feeds `AGENTS.md` to the model as session instructions and silently
truncates past **65,536 bytes**. New detail goes into `AGENTS.d/`, with a trigger
row here — never inline.
