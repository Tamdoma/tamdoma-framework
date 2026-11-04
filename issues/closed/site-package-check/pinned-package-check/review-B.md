# Review B: pinned-package-check

Date: 2026-11-04
Base: `f1e713afee933317098c3cc25ae49815dcc7286c`
Reviewed head: `7ff8a83641c9df8b2c3255e2b6d437e7493e9752`
Verdict: **fix**

## Fixes

### F1 — An unrelated upgrade file hides the malformed build record's source

Location: `.claude/skills/_shared/scripts/check-site-design.ts:265`, resolution catch.

Source and trace: design-prep writes a network upgrade file containing only selected sites (`design-prep.ts:679–715`). For an unlisted site, `resolveRendererVersion` reads its build record. If that JSON parses but fails the build-record schema, `BuildRecordHalt` names a field rather than its path. The new catch selects the upgrade file merely because it exists, even though it did not supply the site's version.

Reproduced through the real save CLI on the committed homepage-chain site-1 package: a valid upgrade file lists only site-2, and site-1's record contains `{"_schema_version":"wrong"}`. The check exits 1 with:

```text
BUILD_RECORD_INVALID: BUILD_RECORD_INVALID: _schema_version: expected 1.0.0, got "wrong" (renderer unresolved via <network>/00-network/renderer-upgrade.json)
```

The actual `<network>/site-1/07-build/build-record.json` path is absent. This points the repair consumer at the wrong file and violates brief criterion 4 and plan D7: malformed records must name the failing source path. Use the source actually attempted, retaining upgrade-file attribution for failures parsing the upgrade itself. Add this case as the reproduction test.

Evidence: `check review-B-unlisted-record-source: 1 implementation/check-review-B-unlisted-record-source-1793798462398-2121021.log`, read back with `akrogon log`. The assertion checks the required record path, and fails on the reviewed head. The CLI itself returns the expected refusal status. The staged site and network are removed by `TemporaryDirectory` on failure too. This is caused by the leaf's new resolution catch, so no unrelated-red retry or known-red comparison applies.

### F2 — The claimed same-network proof uses two separate networks

Location: `.claude/skills/_shared/scripts/check-site-design.test.ts:738–763` and `stageSite` at lines 64–73.

Criterion 3 explicitly requires a listed and an unlisted site **of the same network**. Each `stageSite` call creates a new temporary parent. The test writes `00-network/renderer-upgrade.json` only beside site-1. Site-2 therefore never sees that file. Its green result cannot catch the save CLI applying a present upgrade file to every site, and does not prove the outcome the plan/report claim. The resolver's separate tests prove its API membership behavior, not the save CLI's filesystem wiring.

Repair the existing criterion case by staging both sites beneath one artifact root, keeping the file listing only site-1, then run the planned criterion command after the test change. The same `bun test` runner and fixture copies already support this case. This is a missing case for a named done-criterion outcome, not a request for broader coverage or new machinery.

Evidence: `check review-B-source-lines: 0 implementation/check-review-B-source-lines-1793798508896-2124232.log`, read back with `akrogon log`, shows both independent `mkdtempSync` calls via `stageSite`, the single write beside site-1, and the two CLI invocations.

## Verification and scope

- Read the brief, locked design, plan including implementation notes, report, skill references, reference index, affected AREA, save-check unit/repair docs and renderer quick reference. Reviewed the whole seven-file diff and the existing resolver, build-record parser, persona adapter and prepare path. No frozen bundle or existing test assertion was changed. Network mode is unchanged. Live validation remains in place, and the frozen spawn parser is shared with the existing build runner.
- C1: existing recorded fail-before/pass-after demonstrates the 1.12.0 refusal and 1.15.0 pass. C2: recorded passing test hashes the real site root, including build/preview sentinels. C3: resolution implementation follows the build helper, but its same-network proof needs F2. C4: recorded malformed JSON, floor and runtime cases pass, but the malformed-record source scenario fails as F1. C5: existing validator and consumer tests remain green.
- Read back `check criterion-tests: 0 implementation/check-criterion-tests-1793798287675-2098734.log`: 51 pass, 0 fail across the four suites named by the plan. Read back `check consumer-sweep: 0 implementation/check-consumer-sweep-1793798320457-2103362.log`: 48 pass, 0 fail across the three planned consumer suites. The consumer rerun follows the final doc correction. The changed test file predates both green runs. No planned test or runner configuration was skipped, filtered or disabled by this diff. No proof-command correction was recorded or needed.
- Read the baseline criterion red log `implementation/check-criterion-tests-1793797979972-2070649.log`: six failures and 33 passes, including C1's expected status mismatch. The byte-identity case was already green on base, as the plan acknowledges.
- Verified the completed `akrogon verify` receipt for this exact head: run `fd7a8a6e-251e-4016-8c8c-1daff8164046`, setup 0, cheap 0, completed 2026-11-04T13:19:03.268Z. Read back `implementation/check-cheap-1793798343266-2104897.log`. No full-suite rerun was needed for review.
- Setup before the local CLI reproduction: `check review-B-setup: 0 implementation/check-review-B-setup-1793798438390-2120198.log`, frozen-lockfile install under the configured lock. Read back with `akrogon log`.
- `check review-B-proof-audit: 0 implementation/check-review-B-proof-audit-1793798488728-2123066.log` records commits, changed-test numstat, exact-head verify receipt and proof timings. Read back with `akrogon log`.
- The first `review-B-unlisted-record-source` log (`1793798450773-2120678`) is empty: run-check did not forward the heredoc input to Python. It exercised no CLI and is not evidence. The subsequent `python -c` run above is the actual reproduction.
- No covered, paid or external operation was launched. Leaf proof logs/timings show local tests, setup and checks, with no unexplained paid activity. No operator actions, reusable Nits or lesson removals.

## Documentation and AREA paths

`check review-B-area-paths: 0 implementation/check-review-B-area-paths-1793798424829-2119097.log` lists the paths named by the changed `.claude/skills/AREA.md` and existence from the repository root, resolving area-relative paths against `.claude/skills`. Read back with `akrogon log`. Explicit repository paths exist. Context-relative script/data examples, artifact placeholders and command tokens do not all exist at the area root; these were already present, and the changed line creates no new dead pointer. The expanded save-check behavior is documented in the unit, repair, quickref and AREA surfaces. No separate documentation defect found.

## Test-Change trailers

Commit `223dafc45308a9716ecf51c61038569ed71a6a5f`:

```text
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts new 'pinned renderer prepare' describe only, no existing case changed
```

Judgment: valid. Under `src/test-files.ts` this is the only changed test file. The diff adds criterion cases and imports, preserving all existing expectations. The commit body cites brief criteria 1–4 as its source. The report/commit's description of six cases is imprecise: there are seven added tests, six red on base and one already green. This does not change the recorded results.

## Requested transition

Request `check.repair` with verdict `fix`. F1 is a product repair with a reproduction test. F2 is an existing-tool/missing-case proof correction under the skill's repair split.

## 2026-11-04 — check.repair

Started from reviewed head `7ff8a83641c9df8b2c3255e2b6d437e7493e9752`. Read both initial reviews. A has no Fixes. B's F1 is repaired; F2 is handed to A under the missing-case exception. No locked decisions or live actions changed.

### F1 repaired

- Reproduction commit: `e60b0ba53d0b16282ddbdafd7763803d75e7b7ea`. Added one CLI test to the existing pinned-renderer describe, using the committed homepage-chain site-1 package, an upgrade listing only site-2, and a schema-invalid site-1 record. Existing tests and expectations are unchanged. Its `Test-Change` trailer cites F1, design-prep's subset upgrade source and brief criterion 4.
- Fix commit: `e14711fb9fb080e225a9aeb7861b18d83629eb84`. The resolution catch uses `BuildRecordHalt` provenance to name the record path. The existing parser already guarantees that record read/parse/schema failures have this type, so no extra parsing, fallback or mutable source tracking was added. Upgrade parse and floor errors retain upgrade attribution. Searched the save checker for all resolution/catch/source paths; the successful-resolution path already uses membership correctly, and the prepare catch already uses the resolved source. No other occurrence needed changing.
- Before: `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1793798625691-2146027.log`. The real test ran and failed because its expected record path was absent from the violation. After: `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1793798637051-2150253.log`, one pass. Both logs were read back with `akrogon log`. The narrow command was `bun test ./.claude/skills/_shared/scripts/check-site-design.test.ts --test-name-pattern 'an unlisted site with an invalid build record'`.
- Red-first evidence is on the reviewed product code before the repair. The test was committed separately before the product change. No repeat-round defect or earlier repair exists.

### Current verification

All runs below finished after the final product/test changes, on committed head `e14711fb9fb080e225a9aeb7861b18d83629eb84`.

- `check repair-B-criterion-tests: 0 implementation/check-repair-B-criterion-tests-1793798674319-2152071.log`: 52 pass / 0 fail across the plan's four save-check suites, including C1 pin conflict, C2 byte identity, existing C4 mapping/floor/runtime cases and C5 regression cases. This includes the existing planned tests B did not write. F2's same-network proof remains outstanding despite the current C3 case being green.
- `check repair-B-consumer-sweep: 0 implementation/check-repair-B-consumer-sweep-1793798661833-2152070.log`: 48 pass / 0 fail across the plan's three consumer suites.
- The commands use the plan's exact seven test-file selections with `./` prefixed to each `.claude/...` argument so Bun treats it as a path. Both suite logs were read back with `akrogon log`. There is no name filter in either suite run. See the command-record correction handed to A below.
- `check repair-B-setup: 0 implementation/check-repair-B-setup-1793798595953-2128806.log`: configured frozen-lockfile setup under the installation lock before dependency-using proofs.
- `check repair-B-final-diff: 0 implementation/check-repair-B-final-diff-1793798693295-2159009.log`: clean worktree, clean diff whitespace, exactly two changed files relative to the reviewed head. No temporary scripts or fixtures remain. Tests use the existing cleanup in `finally`.
- No full `akrogon verify` or merge checks were run: this pass moves to `check.fix`, which the skill specifies runs none. The changed CLI inputs required both criterion and consumer proof reruns, completed above. No covered, paid or external operation, operator action or reusable Nit was introduced.

### Handed to A

- **F2:** Brief criterion 3's listed/unlisted sites must share one artifact root and one `00-network/renderer-upgrade.json`. The existing `bun test` runner and fixture-copy helpers support this missing case. The skill explicitly assigns an existing-tool/missing-case proof to A, so B did not alter the criterion test's staging or expectations. A should stage both sites together, retain the subset listing, show that violating membership turns the corrected case red, and rerun the criterion suite after its final test change.
- **Proof-command record:** The two C5 commands in `plan.md` spell the seven file arguments `.claude/...`; Bun 1.4.4 treats these as filters and finds no tests. `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1793798618847-2137876.log` records that runner error on the first narrow attempt, before the real reproduction. It ran no test and is not fail-before evidence. Bun's output requires `./.claude/...`. Under the skill's proof-command-correction exception, A must record the old/new criterion and consumer commands in `implementation/report.md`, the reason, and the equivalence guard. The change is only to prefix each existing path with `./`; selections and cases remain identical. The full current suite logs above prove discovery and all existing cases, and the actual red-first F1 run proves the corrected runner catches the product failure. This runner issue needs a command record, not new proof machinery or an unrelated-red/base comparison.

Requested next phase: `check.fix` for these A-owned proof items. The B-owned product repair is committed and its tests pass.

## 2026-11-04 — check.review after check.fix

Prior reviewed base: `f1e713afee933317098c3cc25ae49815dcc7286c`.
Prior reviewed head: `7ff8a83641c9df8b2c3255e2b6d437e7493e9752`.
B repair handoff: `e14711fb9fb080e225a9aeb7861b18d83629eb84`.
Current reviewed head: `c87e8e806ec5700d3195f5c7b35f3d9b687a9a7a`.
Verdict: **ready**.

Scope: reviewed only the repair commits after the prior reviewed head, including B's F1 commits and A's F2 test repair. No branch refresh or rebase was reported or present, so no range-diff was needed. No additional product or documentation changes occurred during A's repair. The save-check final-gate documentation remains accurate. No AREA file changed in the repair diff.

### Findings resolved

- **F1 closed.** The resolution catch uses the existing `BuildRecordHalt` type to select the record source. The separately committed CLI reproduction remains present and passes in the current full criterion run. The earlier red-first evidence and product fix are unchanged from B's repair entry.
- **F2 closed.** Both sites now stage below one artifact root and share the upgrade file. The case observes default resolution, a 1.12.0 record refusal, the listed site's upgrade overriding its record, and the unlisted site's own record retaining its version/source. The unlisted record deliberately selects an unavailable bundle, making its outcome distinguishable from the listed version's passing package. The changed expectations cite brief criterion 3 and F2, and replace the invalid separate-network proof rather than removing a real regression case.
- **Proof-command record closed.** A recorded the old/new commands, Bun's path-discovery reason and equivalence evidence in `implementation/report.md`, and updated the plan's runnable commands to prefix the same seven file paths with `./`. No selection, case or runner setting was dropped. Accepted under the plan.synthesis equivalence guard. The actual current full runs below supersede the older suite runs referenced by the report's guard paragraph.

### Evidence

All cited logs were read back with `akrogon log`.

- `check recheck-B-repair-diff: 0 implementation/check-recheck-B-repair-diff-1793798981347-2195263.log`: repair diff, commits and trailers, with a clean worktree. Product changes remain limited to F1's import/source expression; A changes only the existing criterion test.
- `check f2-break-red: 1 implementation/check-f2-break-red-1793798844927-2165071.log`: deliberate membership-label break fails the same-network case because the unlisted site's violation names the upgrade file instead of its record. This proves the case catches incorrect source membership. Its unavailable-record outcome also distinguishes a resolver incorrectly applying the upgrade version to every site: that would pass instead of refusing. `check f2-test-green: 0 implementation/check-f2-test-green-1793798852304-2165776.log` confirms the restored code passes.
- `check criterion-tests: 0 implementation/check-criterion-tests-1793798923519-2172531.log`: 52 pass, 0 fail across all four planned save-check suites, including the final F2 case and F1 reproduction. This run completed after the final test commit, so the repair is not relying on the pre-F2 run.
- `check consumer-sweep: 0 implementation/check-consumer-sweep-1793798931538-2178240.log`: 48 pass, 0 fail across all three planned consumer suites.
- Exact-head `akrogon verify` receipt: run `dbc6a973-1e9b-4cfb-9008-e3040a63b5e5`, head `c87e8e806ec5700d3195f5c7b35f3d9b687a9a7a`, setup 0, cheap 0, completed 2026-11-04T13:29:11.385Z. Read `implementation/check-cheap-1793798951382-2179883.log`. No current red or blocked checks.
- `check recheck-B-current-proof-audit: 0 implementation/check-recheck-B-current-proof-audit-1793799003073-2207852.log`: confirms the current head, final test commit time, later suite timings, exact-head verify receipt, clean whitespace and clean worktree. Existing evidence was sufficient, so review reran no tests or full checks.

### Repair Test-Change trailers

`e60b0ba53d0b16282ddbdafd7763803d75e7b7ea`:

```text
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts Review B F1 and brief criterion 4 require the malformed record source when another site is upgrade-listed. Adds one red-first CLI reproduction without changing existing expectations.
```

`c87e8e806ec5700d3195f5c7b35f3d9b687a9a7a`:

```text
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts criterion 3 (brief: 'a site listed in the upgrade file resolves the file's version while an unlisted site of the same network does not'); B's F2 missing-case handoff, existing resolution-order case restaged on a shared artifact root
```

Both valid against `src/test-files.ts` and their cited sources. The initial test commit's trailer was assessed in the first review. No other repair file matches the test-path rule.

No new blocking defect, reusable Nit, operator action, lesson removal, covered operation or unexplained paid activity found. No repair work remains. Request `merge` with verdict `ready`.
