# Brief U5: review records + gate evidence (plan D9)

## 1. Goal

Implement plan D9: `P1Result` state + widths, schema, the gate's open-menu
evidence requirement, and both review doc updates.

## 2. Numbered acceptance criteria

1. `P1Result` gains `state: "default"|"menu-open"|"scrolled"|"anchor"|"header"`
   (old records without it parse as `"default"`) and `width` admits 390 and
   1024 alongside 360 and 1440; `site-review.schema.json` admits the same.
2. `verify-rendered-review.ts` halts `REVIEW_MENU_EVIDENCE_MISSING` naming the
   site when any affected site's review holds no `menu-open` P1 entry; peers
   are exempt; a `menu-open` fail entry still requires evidence.
3. Existing envelope merge, pair coverage and hash bindings behave exactly as
   before for reviews without new states; the gate suites listed in section 7
   stay green by extending the two fixture p1 builders (section 4) to emit
   `state`, never by weakening the halt or the old assertions.
4. `rendered-satellite-review.md` step 2 judges the new P1 states (menu-open
   controls + last link reachable; scrolled/anchor/header no-cover rules with
   open-menu-may-cover noted) and step 3 compares menu-open captures across
   peers for the chrome region citing the menu-open PNG.
5. `rendered-review-verify.md` documents the new states, widths and halt.
6. New asserts cover the state default, the new widths, and the gate halt
   (fail-first: gate green before the requirement exists is a bug).

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-review-records.ts` (`parseP1`,
   width check, evidence-on-fail rule)
- `.claude/skills/_shared/libraries/satellite-review-records.test.ts`
- `.claude/skills/_shared/libraries/site-review.schema.json` (P1 width enum)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`
   (freshness loop over affected sites where the evidence check lands)
- `.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Existing pattern to copy: the `SITE_REVIEW_MISSING` affected-only halt in
  the gate's review loop; the evidence check sits right beside it.

## 4. Change list and needed interfaces

Files:

- EDIT `_shared/libraries/satellite-review-records.ts`
- EDIT `_shared/libraries/site-review.schema.json`
- EDIT `_shared/libraries/satellite-review-records.test.ts`
- EDIT `test-audit-satellite-network/scripts/verify-rendered-review.ts`
- EDIT `test-audit-satellite-network/test/verify-rendered-review.test.ts`
- EDIT `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`
- EDIT `test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`
- EDIT `test-audit-satellite-network/test/run-fixtures.ts` (SCOPED: fixture p1
  builders only — map `capture.state` into emitted p1 entries where they map
  captures, and add one `state:"menu-open"` home entry at 390 to
  hand-written affected-site p1 arrays such as `stageReviewGapNetwork`)
- EDIT `workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts`
  (SCOPED: same p1 `state` mapping only)

Interface (binding; U4 capture and U7 e2e consume it):

```ts
P1Result { url_path: string; width: 360|390|1024|1440;
  state: "default"|"menu-open"|"scrolled"|"anchor"|"header";
  result: "pass"|"fail"; evidence: Evidence[] }
```

Gate check placement: inside the per-site review loop after freshness passes,
affected sites only: `review.p1.some(p => p.state === "menu-open")` else halt.
No P2 schema change; no envelope change (`assignment|chrome` only per the
plan's open limitation).

Chunks that must land first: none (U4's state names are copied above). Paths
this unit owns: the nine files above. Shared test resources: none. Consumed
output: none.

## 5. Do-not, reasons and exceptions

1. Do not widen the envelope repairs beyond `assignment|chrome`; planner-owned
   behaviour/menu are repaired by replan, not review. Exception: none.
2. Do not require evidence of peers or fail peers for missing menu-open;
   peers are comparison inputs. Exception: none.
3. Do not touch capture, page-measure, or the renderer; U2 and U4 own them.
   Exception: none.
4. Do not rewrite existing gate assertions or weaken the halt to fit fixtures;
   extend the two scoped fixture builders instead. Exception: none.
5. On any conflict between this brief and the plan or live code, return a
   mismatch naming the requirement, the actual code, and the smallest brief
   correction instead of changing scope or an interface. Exception: a revised
   brief from B authorizing the change.

Reasons restated: gate strictness grows by one check only, so existing
behaviour stays pinned by its tests; mismatches go back to B.

## 6. Ordered steps

1. Records + schema + tests for criterion 1 (state default + widths;
   red then green).
2. Gate check + test for criterion 2 (fail-first: review without menu-open
   passes before the check, halts after).
3. Existing review/gate suites green (criterion 3): update the two scoped
   fixture builders so affected-site fixture reviews carry a `menu-open` P1
   entry; every old halt assertion must still assert its original halt.
   Note `affectedSites` returns all configured sites when `update_cycles` is
   empty, so empty-cycle fixtures need the entry on every site.
4. Both doc edits (criteria 4-5), mirroring the implemented check exactly.
5. Section 7 command.

Advisory size: about 9 files, under 28 turns. Revision r1 (2026-09-29): added
the two scoped fixture files after the U5 mismatch proved the halt unprovable
without them; no criterion weakened.

## 7. Commands

Only this changed-test command (base supplied):

```bash
export AKROGON_BASE=e159f17eb62d5208b2faabed85d9dc70744f4c13
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted unit checks during development:

```bash
bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts
bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with both suites green and section 7 passing.
Paste command results. End-to-end gate proof belongs to U7.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
