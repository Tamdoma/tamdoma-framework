# Review B — check.review — 2026-10-03

Base: `23fe386316be7f45e4d79e3eb171c936653a109c`
Reviewed head: `c3d60f0479a0068e49537f3da5927679a79dce27`
Verdict: **fix**

Initial blind review. Debate is disabled, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. Code was not edited or committed.

## Fixes

### F1 — Missing criterion-2 seeded-break proof for the override merge

Source/criterion: brief done-criterion 2 requires a surviving test to fail on a seeded break for every removed/replaced check. The leaf removes `unresolved override target fails with the stable error code` from `.claude/hooks/tests/override-validator.test.ts`. Report row U7-09 says only “covered by surviving row U7-08 evidence”, while U7-08 says “n/a (keep)”. The unit notes list mutations of browser-policy.ts, interception-capability-registry.ts and secret-field-registry.ts, with no override-validator mutation or recorded failing result.

Consequence today: this merge is claimed verified without demonstrating that its surviving unresolved-target test catches the broken guarantee. The survivor itself is appropriate and still calls the real `checkOverrideRefIntegrity({ pack_id: 'missing-pack' }, [makePack()])`, checking invalidity and the diagnostic code. No additional test is requested.

Required resolution: seed a break of unresolved-pack rejection in the real validator, run the surviving test and record its failing result, restore the source, run it green, and add the evidence to U7-09/report. This is a material verification gap under criterion 2, not a claim that the validator is currently broken.

### F2 — Missing criterion-2 seeded-break proof for the recipe merge

Source/criterion: brief done-criterion 2. The leaf removes `duplicate recipe pack id fails with the stable error code` from `.claude/hooks/tests/recipe-validator.test.ts`. U7-12 points to U7-10 evidence, but U7-10 says “n/a (keep)”. No recorded seeded collision failure appears in the unit/report.

Consequence today: the report's claim that every merge ran a failing seeded break is false for this merge. The survivor `collision helper fails when recipe id matches a registered pack id` calls real `checkRecipePackIdCollision` and checks invalidity plus `recipe-pack-id-collision`, so no extra test is requested.

Required resolution: seed a break of the real collision rejection, show the surviving test red, restore the source, show it green, and record that evidence in U7-12/report. This blocks criterion 2 only.

## Nits

N1 — The plan's criterion-3 proof command `bun test .claude/hooks/tests/hooks-verify-chain.test.ts` exits 1 on installed Bun 1.4.2 because its filter searches no hidden-path test. Bun explicitly recommends the path form `bun test ./.claude/hooks/tests/hooks-verify-chain.test.ts`. The corrected command passes all three tests. Deferred because the criterion names the behavior, which is proven, and this is not a configured checks command. Promote to Fix if this literal command is wired into a required check or becomes the only working proof route.

## Verification and criteria

- Criterion 1: reused implementation evidence because the reviewed head adds only citations after the recorded implementation head. Read `/tmp/final-hooks-verify2.log`: hooks:typecheck and fixture typecheck finish successfully, hooks:selftest reports 2045 pass/0 fail across 132 files, parity reports 17 pass/0 fail, both library scans pass, and image-prop-wiring passes. Read the final solo logs for skills:scan (92 compliant/0 failures), sections:scan (0 violations), test:satellite-network-paths (ok), and both library scanners (PASS). No member was removed from hooks:verify:core. Report records exit 0 through the guard.
- Criterion 2: inspected all old-to-new mappings and seeded-break columns. Named duplicate survivors match the removed assertions. Test-local tautologies and unreferenced fixtures protect no runtime guarantee, so their deletions need no invented seeded behavior under the binding design. F1 and F2 remain unproved.
- Criterion 3: reran the new CLI-boundary proof using the corrected path command: 3 pass, 0 fail, 15 assertions. It runs two failing scripts through Bun, checks both names and nonzero status, checks the actual package command/membership, and runs the real satellite-path runner over two seeded failing scenarios. The runner collects each exception and sets exitCode=1 after reporting every failure, with project cleanup in finally.
- Criterion 4/check concern: reran `bun run hooks:parity && bun run contracts:verify` because final contracts log evidence was not named. Exit 0. Parity: 17 pass/0 fail. Contracts: `contracts: ok`, with nonblocking warnings for existing backlink-portfolio output rows. The configured parity/contracts/test/test_changed commands use these same checks. The full selftest evidence was reused, with no new rerun trigger.
- `git diff --check 23fe386...HEAD`: exit 0. Worktree clean before and after review.

## Docs and live surfaces

Read `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, and `docs/reference-index.md`. No documented behavior changed: command membership, guard ownership, test layout, and checksum convention remain accurate. The changed behavior is aggregate failure reporting, which these pages do not promise to stop early. No AREA.md changed, so the per-changed-AREA path-list requirement does not apply. Live searches under `.claude`, `docs`, and package.json found no consumer of the removed assertion inventory or deleted fixture names. Source modules behind the removed validator duplicates and hook locking were inspected. No advisory lane or operator-only action is needed.

## Test-Change trailers

The range `23fe386316be7f45e4d79e3eb171c936653a109c..HEAD` contains the following trailers, all in citation commit `c3d60f0479a0068e49537f3da5927679a79dce27`. Applied the installed akrogon `src/test-files.ts` rule: every changed existing path under tests/ matches, including fixtures and the loose runner. The new chain test needs no old-test citation.

Judgment: citations match the reviewed diff and report rows. D5 supports representation relaxations, D7/D8 support runner wiring, named survivors justify duplicate removals, and local fixture-only behavior/unreferenced consumer searches justify deletion. Override/recipe citations establish the reason for removal but not criterion-2 seeded proof, covered by F1/F2. The priority assertion now calls the real API. Cleanup edits remove test-created scratch. No changed existing test path lacks a listed citation.

- `Test-Change: .claude/hooks/tests/batch-scripts.test.ts verdict U6-14 — exact sync stdout relaxed to count tokens (D5)`
- `Test-Change: .claude/hooks/tests/browser-policy.test.ts verdict U7 — duplicate asserts merged`
- `Test-Change: .claude/hooks/tests/check-satellite-live-replay.test.ts verdict U11-22 — exact count to floor (D5)`
- `Test-Change: .claude/hooks/tests/declared-output-window.test.ts verdict U8-19 — exact message to tokens (D5)`
- `Test-Change: .claude/hooks/tests/default-browser-policy.test.ts verdict U7 — snapshot to signature (D5)`
- `Test-Change: .claude/hooks/tests/engine.test.ts verdict U1-E2 — exact throw to file+cause pair (D5)`
- `Test-Change: .claude/hooks/tests/fixtures/inject-context/write-batch-repair.json verdict U6-26 — unreferenced fixture deleted`
- `Test-Change: .claude/hooks/tests/fixtures/inject-context/write-batch-sample-log.md verdict U6-26 — unreferenced fixture deleted`
- `Test-Change: .claude/hooks/tests/fixtures/inject-context/write-batch-single-type.json verdict U6-26 — unreferenced fixture deleted`
- `Test-Change: .claude/hooks/tests/fixtures/operator-invariants/README.md verdict U7-25 — stale fixture deleted, INV_* covered inline`
- `Test-Change: .claude/hooks/tests/fixtures/operator-invariants/cases.json verdict U7-25 — stale fixture deleted`
- `Test-Change: .claude/hooks/tests/fork-scratch.test.ts verdict U9-18 — shell-write tautology deleted`
- `Test-Change: .claude/hooks/tests/frontmatter-fence-closure.test.ts verdict U8-07 — exact warning to diagnostic tokens (D5)`
- `Test-Change: .claude/hooks/tests/hook-state.test.ts verdict U6-03/06 — lock tautologies repaired, unreachable foreign-PID test deleted`
- `Test-Change: .claude/hooks/tests/override-validator.test.ts verdict U7 — duplicate unresolved-target test merged`
- `Test-Change: .claude/hooks/tests/pack-registry.test.ts verdict U10-30 — duplicate omitted-status test merged to getPack assert`
- `Test-Change: .claude/hooks/tests/parallel-execution-rule.test.ts verdict U2 — 5 exact-format asserts dropped, structured asserts kept (D5)`
- `Test-Change: .claude/hooks/tests/path-security.test.ts verdict U1 — exact messages to rejection+reason (D5)`
- `Test-Change: .claude/hooks/tests/phase-actor.test.ts verdict U4-10 — source-string asserts to mechanism (D5)`
- `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts verdict U4 — temp-dir cleanup added`
- `Test-Change: .claude/hooks/tests/phase-decomposition-rules.test.ts verdict U4-13 — subset-duplicate test deleted`
- `Test-Change: .claude/hooks/tests/phase-precondition.test.ts verdict U4-01 — first-run coverage added (keep repair)`
- `Test-Change: .claude/hooks/tests/pretool-skill.test.ts verdict U2-05/06 — artifact-only test deleted, cleanup added`
- `Test-Change: .claude/hooks/tests/producer-consumer-bindings.test.ts verdict U11-50 — byte-identical dup merged`
- `Test-Change: .claude/hooks/tests/recipe-validator.test.ts verdict U7-11 — self-comparison tautology deleted`
- `Test-Change: .claude/hooks/tests/republish.test.ts verdict U10-46 — CLI arrow-format relaxed (D5)`
- `Test-Change: .claude/hooks/tests/run-manifest-validator.test.ts verdict U7 — reserved-op message to prefix (D5)`
- `Test-Change: .claude/hooks/tests/run-with-root-state-guard.test.ts verdict U9-23 — exact chain to membership via hasMember (D5/D7-proof)`
- `Test-Change: .claude/hooks/tests/scan-assertion-inventory.ts verdict U12-13 — dead instrument deleted`
- `Test-Change: .claude/hooks/tests/scan-skill-shape.test.ts verdict U9-03/06 — missing-catalog fixture repaired, T16 dup deleted`
- `Test-Change: .claude/hooks/tests/secret-field-registry.test.ts verdict U7-14 — empty-registry pins deleted, deny lookups kept`
- `Test-Change: .claude/hooks/tests/site-state.test.ts verdict U6 — exact HALT messages to code+ids (D5)`
- `Test-Change: .claude/hooks/tests/slot-render.test.ts verdict U4 — temp-dir cleanup added`
- `Test-Change: .claude/hooks/tests/test-satellite-network-paths.ts plan D8 — collects and reports all scenario failures`
- `Test-Change: .claude/hooks/tests/user-phase-gate.test.ts verdict U2 — source-grep to getRulePriority`
- `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts verdict U3-33 — AJV-literal test + 2 dups removed`
- `Test-Change: .claude/hooks/tests/verification-gates.test.ts verdict U1-VG3 — tautologies deleted, indexOf checks rewired`
- `Test-Change: .claude/hooks/tests/walk-receipt.test.ts verdict U4 — temp-dir cleanup added`

## Operator actions

None.

## check.repair — 2026-10-03

Read both initial reviews at reviewed head `c3d60f0479a0068e49537f3da5927679a79dce27`. A has no Fixes. B's F1 and F2 are evidence gaps, repaired using their existing surviving tests. No behavior change, new test or code commit was needed. Each validator was restored byte-identical in a finally block before its passing run. The leaf report and U7 verdict rows now record the previously missing proof separately.

- F1 repaired: temporarily changed `checkOverrideRefIntegrity`'s `if (targetPack)` to `if (true)`, making missing packs pass. `bun test ./.claude/hooks/tests/override-validator.test.ts -t 'override referencing unregistered pack id fails integrity check'` exited 1 with 0 pass/1 fail, `expected unresolved target to fail`, expected true/received false. Restored source: same command exited 0 with 1 pass/0 fail. Logs: `implementation/repair-F1-red.log`, `implementation/repair-F1-green.log`.
- F2 repaired: temporarily changed `checkRecipePackIdCollision`'s `if (!collision)` to `if (true)`, making colliding recipe IDs pass. `bun test ./.claude/hooks/tests/recipe-validator.test.ts -t 'collision helper fails when recipe id matches a registered pack id'` exited 1 with 0 pass/1 fail, `expected collision to fail`, expected true/received false. Restored source: same command exited 0 with 1 pass/0 fail. Logs: `implementation/repair-F2-red.log`, `implementation/repair-F2-green.log`.

Commits for F1/F2: none. These repairs add pass evidence under the authoritative leaf, outside the code worktree. No runtime/test behavior was changed and no existing test file was edited, so no Test-Change trailer applies. No Handed to A items or operator actions remain. Initial Nits are deferred unchanged, including the plan's path-form command Nit.

### Final repair verification

All configured checks and every plan criterion proof completed successfully. Exact commands, exit codes and durable log paths are in `implementation/repair-check-results.json`.

- Criterion 1: owned solo scanners, satellite script and selftest exit 0. `hooks:verify` exits 0 through its root-state guard, covering all hooks:verify:core members. Selftest: 2045 pass, 0 fail, 132 files both standalone and under verify.
- Criterion 2: F1/F2 now have red/green proof in the report and U7 rows. The remaining unchanged mappings retain their implementation seeded-break evidence. No surviving check or expectation changed during repair.
- Criterion 3: the corrected path command runs the chain test successfully, 3 pass/0 fail, proving both changed runners report two failures and exit nonzero.
- Criterion 4: contracts and parity exit 0 individually and in both configured combined commands. Contracts retains its existing nonblocking malformed-output warnings.
- Configured checks: parity, contracts, test, test_changed (with AKROGON_BASE set to the recorded base), and selftest all exit 0. No merge_checks ran.
- `git diff --exit-code`: exit 0. `git status --short`: empty. Reviewed head remains c3d60f0479a0068e49537f3da5927679a79dce27, with no repair code diff or temporary helper files.

Repair outcome: F1 and F2 resolved. No handed-off work or operator actions. Ready for merge with the initial Nits unchanged.

## Merge — 2026-10-03

Prior reviewed head: `c3d60f0479a0068e49537f3da5927679a79dce27`.
Fetched/rebase target: `origin/main` at `bd0189e1badeeace153d2836f6d8c5687e0c25eb`.
Rebased head: `d808bdff650a6b39342f46cafb0e2dc43eef995d`.
Post-rebase `akrogon config` refreshed AKROGON_BASE to the target above. Rebase completed without conflicts. No outstanding scoped code changes were present. Range diff shows unchanged patches, except contextual movement around the framework-fast tests added on main.

B's reusable N1 lesson was written to the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-10-03-bun-hidden-test-path.md`, left for the operator to commit. No existing lesson was read as merge input.

```text
 1:  9731f3f6a =  1:  a538600db test-cleanup-hooks U1: enforcement-core verdict pass (3 repairs, 2 tautology deletes, rest keep)
 2:  d3b3be105 =  2:  5051e7fa8 u2: interception-surface verdict pass
 3:  48f026f8a =  3:  90338b20b test-cleanup-hooks U3: handoff verdict pass — 3 merge/delete rows, verdicts/u3.md
 4:  7b74eb28b =  4:  c7562fc4c test-cleanup-hooks U4: phase-flow verdict pass — 1 merge/replace, 1 delete, verdicts/u4.md
 5:  95836cf7e =  5:  14ecb8cc0 test-cleanup-hooks U6: batch/lanes/state verdict pass - 2 lock tautology repairs, 1 delete, D5 relaxations, unreferenced fixtures removed
 6:  2f57750ed =  6:  cafeadda8 test-cleanup-hooks U7: browser+validators verdict pass - 2 merges, 2 deletes, 2 D5 relaxations, stale operator-invariants fixtures removed
 7:  5d1a7d7c3 =  7:  f6881f79c test-cleanup-hooks U8: spec/workflow-validators verdict pass - 2 D5 relaxations, rest keep, verdicts/u8.md
 8:  a142fc086 !  8:  7d6702bc3 test-cleanup-hooks U9: harness/meta verdict pass - T06 missing-catalog repair, T16 dup merge, ac6 tautology delete, D5/D7 membership relaxation, verdicts/u9.md
    @@ .claude/hooks/tests/run-with-root-state-guard.test.ts: test('core scripts never
     +  expect(hasMember(script('hooks:verify:core'), 'hooks:typecheck:state-fixtures'), 'hooks core strict helper check').toBe(true);
      });
      
    - test('framework core parallelizes read-only checks with --no-exit-on-error exactly once', () => {
    -@@ .claude/hooks/tests/run-with-root-state-guard.test.ts: test('framework core parallelizes read-only checks with --no-exit-on-error exact
    + test('framework fast runs the sequential baseline checks', () => {
    +@@ .claude/hooks/tests/run-with-root-state-guard.test.ts: test('framework fast runs the sequential baseline checks', () => {
      });
      
      test('hooks core keeps standalone hooks typecheck', () => {
 9:  a1d0918ba =  9:  9b955d455 test-cleanup-hooks U10: blueprint/pack/contracts verdict pass - duplicate omitted-status merge (survivor: getPack candidate assert), D5 CLI line relaxation, verdicts/u10.md
10:  14d10786e = 10:  9c9fbe7a9 test-cleanup-hooks U11: satellite/extension/misc verdict pass - prose-only dup merge, fixture-count D5 floor, verdicts/u11.md
11:  5fc59ed20 = 11:  e18e1f9c0 test-cleanup-hooks U12: sequential hooks:verify:core, satellite-paths failure collection, hooks-verify-chain proof, dead instrument delete, checksums regen
12:  c3d60f047 = 12:  d808bdff6 test-cleanup-hooks: test-change citations
```

### Merge verification: red, not pushed

All five configured checks exited 0 on the rebased head. Standalone hooks:selftest: 2050 pass, 0 fail, 133 files. Full `bun run framework:verify` completed with exit 2. Exact commands/statuses: `implementation/merge-check-results.json`; complete failing output: `implementation/merge-merge-verify.log`.

Rebase target remains `bd0189e1badeeace153d2836f6d8c5687e0c25eb`; rebased head remains `d808bdff650a6b39342f46cafb0e2dc43eef995d`. No push or merged preflight was attempted.

F3 — Required merge verification cannot load markdown-it. `skills:typecheck` exits 2 with TS2307 at dev-render-satellite/scripts/render-page.ts:8 and consequent implicit-any diagnostics. `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, and `test:audit-satellite-network` exit 1 because the same import is unavailable. Both markdown-it and @types/markdown-it are already declared in the rebased package.json and bun.lock. Restore the project dependency installation from its lockfile before diagnosing any remaining renderer failures. This is observed dependency state, not evidence for changing expectations or adding a new dependency.

F4 — Required deployment regression fails: `join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped`, deploy-core.test.ts:6264. Expected `{ code: "UNCHANGED_OUTPUT_FAILED" }`; received an asset-fetch Error for the fixture server's `/offers/offer-b/promo.png`, `fetch: EPIPE: broken pipe, read`. Test duration 75456.35ms; deployment suite has 1 fail and exits 1. Diagnose the fixture/browser fetch failure and rerun the real scenario. Do not weaken the expected named failure without a contradictory real source. The earlier progress claim that deployment verification completed successfully was premature. Its final suite result is red.

These findings block the configured merge check irrespective of whether the failure originated in this leaf. No base-comparison run was performed in merge. No code or expectation was changed. Worktree remains clean. Merge skill's red-check rule routes this to check.fix.

Selected failing output follows. The log linked above retains all diagnostics and terminal outcomes.

```text
framework:verify:fast | hooks:typecheck:state-fixtures     | Done in 588ms
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(8,79): error TS2307: Cannot find module 'markdown-it' or its corresponding type declarations.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(78,39): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(78,47): error TS7006: Parameter 'idx' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(80,37): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(80,45): error TS7006: Parameter 'idx' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(80,50): error TS7006: Parameter '_options' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(80,60): error TS7006: Parameter 'env' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(97,32): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(97,40): error TS7006: Parameter 'idx' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(98,32): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(98,40): error TS7006: Parameter 'idx' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,30): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,38): error TS7006: Parameter 'idx' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,43): error TS7006: Parameter 'options' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,52): error TS7006: Parameter 'env' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(100,57): error TS7006: Parameter 'self' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,35): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,43): error TS7006: Parameter 'idx' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,48): error TS7006: Parameter 'options' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,57): error TS7006: Parameter 'env' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(105,62): error TS7006: Parameter 'self' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,34): error TS7006: Parameter 'tokens' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,42): error TS7006: Parameter 'idx' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,47): error TS7006: Parameter 'options' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,56): error TS7006: Parameter 'env' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | .claude/skills/dev-render-satellite/scripts/render-page.ts(110,61): error TS7006: Parameter 'self' implicitly has an 'any' type.
framework:verify:fast | skills:typecheck                   | Exited with code 2
framework:verify:fast | fingerprint:typecheck              | Done in 618ms
framework:verify:core | test:cf-workers-deploy                         | (pass) join prep records an unbuilt liveness route as notBuilt [5345.16ms]
framework:verify:core | test:cf-workers-deploy                         | 6259 |   await gitInProject(fixture.projectRoot, ["add", "-A"]);
framework:verify:core | test:cf-workers-deploy                         | 6260 |   await gitInProject(fixture.projectRoot, ["commit", "-qm", "candidate drops about"]);
framework:verify:core | test:cf-workers-deploy                         | 6261 |   await writeJoinFixture(fixture, { live_commit_sha: liveSha, liveness_routes: ["/emdash-hub"] });
framework:verify:core | test:cf-workers-deploy                         | 6262 |   installJoinFetch();
framework:verify:core | test:cf-workers-deploy                         | 6263 | 
framework:verify:core | test:cf-workers-deploy                         | 6264 |   await expect(runPrep(fixture.prepHandoffPath)).rejects.toMatchObject({ code: "UNCHANGED_OUTPUT_FAILED" });
framework:verify:core | test:cf-workers-deploy                         |                                                                 ^
framework:verify:core | test:cf-workers-deploy                         | error: expect(received).toMatchObject(expected)
framework:verify:core | test:cf-workers-deploy                         | 
framework:verify:core | test:cf-workers-deploy                         | - {
framework:verify:core | test:cf-workers-deploy                         | -   "code": "UNCHANGED_OUTPUT_FAILED",
framework:verify:core | test:cf-workers-deploy                         | - }
framework:verify:core | test:cf-workers-deploy                         | + [Error: asset fetch failed for http://127.0.0.1:33435/offers/offer-b/promo.png: fetch: EPIPE: broken pipe, read
framework:verify:core | test:cf-workers-deploy                         | + Call log:
framework:verify:core | test:cf-workers-deploy                         | + [2m  - → GET http://127.0.0.1:33435/offers/offer-b/promo.png[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - user-agent: Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/153.0.8010.12 Safari/537.36[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - accept: image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - accept-encoding: gzip,deflate,br[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - referer: http://127.0.0.1:33435/offer-b[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - sec-ch-ua: "HeadlessChrome";v="153", "Not_A Brand";v="8", "Chromium";v="153"[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - sec-ch-ua-mobile: ?0[22m
framework:verify:core | test:cf-workers-deploy                         | + [2m    - sec-ch-ua-platform: "Linux"[22m
framework:verify:core | test:cf-workers-deploy                         | + ]
framework:verify:core | test:cf-workers-deploy                         | 
framework:verify:core | test:cf-workers-deploy                         | - Expected  - 3
framework:verify:core | test:cf-workers-deploy                         | + Received  + 11
framework:verify:core | test:cf-workers-deploy                         | 
framework:verify:core | test:cf-workers-deploy                         |       at <anonymous> (/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-hooks/.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:6264:58)
framework:verify:core | test:cf-workers-deploy                         | (fail) join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped [75456.35ms]
framework:verify:core | test:cf-workers-deploy                         | (pass) join prep halts FORM_INTAKE_MISSING naming the missing artifact [29.81ms]
framework:verify:core | test:render-satellite                          | Exited with code 1
framework:verify:core | test:renderer-colour                           | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-hooks/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:renderer-colour                           | 
framework:verify:core | test:renderer-colour                           | Bun v1.4.2 (Linux x64)
framework:verify:core | test:renderer-colour                           | Exited with code 1
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.0.0 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.0.1 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.1.0 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.1.1 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.2.0 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.3.0 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.4.0 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.5.0 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.6.0 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.6.1 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [PASS] expectations 1.6.2 reproduce on Bun 1.4.2
framework:verify:core | test:renderer-expectations                     | [FAIL] Cannot find package 'markdown-it' imported from /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-hooks/.claude/skills/dev-render-satellite/scripts/render-page.ts
framework:verify:core | test:renderer-expectations                     | Exited with code 1
framework:verify:core | test:cast-satellite-status-report              | PASS HEALTHY_10_SITE
framework:verify:core | test:cast-satellite-status-report              | Done in 19.21s
framework:verify:core | test:audit-satellite-network                   | error: Cannot find package 'markdown-it' from '/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-hooks/.claude/skills/dev-render-satellite/scripts/render-page.ts'
framework:verify:core | test:audit-satellite-network                   | 
framework:verify:core | test:audit-satellite-network                   | Bun v1.4.2 (Linux x64)
framework:verify:core | test:audit-satellite-network                   | Exited with code 1
framework:verify:core | test:satellite-update-discard                  | bun test v1.4.2 (744846f84)
framework:verify:core | test:satellite-update-discard                  | 
```

## Re-check after check.fix — 2026-10-03

Prior reviewed rebased head and current head: `d808bdff650a6b39342f46cafb0e2dc43eef995d`. Base remains `bd0189e1badeeace153d2836f6d8c5687e0c25eb`. Repair diff is empty (`git diff --exit-code d808bdff650a6b39342f46cafb0e2dc43eef995d..HEAD` exits 0). Worktree clean. Scope: A's installation/evidence repair for merge findings F3 and F4, with no rereview of unchanged implementation.

F3 resolved: A reports `bun install` installed 599 packages, restoring the already-declared project dependencies. A live `bun -e 'console.log(import.meta.resolve("markdown-it"))'` resolves the package inside this worktree's node_modules. Inspected the complete guarded `framework:verify` log: skills:typecheck, test:render-satellite (0 fail), renderer-colour, renderer-expectations and audit-satellite-network all finish successfully. No dependency declarations or expectations were changed.

F4 resolved by passing real-scenario evidence: the full rerun passes `join prep still halts UNCHANGED_OUTPUT_FAILED when a live-built route is dropped` (60821.97ms). The complete deployment suite reports 0 fail and finishes successfully in 235.66s. This establishes a successful rerun, not a claim that dependency installation caused the prior EPIPE or permanently eliminates transient fixture-server failures. No test expectation was weakened.

A records `bun run framework:verify` exit 0. Inspected its terminal output: `framework:verify:core | Done in 895.68s`, with no `Exited with code N` failure lines. Also inspected post-install parity (17 pass, 0 fail) and contracts (`contracts: ok`). Retained copies under the authoritative leaf: `implementation/recheck-framework-verify.log`, `implementation/recheck-parity.log`, `implementation/recheck-contracts.log`. Reused completed evidence because there is no code repair diff or remaining specific concern requiring another run.

F1/F2 remain resolved by their prior seeded-break evidence. No defect was introduced by this repair. Existing Nits remain deferred, including B's N1 command path Nit. No operator actions or handed-off work remain. No documented behavior changed and no test-file change/trailer was introduced.

Verdict: **nits**. Request merge.

## Resumed merge — 2026-10-03

Prior reviewed/verified head: `d808bdff650a6b39342f46cafb0e2dc43eef995d`. Fetched origin/main advanced to `14cd7b66785a20b544edcb165ea3a39759c2f8e1`. Rebase onto that commit completed without conflicts. New head: `481402d9d8f78c77d4d9325d404949e2984e8290`. Refreshed AKROGON_BASE using post-rebase akrogon config: the new target above. `bun install --frozen-lockfile` exits 0 (610 installs checked, no changes). Code worktree remains clean. Existing N1 lesson already recorded, so no duplicate lesson was added.

All leaf patches are unchanged by the second rebase:

```text
 1:  a538600db =  1:  ee1b0b995 test-cleanup-hooks U1: enforcement-core verdict pass (3 repairs, 2 tautology deletes, rest keep)
 2:  5051e7fa8 =  2:  833b59b3e u2: interception-surface verdict pass
 3:  90338b20b =  3:  5c6edc0ac test-cleanup-hooks U3: handoff verdict pass — 3 merge/delete rows, verdicts/u3.md
 4:  c7562fc4c =  4:  dc0013572 test-cleanup-hooks U4: phase-flow verdict pass — 1 merge/replace, 1 delete, verdicts/u4.md
 5:  14ecb8cc0 =  5:  12125d31d test-cleanup-hooks U6: batch/lanes/state verdict pass - 2 lock tautology repairs, 1 delete, D5 relaxations, unreferenced fixtures removed
 6:  cafeadda8 =  6:  123cfd79d test-cleanup-hooks U7: browser+validators verdict pass - 2 merges, 2 deletes, 2 D5 relaxations, stale operator-invariants fixtures removed
 7:  f6881f79c =  7:  c0cc2b126 test-cleanup-hooks U8: spec/workflow-validators verdict pass - 2 D5 relaxations, rest keep, verdicts/u8.md
 8:  7d6702bc3 =  8:  475860c4b test-cleanup-hooks U9: harness/meta verdict pass - T06 missing-catalog repair, T16 dup merge, ac6 tautology delete, D5/D7 membership relaxation, verdicts/u9.md
 9:  9b955d455 =  9:  cdd4add7a test-cleanup-hooks U10: blueprint/pack/contracts verdict pass - duplicate omitted-status merge (survivor: getPack candidate assert), D5 CLI line relaxation, verdicts/u10.md
10:  9c9fbe7a9 = 10:  8784c1d56 test-cleanup-hooks U11: satellite/extension/misc verdict pass - prose-only dup merge, fixture-count D5 floor, verdicts/u11.md
11:  e18e1f9c0 = 11:  10381f183 test-cleanup-hooks U12: sequential hooks:verify:core, satellite-paths failure collection, hooks-verify-chain proof, dead instrument delete, checksums regen
12:  d808bdff6 = 12:  481402d9d test-cleanup-hooks: test-change citations
```

### Resumed merge verification: green

All configured checks and merge_checks completed on head `481402d9d8f78c77d4d9325d404949e2984e8290`, base/rebase target `14cd7b66785a20b544edcb165ea3a39759c2f8e1`. Every command exited 0. Exact commands, exit statuses and durable logs: `implementation/merge2-check-results.json` and `implementation/merge2-*.log`.

Standalone hook suite: 2052 pass, 0 fail, 133 files. Full guarded framework verification: exit 0, framework:verify:core Done in 881.91s. The previously failing deployment scenario passes (61760.22ms), deployment suite reports 0 fail, and satellite render suite reports 0 fail (site-navigation scenario passes in 357792.23ms). Audit-suite Lighthouse warnings did not fail the suite or overall gate. Existing nonblocking contract/lint diagnostics remain. No advisory command is configured.

No code or test expectations changed in this merge pass. Prior F1/F2 seeded proof and F3/F4 repair remain satisfied. No new operator action or repair is needed.

### Push and preflight

`akrogon phase test-cleanup-hooks merged --slot B --check`: `ok` (exit 0).
`git push origin HEAD:main`: exit 0, fast-forward `14cd7b667..481402d9d HEAD -> main`. Intended head `481402d9d8f78c77d4d9325d404949e2984e8290` confirmed pushed. No force push. Completion-owner briefs gathered before phase completion. Ready to record merged.
