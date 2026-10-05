# Slot C rebuttal: K3 protected text

Read 2026-10-05 at main `852bf22ef`: `protected-merged.md`, `protected-A.md`, `protected-B.md`. Disagreements only. `PM:<line>` is `protected-merged.md`. Other paths are under `.claude/`.

## 1. D1-D7

### D1 Which silent readers are fixed first. I change: two, not three.
- X1 I drop `check-batch-reads`. It reads frontmatter (`skills/_shared/scripts/check-batch-reads.ts:43-50`). My own rule says the frontmatter rule (D2) closes frontmatter readers. I broke that rule in my first file.
- X2 Kept: `render-ready-core.ts:56-77` and the lane-verb skip at `hooks/scripts/scan-skill-shape.ts:594-595`. Both read body prose. Nothing else fails when their text changes.
- X3 Test for the list: fix a reader first only when it reads body text and no other loud reader covers the same span. SKILL.md frontmatter has a loud second reader (`workflow/scripts/contracts-verify.ts:290-294`). So `skill-registry` and `context-build` (B F3, F4) do not pass the test.
- X4 Strongest objection to my side: a reader left silent is guarded only by the register, and an agent builds the register. Removed by the remove-and-run proof (D4), which marks every silent row by script, and by the reader snapshot, which runs the real reader at base and head.
- X5 Against A's "all": making readers loud does not shrink the register. Readers of model output (`skills/_shared/libraries/meta-slice/meta-mapping.js:63-68`) run in consumer projects, not in this repo's tests. Size tests and nearby-word rules have no marker to make loud.
- X6 B's `subroutine-registry` case is real. Subroutine frontmatter has no loud second reader (`contracts-verify.ts:1073-1076` prints warnings only). It is closed by D2 only if D2 covers every markdown file's frontmatter, not only SKILL.md. See Q1.

### D2 Frontmatter byte-stable as a whole block. Keep, with a cost I did not state.
- X7 Strongest objection: size. Frontmatter is 671,493 of 5,382,807 characters in skill markdown, 12.5%. In SKILL.md files it is 24.7%. About 217,000 of it is input `description:` prose. With the block frozen, the rest must shrink 23% to 34% to reach the 20-30% target.
- X8 Why I still keep it: scope lock 3a makes parsed text byte-stable. B's "only consumed fields" needs a reader trace per field and a YAML compare, and B names that pitfall itself (`slots/protected-B.md:51`). One hash has no such failure.
- X9 How the objection is removed: frontmatter prose can still change, in a fix commit before the base, with the readers run. It cannot change inside a rewrite commit. If the target is then missed, the input `description:` values are the first place to open. See Q1.

### D3 Register size. Keep full.
- X10 Strongest objection (A): a full register is large and built by judgement. Removed: most rows are whole-class rules written once (frontmatter, fenced blocks, marker comments, kit templates). The literal rows come from a script, not from judgement.
- X11 A's small register depends on "all tests pass". That fails in two known ways. Report-only findings exit 0 (`hooks/scripts/scan-skill-shape.ts:142-153`). Template parsers have tests that build their own copy of the format (`skills/test-verify/test/meta-content-coverage.test.ts:58-69`), so the test stays green when the skill template changes.

### D4 Extra checks. Keep, and B's selector point is the same thing.
- X12 B wants the checker to read the same first marker the reader reads. The snapshot does that by construction, because it calls the reader's own function. One mechanism serves both. A separate selector per reader, written again inside the checker, can drift from the reader.
- X13 Strongest objection: cost of remove-and-run on about 210 rows. Removed: each row runs only its own reader command, once, at list time.

### D5 Proof rule for the vacuous-test leaf. I change to B.
- X14 B's four parts are right and mine was one of them. The old test passes the counterexample, so K4's "old test fails" step cannot be met (`slots/protected-B.md:79-81`). The count check stays.

### D6 Size-sensitive tests. Keep.
- X15 Strongest objection: a fixed-size fixture no longer proves the real write-batch context fits. Removed: the real fit is tested elsewhere and stays. `hooks/tests/context-paging-walk.test.ts:162-178` builds every real context and requires it to fit the page count.
- X16 The risk is conditional. I did not measure how far write-batch must shrink before `slot-render-fit.test.ts:52` throws. The leaf is cheap and removes the question.

### D7 Broken-today tests. Keep, under B's rule from D5.
- X17 `verify-spec-contracts.ts:142` and `test-satellite-network-blueprint.ts:609` fit B's rule: the old check passes a counterexample. `run-fixture.ts:105` may be by design. See Q4.

## 2. Facts and agreed points

- Y1 `slots/protected-B.md:65` says `scan-skill-shape.ts:422-428` "explicitly rejects" a missing catalog. It records a `catalog_presence` finding, and that kind is report-only (`:144`). It counts as a regression only when the tracker row says `migrated` (`:674`). For other skills the scan exits 0. So my Q7 stands, and it is another case for the full-output compare.
- Y2 `PM:9` lists `check-batch-reads.ts:39-51` among silent readers with no qualifier. It is silent, but it is a frontmatter reader (X1). It should sit with the D2 group.
- Y3 `PM:22` G5 says a silent reader's "whole consumed span" is protected until its fix lands. Agreed, and the span should stay protected after the fix too. A loud reader on a missing marker still passes a reworded cell (`slots/protected-A.md:21`).
- Y4 `PM:23` G6 and `PM:21` G4 together leave a gap. The anchor row is dropped once the test has its anchor check. That drop is a register edit, so it needs the fix commit G4 asks for. State it, or the rows stay frozen for good.

## 3. Missing operator decisions

- Q1 Frontmatter rule scope (D2). Whole block in every markdown file, at a cost of 12.5% of the characters frozen. Or structure frozen and input `description:` prose open. Recommended: whole block, every file. Open the input descriptions only if the pilot misses the target.
- Q2 Does a new report-only finding at head fail the rewrite (`PM:14` N8)? Recommended: yes. Any difference in full scanner output fails.
- Q3 Merging, splitting or renaming skill files (`PM:40`). Tests count 93 skills and 88 subroutine entries. Recommended: not allowed in rewrite commits. A file move is a fix commit with its tests.
- Q4 Is `write-satellite-publish-cadence/test/run-fixture.ts` meant to pin the five prompt templates? It regenerates before it checks (`:105`), and four of five tracked canned files do not match today. Recommended: the pin is the workflow test (`workflow/scripts/fixtures/satellite-update-replay/fixtures-verify.test.ts:75-78`), and the stale tracked files are a K4 row.
- Q5 The ten generated `meta-batch-slot` skills (`PM:42`): rewritten through the generator, or out of scope. Recommended: out of scope. They are thin wrappers and the test compares them byte for byte with the generator output (`hooks/tests/skill-effort-pins.test.ts:233`).

## 4. Result

Changes of position: D1 down to two reader fixes, D5 to B's four-part proof. The decision that moves the most characters is Q1: a frozen frontmatter block is 12.5% of skill markdown, and the pilot result should decide whether its input descriptions are opened.
