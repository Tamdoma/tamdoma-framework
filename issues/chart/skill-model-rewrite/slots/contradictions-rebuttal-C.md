# Slot C rebuttal: K4 contradictions

Read 2026-10-05 at main `852bf22ef`: `contradictions-merged.md`, `contradictions-A.md`, `contradictions-B.md`. Disagreements only. `CM:<line>` is `contradictions-merged.md`. Other paths are under `.claude/` unless they start with `slots/`.

## 1. D1-D5

### D1 Delegation. No change, with one limit added.
- X1 The open point is which evidence tiers count as "evidence-backed". A put the veto-only line at code and tests (`slots/contradictions-A.md:19`). I put it at code, tests and consumers (`slots/contradictions-C.md` R1).
- X2 Strongest objection to my side: consumer evidence gets misread. A's first C10 evidence was a different field (`CM:25`). So a consumer cite is veto-only only when the second agent confirms it is the same field and the same value.
- X3 Strongest objection to A's line: B's F3 is consumer evidence and is as firm as code. The trust planner needs a sequence that the route produces after it (`slots/contradictions-B.md:24`). Sending rows like that to the operator one by one adds load without adding a choice.
- X4 "Contract file over example" (tier 4) is not veto-only. It is shown row by row. Agreement inside one skill is weak.

### D2 Unanswered no-evidence row. I change position to A and B: the affected work waits.
- X5 Reason: the lock says every contradiction found is fixed (`CHART.md`, Forks taken). My "open row" keeps one. A later fix also repeats the before-runs (`CM:32`).
- X6 Strongest objection to this side: operator answers become the critical path for every skill. Removed by scanning two or three skills ahead of the rewrite, so the list is waiting for the operator and not the other way round. Cites are re-checked by script at fix time (G3), which answers A's worry that an early list goes stale (`slots/contradictions-A.md:13`).

### D3 Test pins the wrong side. No change. One gap.
- X7 G8's path filter does not cover A's case. `skills/test-verify/test/spec-contracts.test.ts:40-46` replaces the sentence "both sections 3 and 4 carry" and expects a pass. If the rewrite rewords that sentence, the replace does nothing and the test still passes. No test file changed, so the filter is silent. Needed: each leaf greps its test files for quoted prose that occurs in the skill and adds those strings to the protected list (K3).

### D4 Wrong facts and dead text. No change for wrong facts. Tighter for dead text.
- X8 Strongest objection to my own side: "nothing reaches it" is hard to prove. The framework is rolled out to consumer projects (K11), and a project may still run a phase that the current blueprints dropped. So a dead-text row is never veto-only. It needs its own operator approval, like a wrong-side test pin.

### D5 T1. I disagree with the size of it.
- X9 It is not one row. Three consumers read an "IA page type" and none uses the form G10 picks for every value:
  - `skills/design-create-components/scripts/verify-local-business-coverage.ts:141-143`: `homepage`, `service-detail`.
  - `skills/dev-build-astro/subroutines/phases/page-assembly.md:131-136`: a column named "IA pageType" with `HOME` as a value (B TP1).
  - `skills/write-content/subroutines/prep/extract-unit-specs.md:602-620`: a column named "IA Page Type" with `homepage`, `about`, `service-*` (A A5).
- X10 Two of the three use `homepage`. That suggests a second concept, page kind, beside the composition class (`CUSTOM`, `SECONDARY`, TYPE). See Q1.
- X11 I still agree it does not block the pilot. G10 fixes what arch-create-ia writes. The IA checker reads only that.

## 2. Facts and agreed points

- Y1 `CM:11` N5 tags the "local contract never triggers" case as (C T1, B TP1). B's TP1 is a different case: `hooks/tests/page-assembly-fidelity-carrier.test.ts:61` and the page-assembly table. B also says it does not prove a wrong sentence is pinned (`slots/contradictions-B.md:65`).
- Y2 `CM:25` G10 says the lowercase names are write-content's `unit_type`. That is right for `service-page` and `location-page`. It leaves out the other column in the same table, "IA Page Type" (X9). A's point was partly right.
- Y3 N1, which count I trust. Neither alone. A read two large skills (420K and 254K) and got 5 per 100K. I read three mid-size skills (49K to 84K) and got 11 per 100K. arch-create-ia sits between: about 14 known items in 182K, near 8 per 100K. The rate falls as size grows, because large skills hold long reference libraries and one reader of 420K misses more. Applying 5 per 100K to the skills above 150K (about 3.5 MB with `_shared`) and 11 per 100K to the rest (about 1.7 MB) gives about 360. I change my range from 300-600 to 250-500.
- Y4 N2, which evidence share I trust. A's, for planning. On A's definition (code or test only) my sample gives 11 of 22, not two thirds. The split is by skill type: `test-verify` and `design-create-design-system` have verifier scripts and scored 4 of 6 and 6 of 8. `arch-create-wireframe` is prose and scored 1 of 8, the same as A's 8 of 36. Most of the surface is prose. So `CM:8` "100 to 200 no-evidence rows" is low. At 360 rows and A's share it is about 280 before consumer evidence and grouping. With consumer evidence counted (X1), about 150 to 250.
- Y5 `CM:9` N3 cost is from mid-size skills only. A 420K skill does not fit one careful read. Large skills need the scan split by route or folder, with a join step for conflicts across the parts.

## 3. Missing operator decisions

- Q1 Is "page type" one field or two? Either every consumer moves to the G10 form, or a second named field (page kind: `homepage`, `service-detail`) is defined and the three consumers in X9 read that. This decides T1, TP1 and the write-content table together.
- Q2 Where the veto-only line sits (X1 to X4): code and tests only, or also a confirmed same-field consumer. Recommended: also consumers.
- Q3 Prose anchors in tests (X7): protected text, or the test is rewritten in a fix commit so it no longer depends on a sentence. Recommended: protected now, hand the redesign to K3.

## 4. Result

Changes of position: D2 to A and B (affected work waits, scan runs ahead), count range down to 250-500, evidence share to A's, dead text needs its own approval. The decision that shapes the most rows is Q1: one page-type field or two.
