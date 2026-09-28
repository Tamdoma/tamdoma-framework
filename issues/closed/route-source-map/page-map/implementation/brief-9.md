# Brief-9: extraction + halt fixtures (X5, X6, X7)

## 1. Goal

Add the fixtures proving the `content`-reference skip, SECONDARY archetype census, and the missing-map
halt (plan criterion 4, 5, 3). Prerequisites landed: X1 runner plus all code. This unit owns the three
new fixture dirs below and nothing else.

## 2. Numbered acceptance criteria

- A1: `kit/fixtures/pass-content-reference/`: a data file whose block holds
  `{content: "treatmentList", treatmentList: {blocks: [{content: "<real sentence>",
  shape: "body-prose"}]}}` pairs through bindings and passes: the literal `treatmentList` is not
  reported missing and the real sentence is found in dist. `expected.json`: `status pass`, checked route.
- A2: `kit/fixtures/pass-secondary-archetypes/`: data files `src/data/pages/form-error.json`,
  `src/data/pages/404.json`, `src/data/pages/thank-you.json` with flat prose keys (no `blocks[]`;
  use `eyebrow`/`title`/`lead`/`heading`/`body` with realistic sentences over the 12-char prose floor)
  pair through bindings to `dist/form-error/index.html`, `dist/404.html`, `dist/thank-you/index.html`
  rendering those sentences, and pass. `expected.json`: `status pass`, all three checked routes
  (note: `404.html` derives route `/404.html`; the map entry route must match through normalization).
- A3: `kit/fixtures/halt-missing-page-map/`: data plus dist with NO `.page-bindings.json` halts with
  `halt_code MISSING_PAGE_MAP` in `expected.json` (`{"status": "halt", "halt_code": "MISSING_PAGE_MAP"}`).
- A4: Fail-first proof for A1: render dist WITHOUT the real sentence, observe FAIL naming the route
  with `missing_count` 1, then restore. Paste the observed failure output.
- A5: Full `bun <verify-fixtures.ts>` passes in this worktree (existing 4 plus the 3 new).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u9/.claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/` (layout to copy)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u9/.claude/skills/dev-build-astro/test/mpa-navigation/src/data/pages/form-error.json` (archetype data shape example)
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u9/.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (halt-fixture contract; do not edit)
- Plan X5/X6/X7: `/home/ivan/Work/infra/tamdoma/framework/issues/open/route-source-map/page-map/plan.md`
- This skill folder's `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files: create exactly the three fixture dirs. No other edits.

Copy the A2 prose-key sentences verbatim into dist `<p>` elements (matcher needs the normalized text
present). For `dist/404.html`, entry route `/404` normalizes equal to derived `/404.html` (D4 strips
`.html`); bindings `data_file` points at `src/data/pages/404.json`. Halt fixture needs only
`project/src/data`, `project/dist`, and `expected.json` (mirror `halt-missing-src-data` minus the
missing-data part: here data EXISTS, bindings do not).

## 5. Do-not, reasons and exceptions

- Do not edit the runner, pairing, extraction, writer, or gate: landed contracts. Exception: a
  revised brief from B.
- Do not add `blocks[]` to the A2 data files: flat prose keys ARE the proof. Exception: a revised
  brief from B.
- Do not create X3-X4 fixtures: owned by the sibling unit.
- Restated: no landed-code edits (contract freeze), no weakened scenario without a revised brief
  (proof preservation), no sibling files (unit ownership).

## 6. Ordered steps

1. Read `pass-restored` and the mpa form-error example in full. Create the X5 fixture (A1).
2. Create the X6 fixture (A2) and the X7 halt fixture (A3).
3. Fail-first for A1: break dist, capture FAIL output, restore (A4).
4. Run the full fixture script (A5), then install plus section 7 commands.

Advisory size: 3 dirs (~14 files), under 14 turns.

## 7. Commands

Run in the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/page-map-u9`:

```bash
bun install
export AKROGON_BASE=807730e90727a6c2323243255d8ee2e5d9ad4891
bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts
bun run hooks:parity && bun run contracts:verify
```

The fixture script is this unit's targeted proof, not the full suite.

## 8. Done-when, evidence and report

Done when A1-A5 hold with pasted command results including the A4 failure output. Commit only the
three new fixture dirs on the detached worktree and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
