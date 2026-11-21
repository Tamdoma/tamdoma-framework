# Slot B review

- Phase `check.review`
- Base `6cb1c73dfedeaa57f95de7e7539980a9bb616a5c`
- Reviewed head `d2a5d5d335ebc60a6e434cf82b33b82dc2bee257`
- Verdict `fix`

## Fixes

- **F1. Criterion 3's CLI proof masks three invalidations.** In `.claude/skills/test-verify/test/site-capture-reuse.test.ts:392`, the test writes a clean review before the warm run, then changes the capture library and stores fresh capture IDs. It runs the MIME-map, checklist and design-input edits without refreshing the clean review. Each subsequent run therefore rejects the old review even if its input did not change. The source-list assertions verify that names appear in code. They cannot catch missing key coverage in the running CLI. A scratch run that skipped all three later edits still passed all seven tests. Refresh the matching clean review between edits so each named criterion-3 input change is the reason for recapture.
- **F2. Criterion 4 has no proof for changed measured JSON.** The test at `.claude/skills/test-verify/test/site-capture-reuse.test.ts:282` only changes a PNG. Deleting just the JSON hash comparison at `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:203` kept the seven tests green. A matching clean review would then allow a route with modified measured evidence to be carried, which criterion 4 forbids. Exercise a JSON-only edit at the same capture boundary with a matching clean review.
- **F3. A different browser at the same override path keeps the old review.** `.claude/skills/_shared/libraries/page-measure.mjs:661` accepts an existing `CDP_BROWSER_BINARY` or `CHROME_PATH` as supplied. The launch returns that path as `binaryPath` at line 1122, and `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts:780` hashes that string. A supported override to a system browser can survive a package upgrade or a switch of a symlink target. The local diagnostic pointed the same override at the installed Google Chrome and Chromium and confirmed two different browsers give the same path identity. With unchanged site and design inputs, the route key still matches and `priorPass` skips recapture even though the review belongs to the previous browser. This misses brief correction C4 and criterion 3. The settings key needs an identity that changes with the browser that actually launched, and proof that a stable override path cannot mask that change.

## Verification

- Read back the kept green logs for `capture-reuse` (7), `site-capture` (15), `file-format` (2), `fsr-stub` (26), `meta-content-coverage` (80) and `cheap`. The configured check completed exit 0. The two commands for criterion 7 ran. The separately named reuse file is already in the plan's red-at-planning evidence and ran both directly and under the planned directory suite. The original focused command also ran. The diff has no runner or filter change that drops those cases.
- F1 and F2 use `check review-b-proof-breaks: 0 implementation/check-review-b-proof-breaks-1795229582186-1100704.log` (7 pass with the deliberate breaks in a temporary copy). F3 uses `check review-b-browser-identity: 0 implementation/check-review-b-browser-identity-1795229563934-1097761.log` (actual executables and the production resolver). Both logs were read through `akrogon log`.
- Traced the manifest and review records through the capture CLI and `verify/finished-site-review` subroutine. The Markdown carries the six #793 changes from Buffalo `f772a0b07` and preserves the landed repair routing. The changed paths contain no `AREA.md`. Model use of the new record is assigned to `site-review-rerecord` by the design.
- No paid or live grants were used. The readiness grants are empty and the implementation check records show deterministic tests and local browser fixtures.

## Test-Change trailers

All three trailers are in `26a0b8ed940d459abed0818a4b55ed3d101d5386`. Each path matches the installed lifecycle test-file rule.

- `.claude/skills/test-verify/test/site-capture.test.ts` cites criterion 7 and the #793 CLI count contract. The existing fresh-capture expectation gains the literal `ran=6 reused=0` suffix. The old CLI fails that assertion in `check site-capture-red`. The current CLI passes.
- `.claude/skills/test-verify/test/file-format-capture.test.ts` cites the brief's required caller update and criterion 7. The invocation supplies `dependsOn: []` for that unchanged case. Every existing assertion remains and the suite passes.
- `.claude/hooks/tests/finished-site-review.test.ts` cites criterion 7 and the brief's stub scope. The new fields are asserted on real CLI output. `check fsr-stub-red` fails at the missing `capture_id` on the prior code and the current suite passes. The replay assertions and recordings have no diff.

## 2026-11-21 check.repair

Reviewed head `d2a5d5d335ebc60a6e434cf82b33b82dc2bee257`. Repaired head `1b0158864a4a059a77044fca10ea34da625a384e`. Slot A's initial review had no Fixes.

- **F3 repaired.** Reproduction `b560870787e30fcc2b4d2ba4641007b14224f9b9` holds the override path, site and review fixed across real CLI runs. The first repeat reuses its route. Changing the running Chromium's reported user agent through the same launcher must recapture and produce a different ID. `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1795229803490-1124259.log` failed at that recapture assertion with `reused: true`.
- Product commit `1b0158864a4a059a77044fca10ea34da625a384e` adds the resolved launcher and the running browser's CDP version metadata to the capture key. The same command passed in `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1795229855674-1129617.log`. On the committed head, the original scenario with installed Chrome and Chromium behind one symlink produced cold, warm and fresh capture in order. `check repair-b-f3-installed-browsers: 0 implementation/check-repair-b-f3-installed-browsers-1795229905896-1135804.log`.
- Planned proofs on the committed head passed. `check repair-b-meta-content: 0 implementation/check-repair-b-meta-content-1795229925361-1131629.log` had 81 passing tests, including all reuse and storefront cases. `check repair-b-site-capture: 0 implementation/check-repair-b-site-capture-1795229930671-1161048.log` had 15 passing tests. `check repair-b-fsr: 0 implementation/check-repair-b-fsr-1795229932666-1161038.log` had 26 passing tests. Type checking passed in `check repair-b-skills-typecheck: 0 implementation/check-repair-b-skills-typecheck-1795229878053-1131630.log`. The logs were read back with `akrogon log`. The diagnostics and tests used local browser fixtures with no paid or outside operations.

## Handed to A

- **F1 (criterion 3, proof correction).** Use the existing Bun runner and mirrored CLI case in `site-capture-reuse.test.ts`. Bind a fresh clean review between the checker, MIME-map, checklist and design-input edits so each recapture assertion depends on its own edit.
- **F2 (criterion 4, missing proof case).** Use the existing Bun runner and capture-boundary fixture in `site-capture-reuse.test.ts`. With a matching clean review, change only a stored measured JSON file and verify that the modified route recaptures while a sibling is reused.

## 2026-11-21 check.review after check.fix

- Prior reviewed base `6cb1c73dfedeaa57f95de7e7539980a9bb616a5c` and head `d2a5d5d335ebc60a6e434cf82b33b82dc2bee257`.
- Handed-off base `05b4d7a1b2ea5277b48925fe2e38afba739388e4` and reviewed head `5900ddc766eea54b53d6da9b78525562641a93b8`.
- Verdict `ready`.

Computed the range-diff between those pairs. The three implementation patches match after rebase. A second range-diff through B's repaired head `1b0158864a` shows that both F3 patches also match. The only additional patches are A's two test changes, with no conflict-resolution differences in the replayed patches.

- **F1 closed, `6d6a521d21`.** Each input edit now starts from captures with a matching clean review. In scratch copies of the reviewed head, skipping any one of the four edits independently made the real CLI reuse all four routes and fail that edit's recapture assertion. `check rereview-b-f1-independent: 0 implementation/check-rereview-b-f1-independent-1795230196316-1419435.log` records the four expected failures. A's check returned green with the actual edits.
- **F2 closed, `5900ddc766`.** A JSON-only change refuses reuse on the modified route while a sibling is still carried. Removing the JSON hash comparison made the modified route reuse in `check checkfix-f2-break: 1 implementation/check-checkfix-f2-break-1795230020179-1265033.log`. The restored check passed.
- **F3 confirmed, `6bd29fd38d` and `2d667f8ca1`.** The current suite passed the same-path browser change regression. The product still keys on the resolved launcher and version metadata reported by the running browser.

Read back `check checkfix-meta-content: 0 implementation/check-checkfix-meta-content-1795230099001-1287354.log` (81 pass, including the full reuse file and the separate site-capture cases), `check checkfix-fsr: 0 implementation/check-checkfix-fsr-1795230101799-1375724.log` (26 pass), and `check cheap: 0 implementation/check-cheap-1795230131394-1376576.log` for the repaired head. The repair has no runner or filter changes. No documentation or `AREA.md` changed in the repair diff. All proof used local fixtures.

The repair `Test-Change` trailers are all for `.claude/skills/test-verify/test/site-capture-reuse.test.ts`. `6bd29fd38d` cites F3 and C4 for the same-path browser regression. `6d6a521d21` cites F1 and criterion 3 for binding a new clean review between edits. `5900ddc766` cites F2 and criterion 4 for the JSON-only tamper. Their cited outcomes match the diff and the red evidence. The three trailers on `815b49509b` match the previously reviewed commit `26a0b8ed94`.

## 2026-11-21 merge attempt cd185adc-7de1-461a-9c44-1518c70d6396

Rebase target `46fccee99d4edfc56278a5e701f5e78ea1b69095`. Tested head `2c69e23faa82b2ec4fbcc0d4a3a28ae5d38c86e0`. Range-diff from `05b4d7a1b2..5900ddc766` to `46fccee99d..2c69e23faa` matches all seven patches.

- Command-run red `b5bdda70-db30-49ba-896d-26dd82945655`. The verify record invokes `bun run framework:verify` and exits 1. Log `implementation/check-verify-1795233773218-2821561.log` read through `akrogon log`.
- The failed check is `hooks:selftest`, specifically `a consumer repo with no framework objects > test:satellite-content exits 0`. Its nested suite completed with 930 pass and 1 fail. `content-verify closes through the repairs_with branch with the gate handoff` timed out at 5000 ms. This case runs content workflow hooks and advance-phase in its scratch checkout. It does not invoke finished-site capture or the new browser version read. The leaf patch has no change to that route, its hooks, or the test configuration. The merge run's meta-content coverage, including capture proofs, passed 87 tests.
- Retrying the same scope on the unchanged head via `akrogon verify --attempt cd185adc-7de1-461a-9c44-1518c70d6396`, run `f0732d9d-5ec6-4b1c-af17-1fe647059877`.
- The full retry passed on the unchanged tree. `verify verify: 0 implementation/check-verify-1795234592718-3201595.log` and `verify merge 2c69e23faa82b2ec4fbcc0d4a3a28ae5d38c86e0: green`. The same consumer check and the capture proofs passed. Recorded the initial timeout as inconsistent.
