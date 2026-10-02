# Outcome inventory

## Question
Q1. What rule decides keep, merge or replace, advisory or delete for each check in the 72 `framework:verify:core` segments and each of the 297 tracked `*.test.ts` files?
- 1a: judge each assertion or scenario by the guarantee it protects and whether it would catch that guarantee breaking. Mixed files are split. Rows with missing evidence stay open, and their gate stays unchanged.
- 1b: keep current membership, repair coupling first, and leave advisory or deletion to owners later.

Q2. When does an exact-output check (snapshot, golden, text scan) block?
- 2a: only when a named contract requires that representation or a consumer depends on it. Incidental text matching is replaced by parsed fields or real output, or becomes advisory.
- 2b: every exact-output check blocks until its owner supplies a replacement.

Q3. How do changes land?
- 3a: by outcome group, each with an old-to-new proof mapping. The replacement proof lands before the old check is removed, and undecided checks keep running.
- 3b: the whole inventory is finished and reviewed before any check changes.

### Carries
- akrogon test bar 1a/2a/3a (akrogon issues/chart/realistic-fix-bar/forks/test-bar.md:39-43).
- Lock: failed checks and named criteria always block (akrogon issues/chart/realistic-fix-bar/forks/fix-bar.md:32).
- Lock: Biome whole-repo, no changed-files-only gating (issues/closed/legacy-scripts-retirement/root-linter/design.md:9).
- Lock: no clock, watchdog, elapsed trigger, numeric size gate or repair-count cap.
- config.yaml edits are an operator step on main.
- Seed: research testing methodology with sources before planning.
- Split: operator 2026-10-01 "1a, 2a", one chart per seed.

## Findings
Exchange: slots/outcome-inventory-B.md (B blind), slots/outcome-inventory-merged.md, slots/outcome-inventory-rebuttal-B.md.

- (A,B) Live: HEAD ab700d4cc (operator, 2026-10-02) re-added `merge_checks: verify: bun run framework:verify`. Every merge now runs the full chain. This belongs to the gate-composition fork.
- (A,B) 72 `&&` segments, not 72 single checks (segment 2 runs 3 commands). 297 tracked test files, not 283.
- (A) About 80 test files are named by no command reached from the chain, 38 of them under dev-build-emdash. 21 test/validator scripts sit outside the chain, including test:emdash-launch and test:emdash-conversion. A runner that globs could still reach some of them (B1).
- Research, practitioner · Alex Eagle, Google TotT "Change-Detector Tests Considered Harmful", https://testing.googleblog.com/2015/01/testing-on-toilet-change-detector-tests.html, read 2026-10-02 · a test that restates the code breaks on any change "without verifying correct behavior" and "should be re-written or deleted" · sets the delete rule. (A)
- Research, practitioner · Erik Kuefler, Software Engineering at Google ch. 12, https://abseil.io/resources/swe-book/html/ch12.html, read 2026-10-02 · "A brittle test is one that fails in the face of an unrelated change to production code that does not introduce any real bugs" · sets the keep rule. (A,B)
- Research, practitioner · Kent Beck, Test Desiderata, https://testdesiderata.com/, read 2026-10-02 · tests should be behavioral and structure-insensitive. (A)
- Research, practitioner · Yaron Minsky, Jane Street "Testing with expectations" (2015) · reviewed output diffs are valuable · no blanket snapshot ban, which shaped Q2. (B)
- Research, practitioner · Ham Vocke, The Practical Test Pyramid (2018) · remove duplicates but keep wiring proof · a merge names its survivor. (B)
- Research, practitioner · Meta predictive test selection (2018) and Shopify CI (2021) · selection is built from dependency and failure history, and disabling a test is a last resort · cost never justifies deletion. Shopify Test Budget (2022) breaks the no-clock lock and is excluded. (B)
- Sample, 23 steps (B) plus 4 (A), detail in slots/outcome-inventory-merged.md:
  - Most real-behavior steps are kept: 1, 2, 6, 29, 37, 55, 65, 67, 68, 71, 72.
  - Mixed steps are split: 3, 4, 32, 47, 54, 66.
  - Replace or merge: 5, 35 (consent logic copied into the test runner), 50 and 62 (hand-kept enum pins).
  - Advisory: 63 and 64 (word scans).
- Pitfall (A,B): derive fixture inputs (phase indices) from the source of truth, never the expected answer.
- Held disagreement: B says step 4's SKILL.md line budget (scan-skill-shape.ts:410-419) falls under the no-size-gate lock. A says that lock came from akrogon leaf sizing.
- Deferred (A): where verdicts live (docs table vs step manifest the runner reads) goes to gate-composition.

## Taken
Operator 2026-10-02, verbatim: "1a | 2a | 3a" (after a simpler restatement on request, "elid, keep the structur")

- Q1 1a: judge each assertion or scenario by one question: if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it? Keep (repair brittle wiring at the cheapest level), merge or replace (another check catches it, or the proof is a test-local copy; the survivor or replacement is named and proven before removal), advisory (a named person uses the signal), delete (none of these). Mixed files are split. Rows with missing evidence keep running unchanged. Slow, old, red or snapshot are never reasons. Fixture inputs may derive from the source of truth, but expected answers never come from the code under test. Lint and typecheck stay as locked policy checks. Reason: change-detector tests fail on harmless changes and protect nothing (Google TotT, SWE at Google ch. 12). Foreclosed: 1b, keeping all membership and deciding later.
- Q2 2a: an exact-output check blocks only when a named contract requires that representation or a consumer depends on it. Otherwise it checks meaning (parsed fields, real output) or becomes advisory. A re-record names the requirement that changed. Reason: stops re-record-to-green while keeping contractual snapshots (Jane Street). Foreclosed: 2b, all exact checks blocking until replaced.
- Q3 3a: migrate by outcome group with an old-to-new proof mapping. The replacement proof lands before the old check is removed, in the same leaf. Undecided checks keep running. Leaves follow independently checkable outcomes. Reason: replacements before removal (Meta, Shopify), and fixes land early. Foreclosed: 3b, finishing the whole inventory first.
- Held for step 4's audit row: whether the SKILL.md line budget falls under the no-size-gate lock (B yes, A unsure).
