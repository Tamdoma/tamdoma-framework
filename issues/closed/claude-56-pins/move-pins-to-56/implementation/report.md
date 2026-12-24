# Report: move-pins-to-56

Base 651bbe02ac95a318a4620e4c9626aec9efa8efa0 (origin/main, AKROGON_BASE). Head 53adfaf12370ae072ec68638a004994a3df125b6. No refresh moved the branch.

## Changed files (187, one commit)

- Pins: 98 live SKILL.md files, `batch-slot-pool.json`, three `meta-create-skill` templates, `contracts-verify.ts` type, constant and oracle rows plus one dated comment.
- Run scripts: every capture, record, run and check script that launches or checks a 5.5 session, `bench.ts`, `provider-capabilities.json`, and 8 proof skills under `.claude/hooks/tests/fixtures/` that those scripts stage and run (context-acceptance x3, proof-motion-judge, test-triage-reporter, size-fit-batch, proof-video-judge, proof-video-role). Folder names built by hand (`sonnet-5-5-high`, `sonnet55-high`) moved too.
- `check-variant-count-proofs.ts`: child models are compared with the evidence's own `model`; `TESTABLE_MODEL` is gone.
- `record-design-step.ts`: Opus 4/20 and Sonnet 2/10. The old table held 15/75 and 3/15, also wrong for 5.5 (4/20 and 2/10).
- Docs: four pin records, `satellite-network-v2.md`, five fixture READMEs that say what the driver launches.
- Tests: 16 files that expect or stage the live pin or a renamed folder. `record-topic-ownership.test.ts` keeps 5.5 for the committed receipt and expects 5.6 for a fresh launch.

## Left at 5.5 on purpose

Recordings and their dated READMEs, `url-rule-national` (recipe, handoff and receipt of one dated run), the `content-run-baseline` fixture, `bench/baseline.md`, `results.jsonl`, the pin-test rows in `write-review-copy.md`, and tests that use a 5.5 ID as sample data.

## Proofs, all on head 53adfaf123

- `akrogon verify`: `verify setup: 0`, `verify cheap: 0` (includes contracts:verify, both typechecks, lint), `verify leaf 53adfaf12370ae072ec68638a004994a3df125b6: green`.
- Criteria 1 to 4: `akrogon run-check --name pin-proofs`, 9 test files, 156 tests, exit 0, check-pin-proofs-1798130660167-3405793.log. Run on Bun 1.4.5.
- No effort changed and no recording changed: `akrogon run-check --name effort-unchanged`, 0 effort lines in the diff. The paths under `recordings/` in the diff are five `capture.ts` scripts, no recorded output.
- hooks:selftest 5888 pass, 0 fail (71 s). test:blueprint-walk 11 pass (14 s). Both on Bun 1.4.5.
- test:lane-shared, test:lane-satellite-homepage and test:lane-satellite-content exit 0, and the other 115 framework:verify:core lanes exit 0 (88 s). All ran on the committed head and on Bun 1.4.5.
- These suites ran straight from the shell, not through run-check, so no log is kept in this folder.

## Bun version

This machine's system Bun is 1.5.0. On it, main is red (#1091): the renderer refuses with `RENDERER_RUNTIME_UNTESTED: renderer 1.19.0 has no expectations on Bun 1.5.0 (tested: 1.4.5)`, and the two signal tests in `run-with-root-state-guard.test.ts` fail. Three runs each on main and on this leaf: both red on 1.5.0, both green on 1.4.5. The leaf adds no red. The land run uses the system Bun, so it stays red until that is fixed.

## Docs check

Done by A, not by a helper: in the last leaf the project hooks refused a helper's reads in a worktree. A searched all tracked text for the 5.5 IDs, the typed folder labels and "Opus 5.5" / "Sonnet 5.5", and judged each hit as live or record. `motion-probe-judgment/README.md:4` and `video-intake/README.md:4` still say Sonnet 5.5 because they describe the committed runs.

## Limits

- No live 5.6 skill run was made on this head. Charting showed Claude Code accepts both IDs as a forked skill pin. Output quality on 5.6 is unmeasured.
- Opus 5.6 needs 30-day data retention on the account that runs it.

## Repair 1 (review-B.md F1 to F3)

Prior reviewed base 651bbe02ac95a318a4620e4c9626aec9efa8efa0 and head 53adfaf12370ae072ec68638a004994a3df125b6. Handed off on the same base, head 3bfde6224224e427abb1b2707b556a9adc8bbc91. Documentation only, 8 files.

- F1: `satellite-network-v2.md` now separates the September tier and effort decision from the 2026-12-24 version move.
- F2: `url-rule-national/README.md` step 5 launches 5.6 for a new capture and says the committed run used 5.5. Receipt, handoff and outputs untouched.
- F3: the scratch folder names in `client-voice-spine/recordings/README.md` and `local/README.md` match what the scripts build.
- Same fault found in the sweep: four backlink capture READMEs (coverage-page-inventory, coverage-unavailable-guard, prior-disavow-lookup, pull-rebuild-scripts) described the driver as launching 5.5. They now name 5.6 and say the committed runs used 5.5.
- Left alone: READMEs that only describe a past session (composition-spine, declared-surfaces, image-slot-assignment, keyword-intent, mockup-bundle, mockup-video, pass-two-review-notes, client-voice-spine/recordings line 3).

Proof on head 3bfde62242: `akrogon verify` green (check-cheap-1798131142192-358679.log). `akrogon run-check --name fix1-fixture-tests`, the 35 test files that name an edited fixture folder, Bun 1.4.5: 833 pass, 0 fail, exit 0 (check-fix1-fixture-tests-1798131185707-390214.log).

## Red land run 20673bba-091e-4711-ba44-de50b03a9926

Base 651bbe02ac, head 3bfde62242. `bun run framework:verify` red in `test:blueprint-walk`: local-business-website and ecommerce-website passed their 10000 ms limit (10262 and 10047 ms). `framework:verify:core` never started. `framework:rerun` exited 1 without running a test, because it reads only `.test.*` files.

- Reproducing command `bun run test:blueprint-walk` on the same base and head, system Bun 1.5.0: exit 0, 11 pass (check-land-walk-retry-1798131403233-947077.log). Marked inconsistent. Main and leaf also pass it on both Bun versions, run straight from the shell.
- No repair in this leaf. Filed on the base: #1102 (timeout) and #1101 (rerun).
- A new land run would still go red in the core stage on Bun 1.5.0 (#1091), so the leaf waits in check.fix.

## Refresh onto the Bun 1.5.0 fix

Prior base 651bbe02ac, prior reviewed head 3bfde62242. New base e9ecb91bada3e86520bff46dd88f8efe4dd88467 (#1091 landed), new head 1da656e337aed9cda69667174146639e11b2b91b. Clean rebase of the same two commits, no conflict, no new edit.

On the new head with system Bun 1.5.0: `akrogon verify` green. `akrogon run-check --name core-after-rebase` runs `test:blueprint-walk` and all of `framework:verify:core`: exit 0 (check-core-after-rebase-1798132870953-470187.log). The reproducing command of the red land run, `bun run test:blueprint-walk`, is the first stage of that run.
