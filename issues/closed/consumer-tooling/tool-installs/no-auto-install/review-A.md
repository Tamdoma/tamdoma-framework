# Review A: no-auto-install

- Base: `42c14b81ff450f05d54aa2380710c246b172c46c`
- Reviewed head: `74ef1b49bf1250672f7c1dd5bf65b741ce49c15f` (one commit, `74ef1b49bf`)
- Diff: `.claude/docs/commands.md`, `.claude/settings.json`, `bunfig.toml` — 8 insertions, 3 deletions.

## Verdict: ready

## Findings

None.

## Evidence

- D1 `bunfig.toml`: appended `[install]` / `auto = "disable"` after `[test] preload` exactly as locked decision 1 and plan D1 require; file holds nothing else. Read live.
- D2 `.claude/settings.json`: `Write` and `Edit` PreToolUse entries each gain `"onFailure": "block"` after `"timeout": 5`, matching the Skill/Agent/browser entry shape; the `Bash` entry and every other hook entry unchanged (diff shows the two-hunk minimal edit). File parses as JSON.
- D3 `.claude/docs/commands.md`: the `/admin-factory-update` paragraph now states the install runs only at the end of an applied update (not on "Already at", `--check`, or a local-edit stop) and that a checkout with no root `node_modules` needs `bun install --frozen-lockfile` at the root.
- Doc claim checked against the live updater (`admin-factory-update/scripts/run-factory-update.ts`): `args.check` returns before `needsInstall`/`runInstall` (~L1004→1037 vs L1114), the "Already at" no-op exits at ~L1042 before the install call, and the local-edit `failBoth(..., 2)` at ~L1077 precedes `runInstall` at ~L1114. `runInstall` itself spawns `bun install --frozen-lockfile` (L735). The doc claim is accurate.
- `bunfig.toml` ships framework-owned (not in `SHARED_ROOT_PATHS`, root-files.ts L14); `buildStagedLock` copies the on-disk bunfig into staging — design's staging note confirmed at run-factory-update.ts L1067 / root-files.ts L732-741.
- Criteria evidence in `implementation/report.md`: C1 kept log `check-crit1-sharp-refuse-*.log` exits 1 naming `'sharp'`; C2 `check-crit2-hook-refuse-*.log` exits 1 naming `js-yaml` from `validate-partner-identity.ts`; C3 `check-crit3-preload-*.log` 9 pass/0 fail on `block-ledger.test.ts`. Proof commands match plan D4/D5's boundary (scratch copy of committed head, cwd = scratch root, no node_modules).
- `akrogon verify` receipt on head `74ef1b49bf`: green (`cheap` lane).
- No test file in the diff, so no `Test-Change:` trailer required; no AREA.md in the diff; no lessons claim. Recorded limits (subfolder bunfig scope, host ≥ 2.1.295 for onFailure, consumer local-edit stop, open-worktree setup step) carried into the report as the design requires.

## Documentation surface

Changed doc page (`.claude/docs/commands.md`, `/admin-factory-update` entry): the added claims verified against the live updater order above; no wrong claim and no dead pointer. Other pages naming `node_modules`/install behavior: none describing this leaf's changed behavior found beyond this entry; `dev-cf-workers-deploy/SKILL.md`'s `node_modules/.bin/wrangler` pin is unrelated to install policy.

## Test adequacy

Done-criteria 1 and 2 are locked as recorded invocations (the design's standing-design reading); kept evidence exists and matches. Criterion 3 uses the existing preload-dependent file the plan names; a pass proves the `[test] preload` still loads beside `[install]`. No done-criterion lacks a failure-catching observation; nothing mocks the unit under test.
