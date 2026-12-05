# Re-handoff review — slot C (disagreements only)

## 1. `*-trim-rest` empty branches fail akrogon (Check 2)

`*-trim-rest/brief.md` (`## What`) expects zero file changes when upstream lists say `none`. Akrogon rejects empty branches: `akrogon/src/phase.ts` `transition` calls `requireNonEmpty` on `implement` -> `check.review` (`Empty leaf branch`), while `requireNoIssueFiles` bars `implementation/report.md`. Pre-emitting 11 `*-trim-rest` leaves deadlocks areas finishing under 60 minutes and blocks `verify-root-collapse`. Omit `*-trim-rest` at handoff: block `verify-root-collapse` on `*-trim-1..N` (it already waits on `hook-guard-test-audit`), and emit follow-up `*-trim-rest` leaves—updating `verify-root-collapse` `blocked-by`—only where reports leave non-`none` scope.

## 2. `verify-lane-split` breaks out-of-scope owners and Criterion 3 is refused (Check 1, 5)

`verify-lane-split/design.md` `## Leaf architecture` owns only `test:emdash-conversion`, `test:satellite-network` and `framework:verify:*` and forbids test edits, hitting five blockers:
- `.claude/hooks/tests/verify-aliases.test.ts` pins `test:emdash-conversion` to one unchained directory `bun test` (`test('every dev-build-emdash test file...')`, `test('test:emdash-conversion is one bun test run...')`) and bans new `framework:verify*` scripts (`test('the verify lane namespace...')`).
- `.claude/hooks/tests/rerun-named-failures.test.ts` (`test('a test title from the conversion directory...')`) requires `scripts['test:emdash-conversion']` as one `bunTestScript`.
- `package.json` wires `test:satellite-network` under `framework:core-lane-b`, not `framework:verify:*`.
- `.claude/hooks/scripts/rerun-named-failures.ts` `covers` matches prefixes, not globs; all 39 `satellite-network/test/*.test.*` and 38/58 emdash files sit flat in one folder, so folder splits need moves and globs break `framework:rerun`.
- `verify-lane-split/brief.md` `## Done-criteria` item 3 requires turning `framework:verify` red, but `akrogon/src/run-check.ts` `runCheck` refuses `merge_checks` (`bun run framework:verify`, `issues/config.yaml`).

Widen ownership to `framework:core-lane-b`, `rerun-named-failures.ts`, `rerun-named-failures.test.ts`, `verify-aliases.test.ts`; prove Criterion 3 via `framework:verify:core` or split lanes.

## 3. Packing, parallel collisions, and `deploy-cause-fixes` (Check 1, 5)

- `draft.py` `fold_tail` merges tails `< 2,600` lines without checking `MAXL`/`MAXF`: `satellite-content-trim-4` (11,941/268 cases), `satellite-plan-trim-3` (10,048/293), `hook-lane-trim-3` (8,248), `emdash-trim-4` (8,147/309, 3 `R`), plus `deploy-trim-3` (1 file, 15,421/423, `R11 C`).
- 25 files / 8k lines exceeds one 60-minute inline turn (prior audits in `issues/log.jsonl` ran 198–397 min with subagents). Pack ~10–15 files / ~4k lines, never fold onto oversized files, and split `deploy-core.test.ts` / `verify-network.test.ts` by named `describe` ranges.
- `gen.py` splits 20 folders and 86 `package.json` scripts across concurrent `*-trim-1..N` leaves, colliding on fixtures, custom runners and shared scripts. Keep folders/scripts intact or assign folder cleanup to one part.
- `deploy-cause-fixes/brief.md` `## Done-criteria` item 1 demands forced red-before/green-after for all three commits, contradicting `8483835d04` (`deploy-test-audit`), where 6 stress runs failed ("mechanism is read-provable"). Name a synthetic delay or narrow Criterion 1 for `8483835d04`.

## 4. Salvage and retirement hazards (Check 3)

- `satellite-content-test-audit/state.yaml` keeps stale `batch` (`applied: true`, `built_on: 3b481fb0de`, `top: 48957c5047`, no `candidate`). `akrogon/src/turn.ts` `mergeQueue` sorts stopped batch holders first and `akrogon/src/next.ts` `mergeTurn` exits on `isStopped`, blocking all merges until started; once started, `reconcileBatch` skips `inMerge` without `candidate`, running `land` on stale `3b481fb0de` before `non-fast-forward` against `49106eb475` forces `restack` and a second verify. Clear `batch` or start before unpausing.
- Retiring `deploy-test-audit`, `hook-cli-test-audit`, `hook-lane-test-audit` removes them from `repoInventory`: `akrogon/src/reconcile.ts` `reconcile` turns their 7 worktrees (`-u*` included) into permanent `unmanaged worktree` entries in `akrogon/src/leftovers.ts` `leftover` and orphans 3 `~/.akrogon/stopped.yaml` keys (`stop.ts` `startCommand` fails `findLeaf`). Tag `retired/deploy-test-audit`, remove the 7 worktrees and 2 commit-free branches, cherry-pick from the tag in `deploy-cause-fixes/design.md`, and prune those `stopped.yaml` keys.
- `akrogon/src/next.ts` `unpausePass` (`resumeRepos`) skips new unstarted leaves: run `akrogon next` on `test-trim` and list `test-trim` in `issues/open/lean-tests/EPIC.md`. Editing only `verify-root-collapse/state.yaml` `blocked-by` leaves `verify-root-collapse/brief.md` (`## What`, `## Done-criteria`) missing `verify-lane-split` and `test-trim/` >512 KB reports while still exempting closed N1 files.

## 5. Dropped locks, P1–P11, and template errors (Check 4, 5)

- `draft.py` copies `shared-workflow-test-audit/design.md` `## Leaf architecture` everywhere: drafts exclude three double runs as "owned by `hook-lane-test-audit`" (retired), drop `deploy`/`site-build` exclusions, and assign none of the 6 double runs to `hook-lane-trim-*` (`cut-rule.md` `## Taken` B2/B3). Zero briefs assign shared fixtures (`dataforseo/` 15.5 MB, `recorded-psi-200.json` 761 KB, `hook-cli`/`hook-lane`/`shared-workflow` folders), Formspark (`kept-set.md` `## Taken` 2a), 8 `run-*-proof.ts` runners (`cut-rule.md` `## Taken` D4), custom-runner verdicts (`wiring.md` `## Taken` 2a), or protections (`spine.test.ts`, `run-fixtures.ts`, `satellite-render` pins/`RENDERER_VERSION`, `session-trace-argv.test.ts`).
- Briefs require "Protection negatives (P1-P11) stay", citing untracked `issues/chart/framework-lean/forks/semi-signposts.md` (absent in sparse worktrees; table in `issues/chart/framework-lean/slots/signposts-semi-B.md`, three rulings in `semi-signposts.md` `## Taken`). Inline them in `design.md`.
- `gen.py` hardcodes blank R/C/U flags in `n1-released-trim-1`; `ahrefs-pull-runner.test.ts` shares `test:ahrefs-client` with `shared-workflow-trim-*`.
- `design.md` misapplies `standing-design.md` `### Standing design lines` cut-ledger clause (`phase.ts` `ledgerCuts` requires an untouched base ledger); cite `cut-rule.md` `## Taken` 1a. `draft.py` copies stale `shared-workflow-test-audit/readiness.yaml` (`a68771f027`) into `deploy-cause-fixes` and `verify-lane-split`.
