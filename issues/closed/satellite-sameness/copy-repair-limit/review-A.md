# Review A: copy-repair-limit

Base: `7ed70ac92`. Reviewed head: `639c5115e` (test `7408703e1`, fix `3ea8aab28`, doc-path fix `639c5115e`).

## Diff vs plan

- D1 honored: `COPY_ITEM_CODES`, `checkCopyRepairLimit`, `recordCopyRepairs`, both call sites, and the `isNetworkLedgerSchemaValid` import deleted. `updateNetworkLedger`, `networkLedgerPath`, `NetworkLedger` still used (lines 60, 72-73, 316, 1128). No other references to the limit survive (`grep` over `*.ts`/`*.md`/`*.json`: none).
- D2 honored: verify.md step 4 names the shared HALT Protocol round bound at `/.claude/skills/_shared/common-boilerplate.md#halt-protocol` — canonical absolute path matching `_template/SKILL.md` convention (fixed during review; see below).
- D3 honored: `ledger.schema.json` untouched; `CopyRepairRecord` kept, comment corrected to legacy inert shape.
- D4/D5 honored: obsolete two-arm limit test replaced by the inert-rows case; doc assertion added to `cross-site-copy-rule.test.ts`. Both prove against the real boundary.
- D6: re-verified, no other `copy_repairs` readers.

## Criterion check

1. Inert rows + new finding yields `paragraphs` repair — proven by the inert-rows case (`repairs.length === 2`, entry `site-1/page-01`, `kind: 'paragraphs'`, no `VERIFY_COPY_REPAIR_LIMIT` on stderr).
2. Fail verdict writes no rows — `site-2.copy_repairs` undefined, `site-1` row byte-equal after a findings run.
3. Legacy rows validate + reads succeed — `isNetworkLedgerSchemaValid(ledger)` true; `readNetworkLedger` ran inside the same green run.
4. verify.md clean — doc assertion green; sentence now names HALT Protocol bound with no mechanical cap.

## Tests vs acceptance criteria

- Planned tests ran through the named commands on the reviewed head: `check c123-inert-rows: 0` (71 pass), `check c4-verify-doc: 0` (5 pass) after the doc-path amendment. The earlier green ran on `3ea8aab28`; the doc-path edit touched only verify.md, which the c123 suite does not read, but c4 was rerun green on `639c5115e` anyway.
- Base red proofs recorded in plan.md and verified live during planning (limit halt; deliberate-break row upsert).
- `Test-Change` trailers present on `7408703e1` for both test files, accurately describing replacement and addition.
- No mocks of the unit under test; smallest real boundary (in-process script main on real fixture repos).

## Docs and areas

- Changed behavior is the deleted halt + writer; the describing doc (verify.md step 4) is updated in-diff. `satellite-ledger.ts` comment corrected. No `AREA.md` in the diff. No other doc names `VERIFY_COPY_REPAIR_LIMIT` (grep-verified).
- `akrogon verify` on `639c5115e`: `verify leaf 639c5115e0e87595cf6f8c118eb2b7cab6ad07ef: green` (all `checks`).

## Review-time change

- verify.md's HALT Protocol reference used the relative `_shared/common-boilerplate.md`; repo convention (`_template/SKILL.md`, ~20 sites) is `/.claude/skills/_shared/common-boilerplate.md#<anchor>`. Amended to `/.claude/skills/_shared/common-boilerplate.md#halt-protocol` in `639c5115e`; c4 re-ran green.

## Verdict

`ready` — no Fix findings, no Nits worth recording. The deletion is complete, bounded, and proven at the real boundary.
