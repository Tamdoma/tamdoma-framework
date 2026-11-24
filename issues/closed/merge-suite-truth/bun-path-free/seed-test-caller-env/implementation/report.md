# Report: seed-test-caller-env

Serial-solo implement by A; one commit, `c49b7f2f4a`, on base `cd021adb3d21c6df66cba68f808a18ac873b86ec`.

## Changed files and reasons

- `.claude/hooks/tests/backlink-capture-seeds.test.ts` — `env: {}` → `env: { ...process.env } as Record<string, string>` in the hand-built consumer (D1). The empty env was a state `createReplayConsumer` never builds; `scriptEnv` fed it to every `bun` spawn, so on hosts with bun outside default folders the child never launched (#851).
- `learnings/LESSONS.md` — one line recording the cast-fixture-env mechanism (D6).
- `learnings/history/2026-11-23-cast-fixture-fabricates-env.md` — case, evidence, learning; links `Tamdoma/tamdoma-framework#851` as its report.

No product code changed; no spawn touched (D2); no test added (D3). No docs affected.

## Commands and results

| Run | Command | Result |
|-----|---------|--------|
| `check P-851-head: 1` | bwrap mask + `bun test backlink-capture-seeds.test.ts` on base (plan pass) | 0 pass / 1 fail — wrong cause (`js-yaml` missing: worktree lacked `node_modules`, setup gap) |
| `check install-deps: 0` | `bun install` in leaf worktree (plan pass) | 804 packages installed |
| `check P-851-head-2: 1` | same bwrap command on base (plan pass) | 0 pass / 1 fail — `TypeError: undefined is not an object (evaluating 'build.stderr.trim')` at `capture-audit.ts:205`, the #851 reproduction |
| `check plain-test: 0` | `bun test backlink-capture-seeds.test.ts` on host (plan pass) | 1 pass / 0 fail |
| `check P-851-fix: 0` | `bwrap --dev-bind / / --ro-bind /dev/null /usr/bin/bun env PATH=/tmp/seed-env-gv4B/bin:/usr/bin:/bin /tmp/seed-env-gv4B/bin/bun test ./.claude/hooks/tests/backlink-capture-seeds.test.ts` on `c49b7f2f4a` | **1 pass / 0 fail** |
| `akrogon verify` | on committed head `c49b7f2f4a` | `verify leaf c49b7f2f4aaf6e158715346afd339a222c6ab755: green` — `cheap` check (`bun install --frozen-lockfile`, `akrogon guard own-modules`, `bun run framework:verify:cheap`) all green |

## Done-criteria

1. **Test passes with bun only in a non-default folder on `PATH`, fails on the base.** Proven: `check P-851-fix: 0` (1 pass / 0 fail) on head `c49b7f2f4a`; `check P-851-head-2: 1` (0 pass / 1 fail, `TypeError build.stderr.trim`) on base `cd021adb3d`. Both under `bwrap --ro-bind /dev/null /usr/bin/bun`, bun copied only into `/tmp/seed-env-gv4B/bin`, `PATH=/tmp/seed-env-gv4B/bin:/usr/bin:/bin`. Scratch removed after the run.

## Wall time

- `akrogon verify`: minutes — suite output above, full log in its receipt; all `checks` commands ran green.

## Known limitations / unverified

- None. Single criterion fully proven on both sides.
- First bwrap run in the plan pass failed on `js-yaml` because the worktree had no `node_modules`; `bun install` resolved it and the rerun reproduced the defect. `node_modules` is untracked and gitignored.

## Refresh record

- Pre-implement refresh: fetched origin, branch already at `origin/main` tip `cd021adb3d`; rebase no-op. `AKROGON_BASE` confirmed `cd021adb3d21c6df66cba68f808a18ac873b86ec`.

## Grants / paid

None used; no paid sessions, no credentials required.
