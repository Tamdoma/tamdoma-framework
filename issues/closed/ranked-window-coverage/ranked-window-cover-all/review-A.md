# Review A: ranked-window-cover-all

Blind initial review. Base `b4ed2738b1670cf716d98c28799923878d476b9b` (origin/main), reviewed head `a565da8da13ad2248cb2fedc4c9f981f94279c8b`. Diff: 4 files — `ranked-window.ts` (product), three test files. Verify receipt green on the reviewed head (`verify leaf a565da8da1...: green` in report.md, setup 0, cheap 0).

## Independent re-derivation of the rule against design Q1 1a

The product diff implements D1 exactly:

1. Fixed windows claim first and increment their `openingKey` count — design step 1/2. ✓
2. Unfixed pages iterate planned-first then non-planned, each in group order — design step 3. ✓
3. Pool: `candidates.filter(windowContains(candidate, clientRank, n) === page.planned)` — covering candidates for planned, non-covering for non-planned; empty pool falls back to all candidates — design step 4. ✓ Client absent (`clientRank` 0): planned pool empty → fallback, non-planned pool = all candidates; both converge on the same behavior the design's worked cases assume. ✓
4. Least-used pick: scan in `candidates` order, replace only on strictly lower count → ties resolve to earliest candidate in candidate order, matching "ties by the existing candidates order". Initialization from `search[0]` never skips a better later candidate. ✓
5. `coverWindow`, `fixedCovers`, `coverTarget`, three-step `find` chain all deleted; `openingKey` unchanged; header comments rewritten in both `ranked-window.ts` and `ranked-window.test.ts` — design steps 5-7. ✓

Independently re-derived expected values (candidate order descending printed end, then ascending start):

- n=11 rank 4 covering pool = s4l5, s3l5, s2l5, s1l5 in that order → three planned pages 4-8/3-7/2-6, matching the tests and criterion 1 exactly. ✓
- Rank-1 covering pool = only s1l5 (every covering window starts at 1; s2.. end before or start after rank 1) → all planned {1,5}, criterion 2 second half. ✓
- Fixed peer {4,5} at rank 4 (n=11): seeds count 1 on the s4 opening, so the least-used covering pick is s3l5 = 3-7 — criterion 3 exactly. ✓
- Client-absent case re-derived: unfixed order planned a, planned c, non-planned b, non-planned d; fallback picks in candidate order with count updates give a {4,5}, c {5,4}, b {6,3}, d {3,5} — matches the test's exact expectations. ✓
- Verify pre-change scenario: planned-first means top-b1 (planned) picks before non-planned top-a2 regardless of canonical order → top-a1 {1,5}, top-b1 {1,5}, top-a2 {4,5} — matches the rewritten expectations and criterion 5. ✓

## Criteria coverage

- C1: library `#1008 shape` case + prep `shape through runPrep` case (mid-rank clientName wiring), green on the reviewed head inside `check satellite-suite: 0` (1003 pass, 42 files, committed head) and `check rwlib-head: 0` (19/19). The prep run-check first executed pre-commit, but the suite run on the committed head re-covers it — the report's note is accurate.
- C2: N4 exact six-page sequence plus explicit count-spread assertion; N2 rank-1. ✓
- C3: N3 exact 3-7; REWRITE-2 fixedCovers suppression removal. ✓
- C4: N5 fixed returned unchanged (violation demo recorded), REWRITE-1 non-planned exact {4,5}/{5,4} (never covering while candidates exist, distinct), N6 absent client, REWRITE-4 reservation exact {5,4}. ✓
- C5: REWRITE-5 repair brief `{1,5}` plus finding text `expected start 1 length 5`, which is the literal `checkRankedList` detail format. ✓
- Red-first evidence: base runs recorded in plan.md with kept logs; temporary-edit violation demos for base-green cases all recorded with run-check logs and discarded before the test commit. Test commit precedes the product commit on the branch. Frozen content ids in state.yaml match HEAD's blobs (verified all three).

## Test judgments

- The rewrites cite their reason at each site (#1008, single-cover rule removed) — false expectations deleted with reason per standing design. ✓
- No test mocks the unit under test; all assertions are at the real boundary (library function, runPrep harness, runVerify harness). ✓
- Legacy-peer fixture: peer prints 4-8 (`<ol start="4">` detection verified live in the passing run), non-planned page takes {5,4} exactly because the peer's opening counts one use — the reservation proof the design asked to keep. The sibling `top-plan` holds the rank placement because a rank plan without `rank_topn_slug` is schema-invalid; this is recorded in plan.md Implementation notes and reaches the design's stated result. ✓
- No new machinery; `bun test` exists at base. No skipped/filtered/disabled planned test in the diff. ✓
- One imprecision noted and dismissed as cosmetic: REWRITE-2's title says "counts one use" while its body primarily proves cover-not-suppressed at rank 1, where only one covering candidate exists; counting is proven by N3. This is title wording, no behavioral consequence — not even a Nit under the realistic-source bar.

## Contract and consumer checks

- `assignRankedWindows`/`RankedPageInventory` signatures unchanged; both inventory builders (`prepare-briefs.ts`, `verify-network.ts`) untouched per design Q2 2a. ✓
- No other test in the repo pins non-planned overflow (D7 confirmed independently by grep; `assemble-page.test.ts` and `cross-site-copy-rule.test.ts` touch the field, not assignment). ✓
- No references to `coverWindow`/`coverTarget`/`fixedCovers` remain outside the diff. ✓
- Repeated windows across pages: accepted by signpost 2a/design; consumers (`assemble-page`, `checkRankedList`, repair synthesis) are per-page and window-value-agnostic. Ranked-row cross-site copy is excluded as data by the row-data rule. No defect.
- Non-planned distinctness vs covering openings: a covering window can only collide with a non-covering one if the latter is printed-clamped into coverage, which cannot happen at rank 1 since covering requires start 1 and non-covering candidates start at 2+. REWRITE-1's `Set(openings).size === 3` correctly pins the intended sharing. ✓

## Docs

Changed behavior is the window-assignment rule. The only doc surface carrying ranked-window text is `write-satellite-content/subroutines/targeted/page-kind-topn_list.md`, which describes the brief-side writing contract (covering vs excluding window branches) and stays correct for stored windows under signpost 5a — unchanged by design. No SKILL.md, kit doc, AREA.md, or docs/ page names the assignment rule (grep verified). No documented behavior changed beyond what the tests pin.

## Verification evidence

- `akrogon verify` on the reviewed head: green receipt (setup 0, cheap 0).
- No red checks, no known-red judgment needed, no paid runs, no grants involved.
- Report accuracy: the report records both refreshes with prior/new base and head; I verified the upstream inter-base diff touches nothing in the owned areas.

## Findings

No Fix. No Nit.

## Verdict

ready
