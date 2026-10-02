# Outcome inventory: merged A and B

Inputs: A's own research and samples, B's blind round (outcome-inventory-B.md). Tags: (A), (B), (A,B).

## Live facts
- (A,B) HEAD ab700d4cc (operator "add issues", 2026-10-02) re-added `merge_checks: verify: bun run framework:verify` to issues/config.yaml. The intake line "no merge_checks" is history. Every merge now runs the full chain.
- (A,B) `package.json:95` has 72 `&&` segments. Segment 2 runs three commands, and several segments expand into suites. These are not 72 single checks.
- (A,B) 297 tracked `*.test.ts` files, not 283.
- (A) About 80 test files are named by no command reached from the chain, after expanding nested `bun run` calls and matching file, directory and parent paths. 38 are under dev-build-emdash, then 13 under dev-build-astro, 9 under dev-cf-pages-deploy and 8 under arch-plan-satellite-network. 21 `test:`/`validators:` scripts sit outside the chain, among them test:emdash-launch, test:emdash-conversion and the live e2e replays. A runner that globs could still reach some of these files, so this is not a proven count of what never runs (B rebuttal B1). "Listed" and "executed" are separate facts (B).

## Research
- (A) Practitioner · Alex Eagle, Google Testing on the Toilet, "Change-Detector Tests Considered Harmful", https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html, read 2026-10-02. A test that restates the code "breaks in response to any change ... without verifying correct behavior". "These tests should be re-written or deleted." Effect: this is the deletion rule.
- (A,B) Practitioner · Erik Kuefler, Software Engineering at Google ch. 12, https://abseil.io/resources/swe-book/html/ch12.html, read 2026-10-02. "A brittle test is one that fails in the face of an unrelated change to production code that does not introduce any real bugs." The ideal test is unchanging unless requirements change. Effect: the keep rule is "fails only when a guarantee breaks".
- (A) Practitioner · Kent Beck, Test Desiderata, https://testdesiderata.com/, read 2026-10-02. Tests should be behavioral and structure-insensitive, and the two trade off against speed. Effect: confirms the axis.
- (B) Practitioner · Yaron Minsky, Jane Street, "Testing with expectations", 2015-12-02, read 2026-10-02. Reviewed output diffs are valuable. Effect: no blanket snapshot ban.
- (B) Practitioner · Ham Vocke, The Practical Test Pyramid (martinfowler.com), 2018. Remove duplicate coverage, but keep higher-level wiring proof that units cannot give. Effect: a merge must name the surviving owner.
- (B) Practitioner · Meta predictive test selection (2018) and Shopify CI (2021). Selection is built from dependency and failure history, and Shopify disabled tests only as a last resort, with their authors. Effect: cost or slowness never justifies deletion. Shopify's time-budget (2022) breaks the no-clock lock and is excluded.
- (A,B) Operator lock · akrogon test-bar 1a/2a/3a and fix-bar:32. Effect: a disposition label never excuses a red check.

## Q1 rule (A,B agree)
Judge each assertion or scenario, not each file, by one question: if this guarantee broke, would this check fail, and would anyone lose something real (a required behavior, security, money/spend, data)? (A,B)
- Keep: yes, and no other check proves the same thing. Brittle wiring gets repaired at the cheapest level. Slow or red is not a reason to drop it. (A,B)
- Merge or replace: another named check catches the same failure, or the current proof is inadequate, for example a test-local copy of the producer (step 35). Name the survivor or the replacement, and remove the old check only after the new proof exists. (B, rebuttal B2)
- Advisory: no binary guarantee, but a human uses the signal (design taste, prose heuristics). Name who reads it. A required safety check never becomes advisory because it is flaky or slow. (B)
- Delete: no named loss and no human uses the signal (otherwise advisory), or proven redundant after a merge. Change-detectors are the main case. "Old", "big", "red" and "snapshot" are not reasons. (A,B, rebuttal B3)
- Mixed files are split in the inventory, never deleted whole (B). Rows with missing evidence stay open, and their gate stays unchanged (B).
- Fixtures: derive inputs such as phase indices from the source of truth (A, seed point 6). Never derive the expected answer from the code under test, because that proves nothing (B, Google).
- Lint and typecheck stay as locked policy checks outside the product-outcome filter (A,B).

## Q2 exact output and snapshots (B, A agrees)
Keep an exact value when a named contract requires that representation or a consumer depends on it: schema keys, flags, version pins, frozen renderer artifact hashes (record-expectations.ts:6-13). (B, rebuttal B4) Replace incidental text matching (JSON indentation at deploy-core.test.ts:912-921, word scans at satellite-ledger-instructions.test.ts:22-36) with parsed fields or real output, or move it to advisory. A re-record names the requirement that changed.

## Q3 transition (A,B agree)
Migrate one outcome group at a time, with an old-to-new proof mapping. Within a leaf, add the replacement proof before removing the old check. Leaves follow independently checkable outcomes, not one per change (rebuttal B5). Undecided checks keep running. The alternative waits for the whole inventory before any change. Unexecuted test files get a row like any other, and which gate runs them belongs to area-selection, not to this fork (B). The config change is an operator step on main.

## Sample (B 23 steps, A 4)
Keep: 1 hooks core, 2 typecheck+lint, 6 (structured policy fields, rebuttal B7), 29, 37, 55, 65, 67, 68, 71, 72. Keep, then split the incidental parts out: 3, 4, 32, 47, 54, 66. Merge or replace: 5, 35 (a test-local consent mirror, so the real producer is never run), 50, 62 (A,B: the hand-kept enum pins). Advisory: 63, 64. Keep the credential part and merge the duplicated inventory: 17.

## A-only, deferred
- (A) Where the per-step verdict lives. A table in docs drifts like the enum table, and a step manifest that the runner reads would keep the outcome next to the command. This is a gate-composition question, so it is not asked here.

## Held disagreement
- (B, rebuttal B6) Step 4's SKILL.md line budget (`scan-skill-shape.ts:410-419`) should be retired under the no-size-gate lock. (A) That lock came from akrogon leaf sizing, so it is not clear it covers skill-file budgets. The operator decides, under step 4's audit row.
