# Implementation report: area-selector

Base: `bbef1c5ad6216aeb2e409558f25f4ae2ce6e7e06` (AKROGON_BASE)
Head: `264c134f4` on `area-selector`
Mode: delegated, one unit, one worker (commit `63bbddb399322a7d6e65855595354f0ff13e959f` cherry-picked as `1b34ec9b4`); worker worktree `area-selector-u1` removed.

## Changed files and reasons

- `.claude/workflow/scripts/run-test-changed.ts` — selector per plan D1–D8: changed paths via `git diff --name-only $AKROGON_BASE` + `git ls-files --others --exclude-standard`; leaf set via reused `reachableScriptNames` minus `framework:verify:fast` minus root and composition aliases; ownership auto-scan of `.claude/skills/<seg>/` (underscore segments ignored) plus `test-changed-ownership.json`; unowned leaf refuses non-zero naming it; runs `bun run --sequential --no-exit-on-error` propagating status. CLI `--repo`, `--ownership`; empty/unset `AKROGON_BASE` exits 1 naming it.
- `.claude/workflow/scripts/test-changed-ownership.json` — all 23 non-auto leaves on the live manifest (70 leaves total): 12 `always`, `integrations/` ×2, satellite workspace ×5, multi-folder ×4.
- `.claude/workflow/scripts/run-test-changed.test.ts` — AC1–AC5, temp git repos, real `git`/`bun` calls.
- `package.json` — `"test:changed": "bun .claude/workflow/scripts/run-test-changed.ts"`.

## Verification

| Criterion | Proof | Result |
|---|---|---|
| 1 skill change selects only its scripts | `dev-cf-workers-deploy change selects only that folder plus always scripts` | pass |
| 2 `_shared/`/`package.json`/`bun.lock` → all | `_shared, package.json, or bun.lock change selects every leaf script` | pass |
| 3 unowned script refuses, named | `unowned leaf script exits non-zero naming it before running` | pass |
| 4 unset AKROGON_BASE; uncommitted+untracked | `base env missing or empty…`, `uncommitted and untracked changes are selected` | pass |
| 5 two failing both named, non-zero | `failing selected scripts are both named and exit is non-zero` | pass |
| 6 baselines | `bun run contracts:verify` → `contracts: ok` (pre-existing warnings); `bun run hooks:parity` → 17 pass, 0 fail | pass |

- `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`: 7 pass, 0 fail, 41 expects (~0.4 s).
- `bun run hooks:typecheck`: exit 0 after `264c134f4` (spread of `Record` lost index signature; `Record<string,string>` annotation; test file re-run green).
- Live-manifest audit: `selectScripts` over real `package.json` + real ownership file → 70 leaves, 0 unowned; a `.claude/skills/dev-cf-workers-deploy/` change selects 13 (12 `always` + owned). Worker smoke-ran the same scope end-to-end, exit 0.
- Worker report: `implementation/return-1.md`.

## Commands run

`bun test ./.claude/workflow/scripts/run-test-changed.test.ts`, `bun run contracts:verify`, `bun run hooks:parity`, `bun run hooks:typecheck`, `bun -e` manifest-audit probe — all green. All sized seconds–minutes; none approached the slow-run threshold.

## Known limitations

- A root/shared/non-owned change selects all 70 leaves; a full run exceeds 10 minutes (by design 2c/D6; merge proof is unchanged `framework:verify`).
- New leaf scripts hit the AC3 refusal until `test-changed-ownership.json` gains an entry — intended single-rule behavior.

## Unverified criteria

None.

## 2026-10-03 check.fix repair (F2, merge gate red)

Finding: `bun run framework:verify` at merge failed `skills:typecheck`, `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:audit-satellite-network` — `markdown-it` missing because this worktree had no `node_modules`; fixture symlinks produced secondary `EEXIST`.

Repair: `bun install --frozen-lockfile` (599 packages, no tracked change, worktree stays clean — no commit needed; the defect was environment, not code).

Proof after repair (rebased head `55f4ec775`):

- `bun run skills:typecheck` → exit 0.
- `bun run test:render-satellite` → 128 pass / 0 fail / 1691 expects, 390.74 s (`$TMPDIR/area-selector-fix/render-satellite.log`).
- `bun run test:renderer-colour` → PASS + self-test PASS, exit 0.
- `bun run test:renderer-expectations` → 5/5 PASS, exit 0.
- `bun run test:audit-satellite-network` → all PASS, exit 0.
- Leaf test file unchanged since its green run at this head; `git status` clean, `bun.lock` untouched by the frozen install.

Done-criteria proof unchanged from above; no code in the leaf diff changed. B's full merge verify was re-run in this worktree after the install (in flight at handoff).
