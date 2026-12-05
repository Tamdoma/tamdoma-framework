# Plan: ranked-window-cover-all

Slot A synthesis from `brief.md` and `design.md` (both read 2026-12-03). Free leaf: no live or paid operation, no outside write, no credential. `akrogon status` shows no `Missing:` line. Base red reproduction already exists (charting probe in `forks/cover-rule.md` ## Findings: prep over the #1008 shape yields 4-8, 7-11, 8-11 on the base).

## Read-first

- `brief.md`, `design.md`, `issues/chart/ranked-window-coverage/forks/cover-rule.md` (worked cases, charting base-green and base-red proofs)
- `.claude/skills/_shared/libraries/ranked-window.ts` — the product file, sole implementation surface
- `.claude/skills/_shared/libraries/ranked-window.test.ts` — library pins; `page()` gains `clientName`
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` `describe('ranked window assignment')` at :2682 — helpers `makeRepo`, `writeConfig`, `writeLedger`, `writeSite`, `writeRankLinkPlan`, `writePools`, `writeDossier`, `runPrep`, `expectOk`, `readBrief`, `opening`
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` :7686 — the pre-change network test inside `describe('legacy ranked windows')`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` :823-878 — prep inventory builder (not changed, Q2)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` :525-560 `rankedInventory`, :2550 — verify builder and call site (not changed, Q2)

## Decisions

- **D1 — the rule (locked, design Q1 1a verbatim).** In `assignRankedWindows`, per order group: (1) fixed windows stay and each counts one use of its `openingKey`; (2) `usedOpenings` becomes a use count per `openingKey`; (3) unfixed pages are taken planned first, then non-planned, each in group order — a stated preference, not a correctness guard; (4) every unfixed page takes the least-used opening in its pool, ties by the existing `candidates` order; a planned page's pool is the candidates containing the client's rank, a non-planned page's pool is the candidates not containing it, an empty pool falls back to all candidates; (5) `coverWindow`, `fixedCovers`, `coverTarget` and the three-step `find` chain are deleted; (6) `openingKey` unchanged; (7) header comments in `ranked-window.ts` and `ranked-window.test.ts` describe this rule. Cost accepted: n=11 rank 11 first cover becomes 7-11; stored windows never move (5a).
- **D2 — implementation shape.** One pass over `[...planned, ...nonPlanned]`: per page compute its pool, pick the candidate with the lowest count for its `openingKey` scanning in `candidates` order (ties resolve to earliest), increment. Fixed pass first, unchanged in effect. No new exported or unexported helper beyond what replaces the deleted ones; the function stays free of file reads. Signatures of `assignRankedWindows` and `RankedPageInventory` unchanged.
- **D3 — no other product change.** Both inventory builders stay as they are (design Q2 2a). The writer instruction `subroutines/targeted/page-kind-topn_list.md` covering/excluding branches stay (5a). No `link-rank-windows.json` assertion (design Q3).
- **D4 — proof boundary.** Library cases at the library boundary; prep wiring at the `runPrep` harness; verify repair-brief synthesis at the `runVerify` harness. Proof command per criterion is a filtered `bun test -t` on the owning file (same tests and cases the design's `bun run test:satellite-content` runs, narrowed only in selection); the whole-suite run closes implement. `bun test` exists at AKROGON_BASE; no new proof machinery.
- **D5 — test-first sequence.** Rewritten and new tests are written and committed on the leaf branch in this planning pass before any product code. Tests committed red where the base violates the criterion (the bug-fix red-first). `Test-Change` trailers on every commit touching a test file (implement-issue trailer rule).
- **D6 — condition cases.** The conditions in the done-criteria that D1 can break and their cases: see the per-criterion blocks below. Cases red on base already demonstrate the violation the base commits; for cases green on base the violation is shown red by a temporary edit to the library during planning, discarded before the test commit, output recorded beside the condition.
- **D7 — `Open for the plan` answered.** No other test pins non-planned overflow: `grep` of all `*.test.ts` finds `ranked_window`/`assignRankedWindows` only in the three owned test files plus `assemble-page.test.ts` (brief-field plumbing, not assignment) and `cross-site-copy-rule.test.ts` (instruction-text pins, not assignment). Confirmed; nothing else to change.
- **D8 — exact expected windows** (scratch simulation of D1, verified against the fork's worked cases; candidate order is descending printed end then ascending start):

| scenario | assignment |
|---|---|
| n=11 rank 4, three planned in canonical order | 4-8, 3-7, 2-6 |
| n=8 rank 1, three planned | 1-5, 1-5, 1-5 |
| n=11 rank 4, fixed peer 4-8 + one planned | peer 4-8 (fixed), planned 3-7 |
| n=11 rank 4, six planned | 4-8, 3-7, 2-6, 1-5, 4-8, 3-7 (counts differ by at most one) |
| n=8 rank 1, fixed-excluding planned {4,3} + one unfixed planned | {4,3} kept, unfixed {1,5} |
| n=8 client absent, planned/non-planned/planned/non-planned | 4-8, 6-8, 5-8, 3-7 (valid, distinct, none covers) |
| n=8 rank 1, lib rewrite scenario a1,c1,d1 planned + b,e non-planned | a1 {1,5}, b {4,5}, c1 {1,5}, d1 {1,5}, e {5,4} |
| n=8 rank 1, prep rewrite scenario a1,a2,b1,c1,c2 | a1 {1,5}, a2 {4,5}, b1 {1,5}, c1 {1,5}, c2 {5,4} |
| n=8 legacy peer printing 4-8, one non-planned page | peer reserved; non-planned {5,4} |
| n=8 verify pre-change a1 planned, a2, b1 planned | a1 {1,5}, a2 {4,5}, b1 {1,5} |

## Interfaces

- `assignRankedWindows(pages: RankedPageInventory[]): Map<string, RankedWindow>` — unchanged signature.
- `RankedPageInventory` — unchanged; `clientName?` already present. Test helper `page()` gains optional `clientName`.
- Consumers unchanged: `prepare-briefs.ts` :853, `verify-network.ts` :2550 call the same signature.

## Checklist (waves)

Every product change is one file; the test files are written in this planning pass. Units share the wave rule: one unit total.

### Wave 1 — U1 (sole unit; run is serial-solo)

Owned paths:
- `.claude/skills/_shared/libraries/ranked-window.ts` — implement D1/D2, rewrite the header comment.

Already committed at planning (red-first, not owned by U1):
- `.claude/skills/_shared/libraries/ranked-window.test.ts`
- `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`

U1 work: implement D1, run every planned criterion command green, run `bun run test:satellite-content` green, no other edits.

### Docs checklist

`page-kind-topn_list.md` keeps both window branches by design (5a); no SKILL.md, kit doc, or other doc names the assignment rule (`grep` over `.claude/skills/write-satellite-content/{SKILL.md,kit,subroutines}`, `docs/`, `.claude/README.md`, `.claude/skills/AREA.md` finds ranked-window text only in `page-kind-topn_list.md`, which describes the brief-side contract, not assignment). **No doc is affected.**

## Test plan (written this pass)

### `ranked-window.test.ts`

Helper: `page()` gains optional `clientName` passed through to `clientName`; local `ORDER11` with `Client Co` at index 3.

1. **REWRITE-1** — rewrite of `distinct openings across pages sharing an order, one covering planned page` → name `planned pages share the client's cover; non-planned pages take distinct non-covering openings`. Reason (comment at the rewrite): the old expectation pinned the single-cover rule removed under #1008. Asserts exact: top-a {1,5}, top-b {4,5}, top-c {1,5}, top-d {1,5}, top-e {5,4}; every window valid (printed 3-5 inside the order). Base: red.
2. **REWRITE-2** — rewrite of the fixed-peer half of `fixed windows are preserved and occupy their openings` → `a fixed peer covering the client counts one use: planned pages still cover`. Reason: `fixedCovers` suppression removed under #1008. Fixed peer {1,3} + one planned page, client rank 1 → planned {1,5} exact. Base: red. The first half (fixed preserved, openings avoided) stays unchanged and green.
3. **N1** `#1008 shape: every planned page covers rank 4 with a distinct opening` — n=11 rank 4, three planned → exact 4-8, 3-7, 2-6 in group order. Base: red.
4. **N2** `a rank-1 client gives every planned page the one start-1 window` — three planned → all {1,5}. Base: red.
5. **N3** `a fixed covering peer counts its opening; planned pages still cover` — n=11 rank 4, fixed peer {4,5} + one planned → planned {3,7} exact. Base: red.
6. **N4** `more planned pages than covering openings spread repeats evenly` — n=11 rank 4, six planned → exact 4-8, 3-7, 2-6, 1-5, 4-8, 3-7 and use counts of the covering openings differ by at most one (exactness implies it; asserted both). Base: red.
7. **N5** `a planned page's fixed window is returned unchanged even when it excludes the client` — fixed {4,3} on a planned page + one unfixed planned, rank 1 → fixed row exact {4,3}; unfixed exact {1,5}. Base: green. Violation demo: temporary edit dropping the fixed-assignment early write (fixed windows re-picked) turns it red.
8. **N6** `a client absent from the order: valid distinct windows, none covers` — `clientName: 'Ghost Co'`, pages planned/non-planned/planned/non-planned → exact 4-8, 6-8, 5-8, 3-7; every window inside the order; no window "covers" rank 0 (structurally vacuous; the case's real weight is the empty-pool fallback producing valid distinct windows). Base: red — the planned-first ordering swaps two windows against today (recorded in Run records). Violation demo: temporary edit hardcoding the client lookup to `order[0]` turns it red for the client-absent violation class specifically.

### `prepare-briefs.test.ts` (`describe('ranked window assignment')`, header comment rewritten)

9. **REWRITE-3** — rewrite of `distinct openings, one covering planned window, non-topn briefs carry no window` → `planned briefs cover the client's rank; non-planned openings stay distinct; non-topn briefs carry no window`. Reason: single-cover pinning removed under #1008. Same fixture; asserts per brief: planned (top-a1, top-b1, top-c1) windows each contain rank 1; non-planned (top-a2, top-c2) windows valid, non-covering, openings distinct from each other; `cmp-1` carries no `ranked_window`; brief schema valid; providers dossier byte-identical. Base: red.
10. **REWRITE-4** — rewrite of `a legacy peer reserves its printed opening without a recorded window` (name kept). Reason: the original pinned `fixedCovers` suppression (a planned page pushed off the client's cover). The reservation proof is kept with a non-planned page per the design: peer `site-4/top-peer` prints ranks 4-8 (body `4. Delta Air … 8. Hale Air`), `top-open` non-planned (the rank placement sits on a sibling page `top-plan`; see Implementation notes). Asserts `top-open` window exact {5,4} — the least-used non-covering opening once the peer's 4-8 opening counts one use — peer file byte-identical, no brief written for the peer. Base: green. Violation demo: temporary edit dropping fixed windows from `usedOpenings` turns it red (reservation lost → {4,5}).
11. **N7** `#1008 shape through runPrep: every planned brief's window contains rank 4 with distinct openings` — `writeDossier` with an 11-provider order (client `Client Co` at rank 4), three rank sites `site-1/2/3` in Tucson, one planned topn page each (`top-a1`, `top-b1`, `top-c1` as linked slugs). Asserts per planned brief: `ranked_window` contains rank 4, the three openings distinct, exact windows 4-8/3-7/2-6 in canonical site order (same derivation as the library, group order is canonical config order), brief schema valid. Base: red (charting probe: 4-8, 7-11, 8-11).

### `verify-network.test.ts`

12. **REWRITE-5** — `a pre-change network is checked against the network-wide assignment and its repair briefs carry windows`: `site-2/top-b1` expectations change to `{start: 1, length: 5}` in the synthesized repair brief, and the mismatch-finding assertions for `top-b1` change to `'expected start 1 length 5'` (the detail text `checkRankedList` emits); the comment above the assignment expectations rewritten to describe cover-all. `top-a1` {1,5} and `top-a2` {4,5} expectations are unchanged (same values under the new rule). Base: red.

## Criterion proofs

Each criterion's proof command is one `akrogon run-check` invocation of the owning test through `bun test -t`. State before: base windows exclude the client on all but one planned page (charting probe) / fixed peers suppress covers. State after: the values of D8. Product failure caught: the #1008 regression — a planned page's printed window excluding the client, pushing the branded link into methodology prose. Size: seconds. Rerun trigger: any change to `ranked-window.ts`, the inventory builders, or the brief/repair-brief writers.

### C1 — three unfixed planned pages, order of 11, client rank 4: covering windows 4-8, 3-7, 2-6, distinct openings (A,B,C)

- Tests: N1 (library), N7 (prep through `runPrep`, covers the `clientName` wiring a rank-1 client would mask).
- Commands: `akrogon run-check --name c1-lib -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts -t 'the #1008 shape'` and `akrogon run-check --name c1-prep -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'shape through runPrep'`.
- Condition check: "the three assigned windows each contain rank 4 and have three distinct openings" — D1 can break it by picking the wrong pool or ignoring counts; case N1/N7 exact values; shown red on base (no temporary edit: the base commits the violation).

### C2 — more planned pages than covering openings: all cover, use counts differ by at most one; rank-1 client: all 1-5 (A,B)

- Tests: N4, N2.
- Commands: `akrogon run-check --name c2a -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts -t 'spread repeats evenly'` and `akrogon run-check --name c2b -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts -t 'start-1 window'`.
- Condition check: the spread bound — D1 can break it by stacking repeats on one opening; N4's exact sequence plus the explicit count-difference assertion; shown red on base.

### C3 — a fixed covering window no longer blocks covers; a free covering opening the fixed window does not use is taken (order of 11, peer on 4-8, rank 4 → 3-7) (A,B)

- Tests: N3, REWRITE-2.
- Commands: `akrogon run-check --name c3a -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts -t 'free covering opening'` and `akrogon run-check --name c3b -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts -t 'counts one use'`.
- Condition check: "while a covering opening the fixed window does not use is free, it takes that one" — D1 can break it by not seeding counts from fixed windows (planned page takes 4-8) or by treating fixed as an exclusion (planned page skips a free opening); N3 exact {3,7}; shown red on base.

### C4 — fixed windows returned unchanged; non-planned never covering while a non-covering candidate exists, distinct while unused remain; client absent: valid windows, none covers, distinct (no letter — invariant preservation)

- Tests: N5, REWRITE-1, REWRITE-4, N6, REWRITE-3.
- Commands: `akrogon run-check --name c4a -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts -t 'non-planned pages take distinct'`, `akrogon run-check --name c4b -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts -t 'returned unchanged'`, `akrogon run-check --name c4c -- bun test ./.claude/skills/_shared/libraries/ranked-window.test.ts -t 'client absent'`, `akrogon run-check --name c4d -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'planned briefs cover'` and `akrogon run-check --name c4e -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'legacy peer reserves'`.
- Condition checks:
  - K1 fixed returned unchanged — N5; green on base; violation demo by temporary edit (recorded below).
  - K2 non-planned never covering while a non-covering candidate exists — REWRITE-1/REWRITE-3 exact non-planned windows {4,5}/{5,4}; the base-red output demonstrates failure but not this specific violation, so the violation is shown by a temporary edit making the non-planned pick covering (recorded below).
  - K3 non-planned distinct while unused remain — same cases, same demo.
  - K4 client absent → valid, distinct, none covers — N6; red on base through the planned-first window swap, and the client-absent violation class is shown by the temporary edit hardcoding the client lookup (recorded below).

### C5 — verify-network on a pre-change network: brief-less planned page, client rank 1 of 8, second planned page → repair brief and finding carry {start: 1, length: 5} (A,B,C)

- Test: REWRITE-5.
- Command: `akrogon run-check --name c5 -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'pre-change network'`.
- Condition check: the synthesized repair brief and the finding both carry the new assignment — D1 reaches it through `rankedInventory`/`assignRankedWindows`; exact value assertion; shown red on base.

## Proof-command note

The design's proof command `bun run test:satellite-content` is the suite-level evidence run at implement end; per-criterion commands above are the same runner narrowed by `-t` to the tests that observe each criterion. Both run the identical assertions; a deliberate break (restoring single-cover) turns the #1008-shape cases red under either form.

## Deliberate break (standing design)

Restoring the single-cover rule turns N1, N2, N3, N4, N7, REWRITE-1/2/3/5 red. This is demonstrated structurally by the base itself: the base IS the single-cover rule, and the base run of each case is recorded red beside its criterion below.

## Run records

Test commit: `270b204cfb` on the leaf branch (before any product code). The library product file is byte-identical to the base throughout this pass (`git status` clean for it after every discarded edit).

### Base runs of the planned tests

- `check rwlib-base: 1 implementation/check-rwlib-base-1796298198853-1257780.log` — full library file on base: 12 pass, 7 fail. Red: REWRITE-1, REWRITE-2, N1, N2, N3, N4, N6. Green as predicted: N5 (fixed returned unchanged), plus the unchanged guards (short order, groups, determinism, fixed-preserved first half, all `checkRankedList`).
  - Correction to the plan's prediction: N6 (client absent) is red on base, not green — the planned-first ordering swaps the non-planned `top-b` (4-8 on base, 6-8 expected) and planned `top-c` windows against today. This was anticipated in the fork findings (client-absent swaps windows against today), and the case asserts the new rule's values, which is its purpose.
  - N1 base excerpt: `site-2/top-b1` expected `{start: 3, length: 5}`, received `{start: 7, length: 5}` — the single-cover defect.
- `check prep-rw3: 1 implementation/check-prep-rw3-1796298211391-1258320.log` — REWRITE-3 red on base: planned briefs `site-2/top-b1`/`site-3/top-c1` do not cover rank 1.
- `check prep-n7: 1 implementation/check-prep-n7-1796298252390-1259837.log` — N7 red on base: `ranked_window site-2/top-b1` expected `{start: 3, length: 5}`, received `{start: 7, length: 5}`, reproducing #1008 through prep.
- `check verify-rw5: 1 implementation/check-verify-rw5-1796298261188-1260426.log` — REWRITE-5 red on base: `site-2/top-b1` carries the old `{start: 5, length: 4}` assignment.
- `check prep-rw4-b: 0 implementation/check-prep-rw4-b-1796298252386-1259836.log` — REWRITE-4 green on base (preservation case: the base also reserves fixed openings).
- `check prep-peerkeep: 0 implementation/check-prep-peerkeep-1796298317640-1265625.log` — the unchanged neighboring guard "a peer site keeps its written window" passes on base with the edited file present (compile sanity).
- `check prep-rw4: 1 implementation/check-prep-rw4-1796298211329-1258322.log` — discarded first formulation: a rank-placement link plan without `rank_topn_slug` is schema-invalid (`LINK_PLAN_INVALID`), so the non-planned variant uses a sibling page holding the rank placement instead (see Implementation notes).

### Violation demos (temporary edits, all discarded before the test commit)

- K1 (fixed windows returned unchanged) — edit: dropped the fixed-window `assigned.set` early write so fixed rows are never returned as-is. `check k1-violation: 1 implementation/check-k1-violation-1796298281641-1260962.log` — N5 red.
- K2/K3 (non-planned never covering while a non-covering candidate exists; distinct while unused remain) — edit: inverted the non-covering preference so non-planned pages prefer covering windows. `check k2-violation: 1 implementation/check-k2-violation-1796298296843-1261458.log` — REWRITE-1 red. Note: REWRITE-1 is already red on base for cover-violation; the demo isolates the non-planned assertion class in a filtered run.
- K5/reservation (fixed openings count one use) — edit: dropped fixed windows from `usedOpenings`. `check k5-violation: 1 implementation/check-k5-violation-1796298304147-1261773.log` — REWRITE-4 red (reservation lost).
- K4 (client absent → valid distinct windows, no covers) — edit: hardcoded the client lookup to `order[0]` so an absent client is treated as rank 1. `check k4-violation: 1 implementation/check-k4-violation-1796298310556-1265349.log` — N6 red.

The spread bound (criterion 2), the cover-all conditions (criteria 1-3) and the C5 assignment need no demo edit: the base itself commits those violations, and the red base outputs above are recorded beside their criteria.

## Implementation notes

- 2026-12-03 (planning): the `Open for the plan` question is answered in D7 — no other test pins non-planned overflow.
- 2026-12-03 (planning): REWRITE-4's non-planned variant — the design's "non-planned or mid-rank page" — uses a second topn page (`top-plan`) as the rank-placement slug because a `site_placement: 'rank'` link plan without `rank_topn_slug` is schema-invalid; the asserted page `top-open` is non-planned. The design's means (dropping the rank placement entirely) is not expressible in a valid fixture; the replacement reaches the same result, a non-planned topn page in the affected site.

## Final proof (implement end)

`bun run test:satellite-content` — the design's suite-level proof command — green, plus the per-criterion filtered commands of the criterion blocks. No paid or live run anywhere in this leaf; no recording, no model-choice criterion.
