# Brief-8: pairing fixtures (X3, X4)

## 1. Goal

Add the two pairing fixtures proving map-only pairing where final-segment matching failed (plan
criterion 5). Prerequisites landed: X1 runner plus all code. This unit owns the two new fixture dirs
below and nothing else.

## 2. Numbered acceptance criteria

- A1: `kit/fixtures/pass-nested-shared-final-segment/` reproduces the brief failure and passes:
  data files `src/data/pages/botox-claim-thank-you.json` and
  `src/data/pages/hydra-claim-thank-you.json` (distinct slugs sharing final segment `claim-thank-you`
  are impossible as filenames, so use nested families instead: `src/data/botox-filler/claim-thank-you.json`
  and `src/data/hydrafacial/claim-thank-you.json`) pair through `.page-bindings.json` to
  `dist/botox-filler/claim-thank-you/index.html` and `dist/hydrafacial/claim-thank-you/index.html`.
  Each data file carries one `blocks[]` paragraph rendered in its own dist page. `expected.json`:
  `status pass`, both `checked_routes`.
- A2: `kit/fixtures/pass-collection-dynamic-no-route-field/`: a collection data file
  `src/data/services/drain-cleaning.json` with NO top-level `route` field pairs through bindings to
  `dist/services/drain-cleaning/index.html` and passes. `expected.json`: `status pass`, checked route.
- A3: Fail-first proof: temporarily point one binding at the wrong data file (or delete one bindings
  entry), observe the fixture FAIL or halt with the named code, then restore. Paste the observed
  failure output in the report.
- A4: Full `bun <verify-fixtures.ts>` passes in this worktree (existing 4 plus the 2 new).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u8/.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/` (fixture layout to copy: bindings, data, dist, expected.json)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u8/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (runner contract; do not edit)
- Plan X3/X4: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: create exactly the two fixture dirs. No other edits.

Data files use the blocks shape from `pass-restored` (`meta` plus a section with `blocks[]` of
`{heading, content, shape: body-prose}`). Content strings must be at least 12 normalized chars
(prose floor; shorter paragraphs report SKIPPED, not pass). Dist HTML is minimal
`<html><body><main><p>…same sentence…</p></main></body></html>`. Bindings follow D3 (route, data_file,
template, sources). `expected.json` shape: `{"status": "pass", "checked_routes": [...]}`.

## 5. Do-not, reasons and exceptions

- Do not edit the runner, pairing, extraction, writer, or gate: landed contracts. Exception: a
  revised brief from B.
- Do not weaken the scenario (e.g. distinct final segments): the shared final segment IS the proof.
  Exception: a revised brief from B.
- Do not create X5-X7 fixtures: owned by the sibling unit.
- Restated: no landed-code edits (contract freeze), no weakened scenario without a revised brief
  (proof preservation), no sibling files (unit ownership).

## 6. Ordered steps

1. Read `pass-restored` in full. Create the X3 fixture with bindings, data, dist, expected.json (A1).
2. Create the X4 fixture (A2).
3. Fail-first: break one binding, run the script, capture the named failure, restore (A3).
4. Run the full fixture script (A4), then install plus section 7 commands.

Advisory size: 2 dirs (~10 files), under 12 turns.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u8`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts
bun run hooks:parity && bun run contracts:verify
```

The fixture script is this unit's targeted proof, not the full suite.

## 8. Done-when, evidence and report

Done when A1-A4 hold with pasted command results including the A3 failure output. Commit only the
two new fixture dirs on the detached worktree and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
