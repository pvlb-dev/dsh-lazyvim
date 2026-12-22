# AGENTS.md — dsh-lazyvim on srvbtw

| field | value |
|---|---|
| project | dsh-lazyvim |
| purpose | LazyVim in the DSH Web core terminal, linked to the agent's Session; working means the Start guide opens it and `vim_read`, `vim_show` and `vim_edit` operate on the same live buffers |
| org / repo | `dsh-plugins/dsh-lazyvim` |
| origin | `git@git.pvlb.dev:dsh-plugins/dsh-lazyvim.git` |
| knowledge repo | `git@git.pvlb.dev:agentic/dsh-lazyvim.git` |
| package | `npm:dsh-lazyvim` (planned; no release yet) |

You are **Deeps**; the operator is **Master**. The machine manual is the `ops`
wiki. **This file wins over it** on anything project-specific — and the wiki is
still the place to look for machine facts this file does not carry.

**This file is a map, not the manual.** It carries the contract, the house
rules, the trigger table and the traps that bite first.

## What this is

`dsh-lazyvim` is a DSH Web bundle that opens Neovim with LazyVim from the right
sidebar's Start guide, using the **existing core terminal** as the editor
surface. It links the calling Session to that editor over Neovim RPC and
provides `vim_read`, `vim_show` and `vim_edit`.

The suite is the paired profile **`dsh-lazygit` + `dsh-lazyvim`**, both selected.
`dsh-lazyvim` replaces the Lazygit guide card with one LazyVim | Lazygit
capsule; it does not add a fifth guide entry or activate another bundle's row.
`dsh-lazygit` remains usable alone. Neovim (Linux x64/arm64), the LazyVim core
and the declared extra plugins are bundled and pinned. Optional language tools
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
| `AGENTS.d/GIT.md` | commit identity, signing, tokens, the box's SSH workaround |
| `AGENTS.d/forge.md` | CI, package identity, bundled assets, deferred release path |
| `AGENTS.d/architecture.md` | bundle composition, terminal handoff, Neovim/RPC bridge |
| `AGENTS.d/deployment.md` | local profile installation and the operator smoke checklist |
| `AGENTS.d/gotchas.md` | terminal ownership, client composition, fonts, RPC traps |

**If a document named here is absent, this file stands.** `AGENTS.d/forge.md` wins
over the house rules *once it exists*; until then, the house rules below are the
authority, not a reason to stop.

## The contract

- **Commits are signed as `dsh <dsh@pvlb.dev>` and pushed.** A change that never
  left the box does not exist. Convention: `type(scope): sentence`, e.g.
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
- **Machine and tooling issues go elsewhere.** File them with
  `gitea_issue_create` in the repo that owns the machine, never in a commit
  message:

  | the problem is on… | file it in |
  |---|---|
  | srvbtw (this box) | `srvbtw` |
  | the pvlb.dev box (services that edge) | `srv` |
  | the laptop / t14 | `t14` |
  | a DSH plugin or a missing tool | `dsh-plugins` |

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
runs the unit and bundled-Neovim tests, and verifies the packed artifact. It is
not a skeleton. When the first release is due, copy all four from
**`dsh-plugins/dsh-gitea@master`**:
`ci.yml`, `publish.yml`, `publish-npmjs.yml`, `release.yml`, plus
`scripts/release-notes.mjs` (the release job needs it, and it reads
`CHANGELOG.md`). Then **replace the hardcoded namespace and package name** — the
reference copies publish to `dsh-plugins` under their own name, and a package in
the wrong namespace cannot be retracted.

## Trigger table

Add a row the first time a task makes you read a file twice.

| if the task touches… | read first |
|---|---|
| CI, secrets, the registry, this repo's workflow set | `AGENTS.d/forge.md` |
| how it is built, the data model, the moving parts | `AGENTS.d/architecture.md` |
| how it runs, where, and how it gets updated | `AGENTS.d/deployment.md` |
| a machine problem, not a code problem | the table in *The contract* |
| something that broke once already | `AGENTS.d/gotchas.md` |
| git identity, signing, credentials | `AGENTS.d/GIT.md` |
| what is open and who owns it | the Forgejo issues |

## The traps that bite first on srvbtw

- **7.6 GiB RAM, 4 cores, and DSH itself holds ~3.6 GiB of it.** Forgejo,
  PostgreSQL, Vaultwarden and Syncthing live on `srv`, not here, so this box is
  roomier than it sounds — but a job that wants 4 GiB will collide with the agent
  that is running it. Budget a job at ~1 GiB unless you have checked `free -h`.
- **Arch, minimal.** Tools that exist on a normal distribution may simply not be
  installed. Check before relying on one.
- **Kein sudo in der Agentensession.** Root-Arbeit läuft über ein Issue in `ops`,
  nicht über ein Passwort.
- **Rootless Docker maps UIDs.** Files written by a container can appear as
  `100000+` and become unwritable. Prefer a user-level service where possible.
- **The box is the workspace.** Sessions, the credential store and the scheduler
  live on the same disk as this repo.

## Repo layout

```text
AGENTS.md               this map
README.md               what this is and how to install it
.gitignore              AGENTS.d/ and build/staging noise
.forgejo/workflows/     CI; one real Node 24 check job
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
scripts/                build and package checks
test/                   unit, seed and real-Neovim tests
lib/                    generated Host and Client bundles (committed)
```

## Working commands

```bash
npm ci
npm run build
npm test
npm run check
```

Install the local checkout through the DSH plugin manager and select both
dsh-lazygit and dsh-lazyvim. The Web client needs a page refresh after a new
client bundle is installed. Details and the smoke checklist live in
`AGENTS.d/deployment.md`.

## House rule: keep this file small

The harness feeds `AGENTS.md` to the model as session instructions and silently
truncates past **65,536 bytes**. New detail goes into `AGENTS.d/`, with a trigger
row here — never inline.
