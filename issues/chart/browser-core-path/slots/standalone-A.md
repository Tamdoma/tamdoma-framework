# standalone, slot A (2026-10-01, main 1d690f22e)

## Live facts
- S1. `.claude/browser-core` is almost self-contained: own package.json (`@tamdoma/browser-core-dev`, private, Node >=22), own tests. Framework coupling: runtime dir `~/.tamdoma/browser-core/runtime` (`scripts/cdp-core.mjs:70`), and one e2e spec imports `../../../skills/_shared/libraries/static-http.mjs` (`tests/e2e/satellite-live-replay.spec.mjs:18`).
- S2. History: 29 commits, the oldest is the 2026-04-20 "chore: compact local history". Subjects name framework internals (in-repo-adapter, rendered-variant-review, live-replay). No client names in files (grep for consumer names: none).
- S3. Link precedent: akrogon `install` links one checkout into `~/.claude/skills`, `~/.agents/skills`, `~/.codex/skills`, `~/.pi/agent/skills`, stops on conflicts and prints removal commands, updates with `git pull` (/home/ivan/Work/infra/akrogon/README.md:59-86). `~/.agents/skills` already holds a third-party `dev-browser` skill.
- S4. A new repo can receive akrogon handoffs only after it is registered (chart-issues Handoff rule). Not registered yet.

## Questions
### 1. New name
- Candidates (npm view + gh search repos --match name, 2026-10-01): `surfhand` (npm free, 0 repos), `webreins` (free, 0), `steerweb` (free, 0), `tabhand` (free, 3), `browsectl` (free, 3). Taken: tabpilot, cdpilot, tabwright, handrail. `agent-browser` and `browser-use` are existing projects.
- Recommend `surfhand`: short, free everywhere checked, says what it is (hands on the web). The skill description carries the trigger words, so the name can be a brand.
- Research: better-than-training · https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices (2026-10-01): name lowercase letters, numbers and hyphens, max 64; "The description is critical for skill selection". · lets the name be a brand while the description says "browser".
- Pitfalls: the hook's skill rule blocks unknown browser-shaped skill names (`browser-policy.ts:675-690`), so the new name must be added to its allowlist (framework-link fork). Renaming also renames the runtime dir and the CLI.

### 2. Keep the git history or start fresh?
- 2a (recommended): fresh repo, one initial commit of the current code. History is short (S2), starts from a compaction, and names private framework work.
- 2b: keep the 29 commits with `git subtree split --prefix=.claude/browser-core` (built into git, filter-repo is not installed).
- Research: better-than-training · git-subtree(1) and repo inspection (S2).
- Pitfalls: 2b publishes private commit messages. 2a loses blame for April-September changes.

### 3. Who builds the first standalone version?
- 3a (recommended): you create and register the new repo with akrogon, and this chart hands it a leaf: copy, rename, drop framework coupling (S1), and an `install` command that links into all four folders like akrogon. The framework leaf waits for it.
- 3b: you build the standalone repo yourself, and this chart only hands off the framework side once your repo has a stable install path and command.
- Pitfalls: with 3b the framework leaf has no contract to code against until your repo exists. Registration is a human-only step (S4).

### 4. GitHub owner and license?
- Owner: Tamdoma org or your personal account. License: MIT (simple, common for dev tools) or Apache-2.0 (adds a patent grant).
- Pitfalls: the license must be set before the first public push.

## Fog
- Pi reads `~/.pi/agent/skills`. Whether Pi and Codex follow symlinked skill folders needs the fresh-session check (CHART Fog).
