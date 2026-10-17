# Review B: headers-single-writer

Date: 2026-10-16. Phase: check.review. Verdict: **fix**.

Base: `6badb4648009d28db14060a8f86d898fa77c3bfe`.
Reviewed head: `1b3e20f3edf8ad1c24a348dc5835962b69b11659`.

Read brief, design, plan, implementation report, reference index and affected area entry points. Debate is off, so no positions/rebuttal artifacts apply. Reviewed the whole diff blind, without reading the peer's review. No code edits or commits made.

## Fixes

### F1: The planned full prep test command remains red, and cheap verification does not cover it

Source: plan criterion 4 requires the filtered `_headers` tests and the full `deploy-core.test.ts` file. The report records `check c4-prep-full: 1` but claims the full file passed in `akrogon verify`'s fresh checkout. The actual `framework:verify:cheap` script does not run this file or `test:cf-workers-deploy` at all.

I retried the same full-file command, `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, from this worktree after the configured setup. Result: 318 pass, 1 fail, 1 error. The unchanged `upload deploy config > join bring_up of a plain offer leaves the hub's committed upload wrangler.jsonc fields` case times out after 5000 ms, followed by the invalid sandbox gitfile error at `unchanged-output.ts:955`. The changed prep block does not cause that join path failure, but a red retry still blocks under the check-review rule. This is a verification finding, not a claim that the leaf introduced a product bug.

Evidence, read back with `akrogon log`:

- `check c4-prep-full: 1 implementation/check-c4-prep-full-1792133280352-1467840.log`.
- `check b-prep-full-retry: 1 implementation/check-b-prep-full-retry-1792133575348-1687724.log`.
- `check b-check-scope: 0 implementation/check-b-check-scope-1792133525863-1750989.log` shows cheap's actual script and the existing package test command with `--timeout=30000`.

Required: obtain valid green evidence for the full planned scope and correct the report's unsupported claim. Resolve the command/timeout mismatch explicitly using the existing runner rather than filtering out this case or weakening its assertions. Do not describe the existing red/red evidence as an inconsistent green retry.

### F2: Required deliberate-break evidence is absent for criteria 2 and 3

Source: design Standing design explicitly requires one deliberate break for each new behavior: skip the override merge for criterion 2 and skip the full-file compare for criterion 3. The report and implementation log inventory contain base-red runs and implementation-green runs, but neither required deliberate-break run. The report's assertion that no criteria remain unverified therefore exceeds its evidence.

Consequence: the required proof that the new assertions detect the specified implementation regressions is missing. This hits the locked proof contract and check-review's new-behavior proof rule, not an additional coverage request.

Evidence: `check b-proof-inventory: 0 implementation/check-b-proof-inventory-1792133474239-1677404.log`, the report's criterion table, and the read-back `check c1c2-final: 0 implementation/check-c1c2-final-1792133332243-1563232.log` / `check u3-verify: 0 implementation/check-u3-verify-1792133109892-1326947.log`, which show ordinary green runs only.

Required: use the existing compiler/freshness tests to record each specified temporary break red, restore the implementation, and record green on the restored head. No new proof machinery or extra test cases are needed.

### F3: The new setup-doc test enforces exact prose instead of behavior

Source: `.claude/hooks/tests/csp-build-materialization.test.ts:244-246` adds `expect(doc).toContain('every static build')`. The actual implementation worker brief (`implementation/brief-4.md:12`) already instructed the author to preserve this literal specifically to satisfy the test. Criterion 6 requires the documented meaning, not that phrase.

Consequence today: documentation authors must retain those exact words to keep the test green even when an edit preserves the required instruction. This violates the operator's function-over-form rule. The phrase is prose, not a command, number, or fixed reference that executes literally.

Evidence: `check b-docs-tests: 0 implementation/check-b-docs-tests-1792133466428-1673292.log` and `check b-proof-inventory: 0 implementation/check-b-proof-inventory-1792133474239-1677404.log`, both read back with `akrogon log`.

Required: remove the new literal-prose assertion and review criterion 6 semantically. Keep checks of executable commands and fixed identifiers where useful. This is a test-expectation correction for A under the repair split.

## Verification and contract review

- Criterion 1: read the base-red writer log (20 pass / 6 fail) and final writer log (26 pass). CSP compilation remains unchanged. The render adds the three baseline lines and the separate workers.dev rule. Zero-input output is covered.
- Criterion 2: overrides/refusals run through the real CLI and rendering precedes both writes. Ordinary green evidence exists, with the missing deliberate-break proof recorded as F2.
- Criterion 3: read the three green CLI freshness cases, including no-input/no-record missing/equal headers. The file compare runs after the existing record checks and uses the writer's render. F2 covers the missing required break proof.
- Criterion 4: read `check u2-verify: 0 implementation/check-u2-verify-1792133105759-1324352.log` (8 pass), and the base-red prep log (3 pass / 5 fail). Static equality/missing/drift cases and EmDash skip are covered. Prep no longer writes headers. Full-file evidence is blocked by F1.
- Criterion 5: read `check c5-emdash-full: 0 implementation/check-c5-emdash-full-1792133310625-1532859.log` (14 pass). The moved parser preserves the old map shape semantics and EmDash accepts `x-robots-tag`, writes `{}` when absent, and rejects malformed maps.
- Criterion 6: reviewed setup, post-build gate, security guide, deploy skill and prep page changes. The whole-file contract and HEADERS_STALE remediation are documented. Reviewed the related checklist, usage comment, halt enum/schema and quickref changes. F3 concerns the test, not missing documentation.
- Read `check csp-spine-full: 0 implementation/check-csp-spine-full-1792133318149-1554625.log` (20 pass). Read the green cheap log, which remains valid for its actual scope only. No planned test or runner was skipped/disabled in the diff. Test files and their fixtures were committed before the cited final green runs.
- No AREA.md changes or deleted area pages. Existing affected documentation was opened through the index. No lesson removals. The added stash lesson describes a valid shared-ref mechanism, though its abbreviated transcript citation is not acceptance evidence for any leaf criterion.
- No live mutations were required or attempted. The locked design reuses P-headers rather than rerunning Cloudflare probes.

All log paths above are relative to this leaf. No operator actions or additional Nits.

## Test-Change trailers

Only commit `2551c71a9f44e881b7fe7a3afd06fc6e54ac74f1` carries these trailers in base..HEAD. Checked against `src/test-files.ts` in the installed akrogon source: all seven paths match its test/fixture path rule.

1. `.claude/hooks/tests/csp-compiler.test.ts`: adds whole-file shape, overrides and refusals. Additions only, consistent with criteria 1–2.
2. `.claude/hooks/tests/csp-headers-freshness.test.ts`: new whole-file CLI tests, consistent with criterion 3.
3. `.claude/hooks/tests/csp-build-materialization.test.ts`: adds documentation assertions. No old expectation changed. F3 rejects the new exact-prose assertion.
4. `.claude/hooks/tests/csp-spine.test.ts`: replaces prep-copy expectations with equality checks. Cites headers-owner Taken's "Prep stops writing public/_headers" binding, which directly authorizes the change.
5. `.claude/hooks/tests/fixtures/csp-spine/stages.json`: updates stage 5 name/provenance for equality checking, citing the same binding. Consistent with the changed real boundary.
6. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: changes copy/warning expectations to halt/skip cases. Cites the same Taken binding and csp_headers_absent removal. Correct source for the batch of changed expectations.
7. `.claude/skills/dev-build-emdash/test/write-profile.test.ts`: adds absent/pass-through/malformed map assertions, consistent with criterion 5. Existing expectations remain intact.

No missing trailer for a changed old test file. No production repair was performed during review.

## 2026-10-16 check.repair

Entry head remains `1b3e20f3edf8ad1c24a348dc5835962b69b11659`, equal to the reviewed head. Read both initial reviews and all current leaf contracts. A records no Fixes. B's F1–F3 remain open and all meet the skill's explicit handoff exceptions below. No product repair, source edit, test edit, or commit is needed in B's pass. No operator actions or missing proof machinery were identified.

Entry evidence: `check b-repair-entry: 0 implementation/check-b-repair-entry-1792133691916-1956638.log` confirms the unchanged head and clean worktree. No proofs were rerun because this pass changes neither code nor proof inputs and hands the missing recordings to their assigned owner. The earlier green checks retain their actual scope. The existing full-file red/red results remain unresolved under F1. A must run the affected proofs and `akrogon verify` after its repairs before handing back for review.

### Handed to A

- F1 — Criterion 4: the existing `bun test` runner and `deploy-core.test.ts` need a valid green full-file recording, resolving the planned command's five-second timeout against the existing package runner's `--timeout=30000` without filtering or weakening assertions. Correct the report and review A's unsupported claim that cheap verification ran this file. Exception: missing proof recording using existing machinery.
- F2 — Criteria 2 and 3: the existing `csp-compiler.test.ts` and `csp-headers-freshness.test.ts` CLI tests need the design-specified skip-override-merge and skip-full-file-compare red recordings, followed by restored-green recordings. Exception: missing proof recordings using existing machinery.
- F3 — Criterion 6: remove the newly added exact-prose assertion at `csp-build-materialization.test.ts:244-246` and assess the documentation's meaning. Exception: correction of a test expectation, reserved for A.

No findings were marked resolved. Next requested phase: `check.fix`, slot A.

## 2026-10-16 check.review after check.fix

Verdict: **ready**. F1–F3 resolved. No new Fixes, Nits, or operator actions.

Prior reviewed base/head: `6badb4648009d28db14060a8f86d898fa77c3bfe` / `1b3e20f3edf8ad1c24a348dc5835962b69b11659`.
Handed-off base/head: `ed26213a659491ad83a28faaeb5d4471421b7169` / `556d5a00369c4f07721f2f8355221deb8dc014e6`.

Computed `git range-diff 6badb4648009d28db14060a8f86d898fa77c3bfe..1b3e20f3edf8ad1c24a348dc5835962b69b11659 ed26213a659491ad83a28faaeb5d4471421b7169..556d5a00369c4f07721f2f8355221deb8dc014e6` myself. All seven original commits are unchanged (`=`); only repair commit `556d5a003` is added. Reviewed its complete one-line test diff, the revised report and the proof recordings. No main-branch commits were reviewed as repairs. Worktree is clean. No documented behavior changed in the repair; reopened setup.md and confirmed the required every-build instruction remains.

Evidence (all paths relative to this leaf, all logs read back with `akrogon log`):

- `check b-recheck-diff: 0 implementation/check-b-recheck-diff-1792134012687-2847283.log` records the range-diff, exact SHAs, clean status and commit trailers.
- `check b-recheck-repair: 0 implementation/check-b-recheck-repair-1792134021853-2868317.log` records the complete repair diff and the live setup documentation.
- F1: `check c4-full-30000: 0 implementation/check-c4-full-30000-1792133912057-2101173.log` runs the full file without filters: 319 pass, 0 fail. The previously failing join case takes 5472.51 ms, confirming the bare command's five-second limit was insufficient. The existing package runner's 30000 ms timeout preserves every test and assertion. The report now explicitly corrects its unsupported cheap-coverage claim. This is a corrected-command green, not a green retry of the earlier bare command.
- F2: `check break-override-c2: 1 implementation/check-break-override-c2-1792133804227-2047832.log` has exactly the override case fail (25 pass / 1 fail). `check break-compare-c3: 1 implementation/check-break-compare-c3-1792133819158-2055446.log` has all three freshness cases fail. After restoring both temporary breaks, `check c3-restored-green: 0 implementation/check-c3-restored-green-1792133822588-2073136.log` has 29 pass / 0 fail. Range-diff confirms neither break remains in the implementation.
- F3: `556d5a003` replaces the exact prose assertion with the executable script identifier `write-policy.ts`. Its trailer is `Test-Change: .claude/hooks/tests/csp-build-materialization.test.ts review-B F3 (function-over-form: exact prose wording is not an executable assertion); asserts write-policy.ts presence instead`. The cited finding directly authorizes this expectation correction. `check f3-doc-test2: 0 implementation/check-f3-doc-test2-1792133785711-2039567.log` records 15 pass after the latest test edit and commit.
- Read the latest green cheap verification log, `implementation/check-cheap-1792133988385-2575243.log`, produced after the repair. Its scope remains the configured cheap checks, separate from the full prep-file proof above.

Existing proofs are reused where their inputs are unchanged. No test rerun was needed to inspect this one-line repair because current passing evidence already exists. No reusable Nit is held. Requested next phase: merge, slot B.

## 2026-10-16 merge

Attempt: `f9cf31c3-6d4d-4a25-9eef-31610e6b423b`. Applied memberless top: `e806dfac354a4d9113c8653021dd499b64ee5311`, built on `577868e1256c043ac9ca1255e0c9c1a7268ab74b`. Clean entry; no edits or commits. The command-applied rebase preserved all eight reviewed commits unchanged in range-diff from the previous reviewed range.

`akrogon verify --attempt f9cf31c3-6d4d-4a25-9eef-31610e6b423b` completed with `verify verify: 0 implementation/check-verify-1792134556538-3446955.log` and `verify merge e806dfac354a4d9113c8653021dd499b64ee5311: green`. Read the saved full-suite log with `akrogon log`. No advisory commands configured. Gathered the epic and issue owner context and every current epic leaf brief before completion. Next: command-owned trailer check and push.
