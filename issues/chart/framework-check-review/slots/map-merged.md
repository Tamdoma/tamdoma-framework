# Merged map: framework-check-review

Merged by A on 2026-11-11 from slots/map-A.md and slots/map-B.md. Tags name the slots that hold a line. A tag cites only what that slot wrote. "A check" marks a B claim that A reopened in code or records.

## Agreed facts

- The record does not support removing the hook rules, the phase gates or the runtime guards as a class. It supports removing named document and style mechanisms and a few wrong or copied proofs (A,B).
- Protection stays: identity, target, approval, secrets, destructive and public effects. Full verify at merge stays. No test selector, no quarantine, no automatic expiry (A,B; check retirement 2026-10-16, test-cost 2026-10-13).
- 9 admission rules, 14 write validator boundaries, 48 declared phase gates in seven files, 23 coverage finding kinds in `phase-contracts-coverage.ts`, 2 static scans (B; A counted the gates and rules the same).
- Hook blocks on record are few. This repo's ledger: 5,062 lines, 5,045 from tests, 7 real hook blocks and 10 `contracts-verify` rows (A,B). Two client repos add 17 hook blocks since 2026-10-19, 15 of the 24 in total on file-path rules (A; B did not read client repos and says the ledger is not a fleet record).
- 5 of the 7 real hook blocks in this repo are wrong: `selection-writer` refused `grep`, `cat` and `sed` commands that only mention `select-mockup.ts` (B; A check: `.git/tamdoma-blocks.jsonl` rows of 2026-10-17, `pretool-bash-lease.ts` tests `/select-mockup\.ts/` on the command text).
- Phase-gate failures, user-prompt refusals and completion failures are not ledger rows. How often a phase gate refuses, and how often rightly, is unmeasured (A,B).
- Merge gate: 787 attempts, 284 red (A). Verify command outcomes 460 green against 458 not green (B). Reds carry a stage name and no cause. Neither count says how many reds were valid code (A,B). The records live in akrogon, outside this session's reach.
- Merge verify about 300 s. One recent green run: cheap 15.4 s, core 291.5 s, 9,600 test executions (B). Median 301 s over 918 runs (A).
- Earlier charts already narrowed many checkers and are delivered: verifier-boundaries, split-phase-gates, log-contract, halt-prose-match, check-accuracy, checker-false-reports, website-checkers, satellite-check-latitude, hook-budget (A,B).
- Landed from check retirement: block ledger, defect statements, `pending-log-read` removal, output directories after admission (A,B). The quarterly quiet listing is an operator duty and less than a quarter has passed (B; A had called it "never built"). The lesson sweep waits on Tamdoma/akrogon#95 (A,B).

## Proposals, by name

Each changes what blocks unless marked. Each needs the operator by name (A,B).

- P1 Humanizer validator, all nine rules, as a blocker of the changelog draft: demote to one style note at the existing operator review (B). A: same family named as a candidate, left to the parked chart. Evidence: substring matching (`enhanced` trips `enhance`), counts once per pattern per paragraph, refusal message usually empty, no real changelog block on record (B, humanizer-occurrence-count rule-fate Findings). Loss: no automatic stop on the two hard-fail assistant phrases. Must be decided once with humanizer-occurrence-count questions 1 and 2.
- P2 Phase Contracts table enforcement: the first 20 coverage kinds in `phase-contracts-coverage.ts` and `validateBlueprintRows` in `scan-section-shape-alignment.ts` (B). Evidence: the tables are read only by `contracts-verify.ts` and the section scanner, never by the phase engine (B; A check: three files import the parser, none in the run path). The tables are 25 to 180 lines at the end of 13 blueprints (A check). Ledger: one `unclassified-phase` row (B). Keep `checkPhaseRoutes`, `checkMockupPublicationRoute` and the section-role scan. Loss: nothing guarantees each prose promise has a table row. Time saved unmeasured.
- P3 `selection-writer`: repair the classifier, keep the protection (B). Reads that mention the script pass, a real selection run by a fork stays refused. B found no ready replacement for the text match. A: listed the code under protection and missed the false blocks.
- P4 Copied-prose assertions: `check-design-instructions.ts` `checkSubroutines` and `check-photo-relevance-rule.ts` `checkPhotoRuleSubroutines`, with their wording-only tests (B; A check: both functions exist and run in verify). Keep `checkSpec` and the real save, package and photo-verdict checks. No real false block on record. Subtract what `display-design-rule-owner` already delivered.
- P5 `scan-skill-shape.ts` `checkSize`: the 500-line limit and the tracker no-growth rule (B; A check: `HARD_THRESHOLD = 500`). No incident and no measured saving. Lowest priority (B).
- P6 Assemble parity test in `body-binding.test.ts` ("byte-identical to the pre-extraction assembler"): fold into current behavior cases, then delete the old-checkout comparison (B). One 61,291 ms timeout against 60,000 ms on 2026-11-08, 13 s in a recent green run. Needs a planted defect turning a kept case red first. A: listed as a test repair.
- P7 Remote-image recorder: stop counting the recorder's own local path-only probes (B; carried from unnamed-verify-reds repairs Taken Q1). Fails about 1 run in 40 by that chart's record. A: same.
- A's candidates B does not hold: `lighthouse-floor`, `h1-meta-content`, `archetype-intent`, website `proper-noun-source`. B: count rules need their own keep test when touched and no valid-work refusal is shown. A agrees after the merge. Record only.

## Work with no change to what blocks

- P8 Review-lane assurance text: the quickref line and the promises G5, G7, G9, G10, G12 say only what `check-review-edit.ts` compares. One leaf (A,B).
- Unreached hook code: `pretool/pretool-grep.ts` is not registered in `.claude/settings.json`, `validation/validate-skill-deps.ts` has no importer, the `no-owner` branch in `pretool-skill.ts` is documented unreachable (A). B found the same for `validateSkillDeps` and for the `verifyDeliverables` utility and says to promise no win from removal. `.claude/skills/AREA.md` still says hooks enforce `skill-dependencies.yaml` (B).

## Record only

- P9 Four places that do not refuse a repeat (config sites, `resolveFamilies`, `validatePartition`, `loadManifest`): reach from honest producers is untraced. No new refusal (A,B).
- P10 Per-code content finding counts: no new telemetry (A,B).
- Test rows in the ledger: the marker already filters them (B's filter, the 2026-10-16 decision 1.1). A withdrew its leaf for this.
- Recording phase-gate failures in the ledger (A's O5): new code for a review nobody has asked for. Withdrawn (A; B: do not build telemetry for possible future use).
- `log-collision` and `enforcement-error` print an empty block message (A, agent). Not traced by A. Recorded.
- Merge red rate and red causes: akrogon records. unnamed-verify-reds and verify-flake-repairs own the named flakes (A,B).
- `unknown_proper_noun`, hub child coverage, `dilutor_link_duplicate`: satellite content codes, back to that owner (B).
- `hooks:selftest` rewrites the tracked `selftest-timings.json` (A).

## Points where slots differ

1. `metadata_delimiter` count. A: duplicate of `structureIssues`. B: keep, the review check requires exactly one delimiter line and the later check tests existence and position only. A accepts B. Not proposed.
2. Dead code. A: one small leaf. B: no promised win. Open for the split.
3. Order. B: P1 and P2 first as whole families, then P4 and P5, P3 and P7 beside them, P6 after, P8 last. A: same order, with P3 ahead of P4 because it is the only proposal with recorded false blocks.

## Pitfalls, with what removes each

- A removed refusal returns as a mandatory instruction and becomes a paid repair: the leaf deletes the instruction duty with the check (A,B; check-reduction Taken).
- A project stopped on an old gate finding stays stopped after the gate is deleted: a removal leaf resumes a run stopped on that finding and shows it continues, with no reset of hook state (B).
- A frozen renderer keeps yesterday's predicate: live sites stay as they are, in-flight ones use the owned replan path (B; signposts 6).
- Deleting a route check together with the tables: the leaf separates `checkPhaseRoutes` and `checkMockupPublicationRoute` first (B).
- Approving the humanizer twice in two charts: one question, here, that also settles the parked one (A,B).
- Lane text is model-facing: a changed lane text can make a recording stale and need a paid re-record, named per call under N1 (A,B).

## Split

- One chart, bounded leaves, no epic over the session's other work (A,B).
- One operator round for P1 to P7 by name. Leaves only for what the operator approves.
- P8 and the dead-code question are A's to settle in the split.

Not reached by either slot: every predicate in the 33 gate scripts, the deploy predicates, per-test cause of red merges, hook cost per call, client fleet inventory beyond two repos.
