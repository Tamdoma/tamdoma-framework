# Implementation report: framework-history-fixtures

Base: `880da6e2331fb8b2ff81912cec406ff50b41a10b` (origin/main at implement). Committed head: `7a7d2959b76ee3a59217d0e249925b7cb72be39b`.

Refresh record: the opening implement-pass refresh moved the branch from base `d5231e375c884c7b6979ba8f2273e7b5b32ac6fb` onto `880da6e2331fb8b2ff81912cec406ff50b41a10b` (rebase, no conflicts); the planning test commit `883ef33717` became `9ca47811dd`. The implement-end refresh found the base unmoved (up to date). No paid launches, no grants, no credentials — `akrogon status` shows no `Missing:` lines; registry installs in fixtures are free and anonymous (standing design).

## Branch commits

1. `9ca47811dd` test(factory-update): plan proofs for the framework-history move — the test-first commit from plan.synthesis (already on the branch, `Test-Change` trailers for both proof files).
2. `41750ca07f` feat(factory-update): glob framework-history fixtures and drop the folder from releases — worker U1's commit `034417080f` cherry-picked clean (D2, D3).
3. `7a7d2959b7` feat(factory-update): move framework-history fixtures into their own folder — worker U2's commit `779db2018` cherry-picked clean (D1, D4). Renames recorded at 97–99% similarity.

Commits 2 and 3 were rewritten (twice — the first rewrite missed the citation of the rename destination paths the phase guard also requires) (same trees, verified by empty diff) to carry the `Test-Change:` trailers the phase move requires for the moved fixture files, `run-fixtures.ts` and `history-read-harness.ts` — the rewrite preceded the phase move and no content changed. Proofs 2–4 below ran on the pre-rewrite head `2a10c187b2` whose tree is bit-identical to the final head's (same tree hash, which is what the verify receipt reuse confirms).

## Changed files and reasons

- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — runs `test/framework-history/*.fixtures.ts` (sorted) after the top-level glob when the folder exists, display names folder-relative, prints one plain `SKIP framework-history: folder absent` line after the entries when absent (never counted in `skips`, no exit-code effect). Stays import-free of repo modules.
- `.claude/skills/admin-factory-update/scripts/release-build.ts` — `RELEASE_DROPS` gained `.claude/skills/admin-factory-update/test/framework-history` (no trailing slash); `NOOP_LINE` untouched.
- the seven fixtures `git mv`'d into `.claude/skills/admin-factory-update/test/framework-history/` with imports rewritten one segment deeper (`./fixture-harness` → `../fixture-harness`, `./history-read-harness` → `../history-read-harness`, `../scripts/run-factory-update` → `../../scripts/run-factory-update`); zero comment edits needed (no self-referential old paths, matching the plan).
- `.claude/skills/admin-factory-update/test/history-read-harness.ts` — `requirePinned(WORKTREE_ROOT, [baseRev])` as the first statement of `baseModule`, import extended. Verified during review of the merged diff: guard sits before the first `git ls-tree`.

## Worker returns folded

- U1 (`034417080f`, worktree `framework-history-fixtures-u1`, removed): `u1-run-fixtures-proof` green 7 pass before and after the deliberate break; `u1-skills-typecheck` exit 0; deliberate break applied and reverted, never committed.
- U2 (`779db2018`, worktree `framework-history-fixtures-u2`, removed): `u2-history-read-count` exit 0 (`history-read-count-ok small=4 large=4 oldSmall=8 oldLarge=18`), `u2-history-read-parity` exit 0 (`history-read-parity-ok`), `u2-biome` exit 0. Both reports complete; no mismatches.

## Deliberate break (plan D8, criterion 1's runner behavior)

Break applied in the U1 worktree after implementing D3: `skips.push(HISTORY_FOLDER)` before printing the absence line, making the line counted. Red output, `check u1-deliberate-break: 1 .../check-u1-deliberate-break-1795574037481-104049.log`:

```
Expected to contain: "1 passed, 0 skipped, 0 failed"
Received: "a-ok-body\nPASS a-ok.fixtures.ts\nSKIP framework-history: folder absent\n1 passed, 1 skipped, 0 failed\n..."
(fail) run-fixtures one-process runner > an absent framework-history folder prints one SKIP line not counted in the summary
```

Exactly the predicted violation form: the new case fails its uncounted-summary expectation when the correction is broken. Break reverted (`skips.push` removed, never committed); post-revert rerun green, `check u1-run-fixtures-proof: 0 .../check-u1-run-fixtures-proof-1795574041939-105651.log`. Lane re-verification after cherry-pick: `check a-lane-pick1-run-fixtures-proof: 0 .../check-a-lane-pick1-run-fixtures-proof-1795574077924-110034.log` (7 pass).

## Done-criterion proofs (all on committed head `7a7d2959b7` unless noted; wall times in parentheses)

### Criterion 1 — green

- `check c1-release-tree: 0 .../check-c1-release-tree-1795574179414-127444.log` (~8s). Release built by the real `buildReleaseCommit` from the leaf head in a scratch `--shared` clone: no `framework-history` path in the tree, none of the seven fixture filenames anywhere, `run-fixtures.ts` / `install.fixtures.ts` / `fixture-harness-proof.test.ts` still shipped. Script: `implementation/c1-release-tree-proof.sh`.
- `check c1-consumer: 0 .../check-c1-consumer-1795574247426-128196.log` (52s wall). Consumer-shaped checkout of that release tree (one parentless commit, `.claude/installed-release` present, root `package.json` declaring `devDependencies.wrangler` `^4.125.0`, real `node_modules` directory with wrangler installed). Unfetched shape: `bun run test:factory-update` exit 0 (`58 passed, 0 skipped, 0 failed`), exactly one line `SKIP framework-history: folder absent`, `bun run test:factory-update-proofs` exit 0. Then fetched as `tamdomasource` through a local insteadOf redirect — `PRE_CHANGE_READER` verified resolving as `commit` in the fetched shape — same three results green. Script: `implementation/c1-consumer-proof.sh` (verbatim, temp repo setup inside the proof per standing design).

### Criterion 2 — green

- `check c2-framework-suite: 0 .../check-c2-framework-suite-1795574279654-128197.log` (84s wall, run on pre-rewrite same-tree head `2a10c187b2`). Worktree `bun run test:factory-update`: `65 passed, 0 skipped, 0 failed`, exit 0; exactly the seven expected `PASS framework-history/<name>.fixtures.ts` lines (project-wrangler, wrangler-removed, bun-pin-drop, transition-single, transition-five, history-read-count, history-read-parity), no `FAIL framework-history/`. Script: `implementation/c2-framework-proof.sh`.

### Criterion 3 — green

- `check c3-depth1-suite: 0 .../check-c3-depth1-suite-1795574235051-128198.log` (40s wall, run on pre-rewrite same-tree head `2a10c187b2`). `--depth 1` clone of the leaf head (1 commit, `PRE_CHANGE_READER` verified absent), `bun run test:factory-update`: exit 0, `58 passed, 7 skipped, 0 failed`. Seven `SKIP framework-history/<name>` lines, each naming its pinned commit — `history-read-count`/`history-read-parity` name `4884e34cb76…`, `project-wrangler`/`transition-single` name `5234db466…`, `wrangler-removed` names `9646c4ba8899…`, `bun-pin-drop` names `16d679d8410…`, `transition-five` names `fe45d4f079…`; no `FAIL framework-history/`. Script: `implementation/c3-depth1-proof.sh`.

### Supporting checks

- `check a-implement-proofs: 0 .../check-a-implement-proofs-1795574185981-127446.log` — `bun run test:factory-update-proofs` green in the worktree (both proof files, includes the planned new cases).
- `akrogon verify` on committed head `7a7d2959b76ee3a59217d0e249925b7cb72be39b`: green — first run on the pre-rewrite same-tree head printed `verify leaf 2a10c187b2: green`; after the trailer-only rewrite the rerun printed `reuse receipt b2136d86-d3ec-4784-acca-8b388f0d64fa tree=9d022a874fab5860b72541b6ed7d30def6d3bc59` since the tree is unchanged. The receipt covers the final head: — every configured `checks` command (`cheap` = `bun run framework:verify:cheap`) green on the fresh checkout, which includes `skills:typecheck`, `lint` and `skills:scan` over the nested folder. No red retries needed, nothing inconsistent, no known-red judgment invoked.

## Proof-command corrections

None — every planned command ran as written in `plan.md`.

## Model-choice readings

None — no criterion or design line is a model choice; all proofs are mechanical observations.

## Known limitations and unverified criteria

- None unverified: all three done-criteria green on the committed head.
- Open limitation preserved per plan: a consumer with a locally edited copy of a moved fixture keeps it through the retired-path walk (`unresolvedRetired`); this leaf does not change those rules.
- Consumer suites run fast here because the synthetic fixtures install small dependency trees; the moved heavy fixtures (`project-wrangler` real wrangler install, `bun-pin-drop` real ffmpeg download) run in the framework-side c2 run, which passed.
