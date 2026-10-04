# Review B: area-selector

Date: 2026-10-03
Phase: check.review (initial, blind)
Base: `bbef1c5ad6216aeb2e409558f25f4ae2ce6e7e06`
Reviewed head: `264c134f41660718458032d2b551ff96b1120626`
Verdict: **fix**

## F1: Mixed shared and owned changes skip the full area set

Location: `.claude/workflow/scripts/run-test-changed.ts:103-117`.

Actual source: a worker changes `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` together with its imported `.claude/skills/_shared/libraries/atomic-write/index.ts` (the real import is at test line 38). The same defect occurs when a skill change accompanies a dependency/configuration change in `package.json` or `bun.lock`. These are normal repository edits collected by the shipped `git diff`/untracked boundary, not malformed inputs.

Trace: `changedPaths()` returns both paths, but `selectScripts()` remembers only folder matches. Once any owned folder matches, `matched.size !== 0` selects the narrow branch and discards the fact that another changed path is shared.

Consequence today: against the live package manifest and ownership file, each mixed case selects **13 of 70** area scripts instead of all 70. For example, `test:integrations`, `test:canonical-data-sources`, and other unrelated areas are omitted. Shared changes therefore lose the promised early full-area verification. Full merge verification does not fulfill the in-leaf selection contract.

Criterion/gap: brief What ("A changed path outside every owned folder runs every area script"), done-criterion 2, and binding design area-selection Q2 2a. Plan D6 mistakenly implements "no changed path matches" instead of "any changed path is outside ownership" and cannot override the brief or binding decision.

Verification: temporary git repository containing copies of the live package manifest, the real worker test, and the real shared library. Commit the copies as the base, append a newline to the worker test, then independently append a newline to the shared library, `package.json`, or an untracked `bun.lock`. Invoke the shipped `changedPaths()` and `selectScripts()` with the live ownership map. Output:

```text
owned-only: 13 selected, 0 unowned
worker test + _shared/libraries/atomic-write/index.ts: 13/70, 0 unowned
worker test + package.json: 13/70, 0 unowned
worker test + untracked bun.lock: 13/70, 0 unowned
```

The temporary repository was removed in `finally`. No tracked code was edited.

Repair: select all leaves if any changed path has no owned-folder match. Preserve current skill-only selection and add a boundary regression covering mixed owned/shared edits. Existing criterion-2 tests change only one shared path at a time, so all seven tests currently pass despite this defect.

## Verification evidence

- Read brief, design, plan, implementation report and worker return. Debate is disabled, so no positions-B/rebuttal-B artifacts are expected. No peer review was read.
- Reviewed all four changed files, the live manifest, reused traversal/path helpers, workflow AREA entry, README/reference index, and the unchanged skill-shape contract page describing the scanner's `framework:verify` wiring. No existing documented behavior changed. No AREA.md is in the diff.
- `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`: exit 0, 7 pass, 0 fail, 41 assertions. Rerun justified by the mixed-change concern.
- Live ownership audit in the reproduction: 70 leaves, no unowned scripts. Skill-only selection is 12 always scripts plus `test:cf-workers-deploy`.
- Criterion 6 and configured parity/contracts/composite test checks reuse the report's successful `contracts:verify` (`contracts: ok`) and `hooks:parity` (17 pass, 0 fail) results at the reviewed head. No relevant subsequent change or concern requires another baseline run.
- Configured `bun run hooks:selftest`: exit 0, 2064 pass, 0 fail, 13169 assertions across 132 files (97.02 s). Run because the implementation report contains no evidence for this check.
- No merge checks were run. No operator actions are open.

## Test-Change trailers

Commit `264c134f41660718458032d2b551ff96b1120626`:

```text
Test-Change: .claude/workflow/scripts/run-test-changed.test.ts hooks:typecheck TS7053 — annotate scripts as Record<string,string>; no expectation changed
```

The path matches `src/test-files.ts`'s `.test.` basename rule. The cited source is the real hooks typecheck build. The commit only annotates the fixture script record and changes no assertion or fixture value, so the trailer is justified. The other commit adds a new test file and requires no existing-test trailer.

## 2026-10-03 check.repair

Reviewed both initial reviews at head `264c134f41660718458032d2b551ff96b1120626`. A records no Fixes. B's F1 is repaired, with no operator actions or items handed to A. Plan and design are untouched.

- Regression commit: `62efe1d54c0beea6f8476586777ddf7b0840d7da`. Added a real CLI/temp-git regression pairing an owned skill edit with each of `_shared`, `package.json`, and untracked `bun.lock`. Existing assertions are unchanged. Its Test-Change trailer cites F1 and brief criterion 2.
- Fix commit: `7c0c4be9562b0efcfb178b17b870edf1da976a8c`. One expression now selects all leaves when any changed path is outside the owned folders, preserving the previous no-match behavior.

Fail-before command: `bun test ./.claude/workflow/scripts/run-test-changed.test.ts -t 'mixed owned and shared'`, exit 1:

```text
error: .claude/skills/_shared/libraries/lib.ts with an owned change should select test:suite-pages
Expected to contain: "test:suite-pages"
Received: "test:changed: running 2 of 3 leaf scripts\ntest:scan-all | Done in 6ms\ntest:suite-workers | Done in 6ms\n"
0 pass, 1 fail, 7 filtered out
```

Pass-after command: `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`, exit 0:

```text
8 pass
0 fail
56 expect() calls
Ran 8 tests across 1 file. [481.00ms]
```

This proves criteria 1–5 plus F1: skill-only selection, standalone and mixed shared selection, global unowned refusal, missing/empty base, dirty/untracked paths, and both failing scripts being named. A live-manifest audit separately confirms 70/70 selected and no unowned scripts for each of the three mixed cases using the actual worker test path.

Required checks (logs under `/tmp/akrogon-1000/area-selector-097bbd5273a3/area-selector-repair-checks-t1o6hbcq/`):

- `bun run hooks:parity`: exit 0, 17 pass, 0 fail (`parity.log`).
- `bun run contracts:verify`: exit 0, `contracts: ok` with existing warnings (`contracts.log`). Together these prove criterion 6.
- Configured `test`, `bun run hooks:parity && bun run contracts:verify`: exit 0 (`test.log`).
- Configured `test_changed`, `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0 with the configured base (`test_changed.log`).
- Configured `bun run hooks:selftest`: exit 0, 2064 pass, 0 fail, 13169 assertions across 132 files (95.45 s, `selftest.log`).
- `bun run hooks:typecheck`: exit 0, confirming the added fixture test compiles in its existing hooks scope.

No merge checks were run. The repair diff contains only the regression addition and selection expression.

## 2026-10-03 merge

Prior reviewed/repaired head: `7c0c4be9562b0efcfb178b17b870edf1da976a8c`.
Fetched and rebased without conflicts onto `origin/main` at `bd0189e1badeeace153d2836f6d8c5687e0c25eb`.
Rebased head: `55f4ec77573d431551fcf1a639aa044a12fbb89c`.
Refreshed `AKROGON_BASE` from `akrogon config` after rebase: `bd0189e1badeeace153d2836f6d8c5687e0c25eb`, supplied to every check child.

`git range-diff bbef1c5ad6216aeb2e409558f25f4ae2ce6e7e06..7c0c4be9562b0efcfb178b17b870edf1da976a8c bd0189e1badeeace153d2836f6d8c5687e0c25eb..55f4ec77573d431551fcf1a639aa044a12fbb89c`:

```text
1: 1b34ec9b4 = 1: e0b9b4640 selector implementation
2: 264c134f4 = 2: 5476ec2c8 fixture type annotation
3: 62efe1d54 = 3: 4dd420bc4 mixed-change regression
4: 7c0c4be95 = 4: 55f4ec775 mixed-change fix
```

Merge logs: `/tmp/akrogon-1000/area-selector-097bbd5273a3/area-selector-merge-checks-ftwsjfq4/`.

- Selector proof: exit 0, 8 pass, 0 fail, 56 assertions (`selector.log`).
- Configured parity, contracts, test, and test_changed: all exit 0 (`parity.log`, `contracts.log`, `test.log`, `test_changed.log`). Parity is 17/0 and contracts reports `contracts: ok` with existing warnings.
- Configured selftest: exit 0, 2064 pass, 0 fail, 13169 assertions across 132 files (101.60 s, `selftest.log`).
- Full merge verify: **exit 2**, completed through the root-state guard. Fast group exits 2, core group exits 1. Full logs are preserved under this leaf's `merge/logs/`, including `verify.log` and all six successful check logs.

## F2: Full merge gate fails with missing worktree dependencies

Gate: `bun run framework:verify` at rebase target `bd0189e1badeeace153d2836f6d8c5687e0c25eb`, rebased head `55f4ec77573d431551fcf1a639aa044a12fbb89c`.

Failed steps: `skills:typecheck` (exit 2), `test:render-satellite` (exit 1, 1 pass / 18 fail / 8 errors), `test:renderer-colour`, `test:renderer-expectations`, and `test:audit-satellite-network` (each exit 1).

Representative failing output:

```text
skills:typecheck | render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations.
skills:typecheck | render-page.ts(78,39): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
test:render-satellite | error: Cannot find package 'markdown-it' from '.../dev-render-satellite/scripts/render-page.ts'
test:render-satellite | EEXIST: file already exists, symlink '.../area-selector/node_modules' -> '.../contact-page-e2e-NmkLyD/node_modules'
test:renderer-expectations | [FAIL] Cannot find package 'markdown-it' imported from .../dev-render-satellite/scripts/render-page.ts
framework:verify:core | Exited with code 1
```

Source and consequence: the real configured full merge gate compiles and imports the satellite renderer. `markdown-it` and its types are declared in the live `package.json` and `bun.lock`, but this worktree has no `node_modules` directory (confirmed by `ls -ld`, which reports all three paths missing). Renderer fixture symlinks to that absent directory also produce secondary `EEXIST` errors. The full gate cannot pass, so pushing is blocked. No selector-code regression is established by these failures.

Repair direction: install the declared locked dependencies in this worktree with `bun install --frozen-lockfile`, then rerun the failed boundaries and required checks. Investigate any remaining failures from their complete logs before changing code. No operator-only action is required.

Merge disposition: no push attempted and no `merged --check` or lifecycle completion invoked. Follow the merge skill's red-check route to `check.fix`; preserve the rebased head above for B's later repair-diff review. Completion-owner leaf briefs were gathered from `verify-gate/` before any potential folder move.

## 2026-10-03 check.review after check.fix

Review base and reviewed head: `55f4ec77573d431551fcf1a639aa044a12fbb89c` (the rebased head recorded at merge). Verdict: **ready**.

Repair diff: empty. `git diff --exit-code 55f4ec77573d431551fcf1a639aa044a12fbb89c HEAD` exits 0, `git status --short` is empty, and no new commits exist. A's implementation report records `bun install --frozen-lockfile` installing 599 packages with no tracked change. No code or test expectation was changed by this repair.

F1 remains resolved by the unchanged reviewed selection expression and regression. F2 is resolved as an environment defect: the worktree now contains `node_modules/markdown-it` and `node_modules/@types/markdown-it`, and Bun resolves both to the local worktree. The renderer's recorded boundary run (`$TMPDIR/area-selector-fix/render-satellite.log`) terminates with `EXIT=0`, 128 pass, 0 fail, and 1691 assertions across 13 files (390.74 s). A additionally records exit 0 for skills typecheck, renderer colour, renderer expectations (5/5), and satellite audit. These results cover every previously failed step.

No new blocking finding, Nit, or operator action. No documented behavior changed. No AREA.md or existing test file changed during check.fix. No new Test-Change trailers exist; the rebased prior trailers on commits `5476ec2c8` (type annotation only) and `4dd420bc4` (new regression only) remain justified by their previously reviewed sources.

Reused prior successful leaf checks and A's targeted repair evidence because no tracked code changed. No full merge-gate success is claimed here: the report says a full run was in flight, but this re-check has no terminal result for it. The merge seat must establish full-gate success before pushing.

## 2026-10-03 merge resume

Prior reviewed head: `55f4ec77573d431551fcf1a639aa044a12fbb89c`.
Fetched and rebased without conflicts onto `origin/main` at `6a37f3d3449e464f4ebb58769af69465a93b3e12`.
Rebased head: `6613facf55f356e85a8fa2c7990850247023ad81`.
Refreshed `AKROGON_BASE` from post-rebase config to the rebase target, supplied to every check child. `bun install --frozen-lockfile` checked 610 installs across 702 packages with no changes; tracked worktree is clean.

Range-diff from the previous base/head to the new target/head matches all four commits unchanged: `e0b9b4640` → `44d04630b`, `5476ec2c8` → `439f1c44c`, `4dd420bc4` → `cf414a3c6`, `55f4ec775` → `6613facf5`.

Live manifest audit: 70 owned leaves, no unowned scripts, skill-only selects 13, and mixed skill/package change selects 70.

Check logs and terminal results are saved under `merge/resume-6613facf5/` (one log per command plus `results.json`), copied from `$TMPDIR/area-selector-merge-resume-a8k3yuqy/` after each completed command. Selector proof passes 8/0; parity, contracts, test, and test_changed all exit 0. Selftest and full merge gate are pending. No push attempted yet.

### First resumed merge result and competing push

Every check on `6613facf55f356e85a8fa2c7990850247023ad81` exited 0. Selftest: 2064 pass, 0 fail (111.30 s). Full `framework:verify`: exit 0 (1005.73 s), fast group done in 113.95 s and core group done in 891.75 s. The full terminal result and logs are in `merge/resume-6613facf5/`. Lighthouse warnings occurred inside the successful satellite audit.

`akrogon phase area-selector merged --slot B --check` returned `ok`. `git push origin HEAD:main` was rejected as non-fast-forward because main advanced. No push landed.

Fetched and rebased without conflicts onto `origin/main` at `14cd7b66785a20b544edcb165ea3a39759c2f8e1`. New head: `f3ba4083c65ef60135947d26b42d5ee488956b3b`. Post-rebase config confirms that target as the refreshed base. Range-diff matches all four leaf commits unchanged (`44d04630b` → `2fc70ec7b`, `439f1c44c` → `c46553f3b`, `cf414a3c6` → `21acf5332`, `6613facf5` → `f3ba4083c`). Frozen install reports no changes. Live ownership audit still covers all 70 leaves with no unowned scripts.

Integration changed on main, so every check and the full gate are rerunning. Evidence is saved under `merge/rebase2-f3ba4083c/` from `$TMPDIR/area-selector-merge-rebase2-squsbmrw/`.

### Second resumed merge result and competing push

Every check on `f3ba4083c65ef60135947d26b42d5ee488956b3b` exited 0. Selftest: 2066 pass, 0 fail (99.31 s). Full gate: exit 0 (1007.87 s), core done in 901.56 s. Saved terminal results and logs: `merge/rebase2-f3ba4083c/`.

Trailer preflight again returned `ok`. The second push was rejected non-fast-forward after the hooks cleanup leaf merged. Fetched and rebased without conflicts onto `481402d9d8f78c77d4d9325d404949e2984e8290`, producing `97d8bb51956963ebcd76332445c3f7bb1cb6d265`. Post-rebase config refresh sets the new target as `AKROGON_BASE`. Range-diff matches all four leaf commits unchanged (`2fc70ec7b` → `e1007d157`, `c46553f3b` → `0d3ab956e`, `21acf5332` → `88745a6d4`, `f3ba4083c` → `97d8bb519`). Frozen install reports no changes.

Every check, full gate, trailer preflight and fast-forward push are now running in sequence. Evidence: `merge/rebase3-97d8bb519/`, copied from `$TMPDIR/area-selector-merge-rebase3-7r7a_b4d/`. No push has landed yet.

### Third resumed result and satellite integration

Every check on `97d8bb51956963ebcd76332445c3f7bb1cb6d265` exited 0. Selftest: 2052 pass, 0 fail (106.67 s). Full gate: exit 0 (987.74 s), core done in 877.47 s. Trailer preflight returned `ok`. Push was rejected non-fast-forward after satellite cleanup merged. Logs and exit results: `merge/rebase3-97d8bb519/`.

Fetched and rebased without conflicts onto `f4a41391407873c6aceb12dd8ac25b1a71c9cc93`, producing `257c4a8bf80ef19c9bd07a29de3b7c277feeb073`. Post-rebase config refreshed the base to that target. Range-diff matches the four leaf commits unchanged. Frozen install reports no changes.

The new main expands the area manifest from 70 to 79 leaves. Its `test:satellite-network` command is `bun test ./.claude/workspaces/seo/satellite-network/test/`, which cannot auto-resolve a skill owner. Live audit before integration repair reports `unowned: ["test:satellite-network"]`. This would make the shipped selector refuse every invocation, despite a valid new area suite. Added the command's existing workspace folder to the sole ownership map in commit `54c337f34f78e96362d3bf659ec90efeb06af179` (one JSON entry, no test expectation changed).

Live audit after repair: package change selects 79/79 with no unowned scripts; a satellite vocabulary change selects 20 including `test:satellite-network`; a worker skill change still selects 13 and excludes the satellite workspace suite. This is the same hand-owned workspace rule already applied to its sibling scripts, with before/after evidence from the real manifest.

Every check, full gate, trailer preflight and push are rerunning on repaired head `54c337f34f78e96362d3bf659ec90efeb06af179`. Evidence: `merge/rebase4-54c337f34/`, copied from the task TMPDIR after each completed command.

### Fourth resumed result and worker integration

Every check on `54c337f34f78e96362d3bf659ec90efeb06af179` exited 0. Selftest: 2052 pass, 0 fail (98.32 s). Full gate including all 79 area suites: exit 0 (1071.09 s), core done in 962.32 s. Trailer preflight returned `ok`. Push was rejected non-fast-forward after the EmDash join-prep refusal fix merged. Saved evidence: `merge/rebase4-54c337f34/`.

Fetched and rebased without conflicts onto `a591cccb6ad01482ac9d0336bb8e24077576d568`, producing `6984cc6a5b8fd4be3a8236be5cb7e732e094af1a`. Refreshed config base to that target. Dependencies remain unchanged after frozen install. The leaf's five commits match unchanged in range-diff, including the added satellite ownership entry.

All checks, full gate, preflight and push are rerunning. Evidence: `merge/rebase5-6984cc6a5/`, copied from the task TMPDIR after each completed command.

### Final verified push

Final head: `6984cc6a5b8fd4be3a8236be5cb7e732e094af1a` on target/base `a591cccb6ad01482ac9d0336bb8e24077576d568`. All configured checks and the full merge gate exited 0. Selector tests: 8 pass / 0 fail. Parity: 17/0. Contracts: `contracts: ok`. Both configured composite checks: exit 0. Selftest: 2052 pass / 0 fail, 99.10 s. Full `framework:verify` including all 79 area suites: exit 0, 1150.49 s (core 1044.29 s). Complete logs and exit results are saved in `merge/rebase5-6984cc6a5/`.

`akrogon phase area-selector merged --slot B --check`: `ok`, exit 0. `git push origin HEAD:main`: exit 0, confirmed fast-forward `a591cccb6..6984cc6a5 HEAD -> main`. No force push was used. No tracked outstanding changes or operator actions remain. Completion-owner briefs were gathered before invoking lifecycle completion.
