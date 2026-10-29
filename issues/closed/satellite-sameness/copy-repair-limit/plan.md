# Plan: copy-repair-limit

Remove the per-page lifetime copy-repair limit from content-verify. The ledger `copy_repairs` field stays optional so legacy ledgers validate; churn protection becomes the prose round bound in `_shared/common-boilerplate.md` HALT Protocol.

## Decisions

- D1: In `verify-network.ts` delete `COPY_ITEM_CODES`, `checkCopyRepairLimit`, `recordCopyRepairs`, and both call sites (the limit check inside the copy-evidence block, the record call after emit). Drop the now-unused `isNetworkLedgerSchemaValid` import; `updateNetworkLedger` and `networkLedgerPath` stay (still used at lines ~60, ~1129).
- D2: In `verify.md` step 4, replace the `VERIFY_COPY_REPAIR_LIMIT` sentence with one stating copy repair rounds follow the shared HALT Protocol round bound in `_shared/common-boilerplate.md`. The doc cannot name a numeric bound inline; the shared protocol is the referenced authority.
- D3: Schema and types are untouched: `ledger.schema.json` `copy_repairs` stays optional, `CopyRepairRecord`/`copy_repairs?` stay in `satellite-ledger.ts`. Fix only the stale comment on `CopyRepairRecord` (it describes a reader/writer that no longer exists).
- D4: Replace the obsolete test `copy repair limit: a page named again after its copy repair halts to the operator; a same-body re-emit does not` (both halves assert the deleted mechanism). New test in the same file proves criteria 1-3 in one run: legacy row + new copy finding + changed body yields a `paragraphs` repair, not a halt; no rows are written; the rowed ledger is schema-valid.
- D5: Add one assertion to `cross-site-copy-rule.test.ts` (already reads `verify.md`): `VERIFY_COPY_REPAIR_LIMIT` is absent and the phase names the HALT Protocol bound. Proves criterion 4. Red on the base because the sentence is present today.
- D6 (design-open question resolved): a grep over `*.ts`/`*.md`/`*.json` for `copy_repairs|copyRepairs|COPY_REPAIR|checkCopyRepairLimit|recordCopyRepairs|CopyRepairRecord` finds exactly five files: the script, the phase doc, the test, the schema, `satellite-ledger.ts` (type only). No display-only reader exists (no status report or ledger CLI reads it), so nothing else needs keeping.

## Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (lines ~1516-1575 the block to delete; ~1834 and ~1942 the call sites; ~60-76 the imports)
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` (fixtures `twoSiteArticles`, `writeLedger`, `runVerify`, `writeVerdict`; test at ~line 2900 to replace)
- `.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` (doc-agreement suite)
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` (step 4)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (`site_ledger.copy_repairs`, optional)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (`CopyRepairRecord`, `isNetworkLedgerSchemaValid`, `readNetworkLedger` reads without validating)
- `.claude/skills/_shared/common-boilerplate.md` HALT Protocol (line ~231: at most 2 repair rounds per check per artifact)
- Fixture ledger with a legacy row validated against `isNetworkLedgerSchemaValid`: true (checked live).

## Interface needs

- `isNetworkLedgerSchemaValid` from `satellite-ledger.ts` for the test's schema assertion.

## Waves

### Wave 1 — U1 (serial-solo: one unit only)

- Delete `COPY_ITEM_CODES`, `checkCopyRepairLimit`, `recordCopyRepairs`, the call site at ~1834, the call at ~1942; drop the `isNetworkLedgerSchemaValid` import.
- `verify.md` step 4: replace the limit sentence with the HALT Protocol statement.
- `satellite-ledger.ts`: update the `CopyRepairRecord` comment to describe it as the legacy inert row shape.
- Owned paths: `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `.claude/skills/write-satellite-content/subroutines/phases/verify.md`, `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts`.
- One unit; no worker waves (serial-solo, A implements).

## Doc checklist

- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — step 4 limit sentence replaced.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `CopyRepairRecord` comment updated.
- No other agent or human doc names `VERIFY_COPY_REPAIR_LIMIT` or `copy_repairs` (grep-verified).

## Criterion proofs

### C1 — Ledger row + changed body + new copy finding yields a repair, not a halt

- Boundary: `verify-network.ts` main run in-process on a two-site fixture (`twoSiteArticles` plants a repeated sentence => `cross_site_sentence_repeat` finding on `site-1/page-01`; ledger carries a `copy_repairs` row for that slug with a different body hash).
- Before: run exits 1 with `VERIFY_COPY_REPAIR_LIMIT` on stderr, `repairs.json` absent. After: exit 0, `repairs.json` contains `site-1/page-01` with `kind: 'paragraphs'`.
- Catches: the stale-row halt defect from #465.
- Command: `akrogon run-check --name 'c123-inert-rows' -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- Size: minutes. Rerun: verify-network or its fixtures change.
- Condition trace (D1): the criterion forbids the halt path surviving. Decision deletes the throw, so the only reachable violation is a restored limit; the same test fails on any `VERIFY_COPY_REPAIR_LIMIT` halt (exit 1, no repairs.json). Case shown red at planning: the unedited base run (red output recorded below).
- Red shown on base (run-check `c123-inert-rows`, exit 1): `error: run: VERIFY_COPY_REPAIR_LIMIT: site-1/page-01: cross_site_sentence_repeat (recorded: cross_site_sentence_repeat: earlier framing)` at the `expect(r.code).toBe(0)` line.

### C2 — A fail verdict with copy findings writes no `copy_repairs` rows

- Same run: after emit, read `ledger.json`; `site-2` must have no `copy_repairs` key and `site-1` must keep the pre-seeded row byte-equal. The fail verdict is real (findings exist, `repairs.json` non-empty), and the fixture ledger passes `isNetworkLedgerSchemaValid` (verified live: true), so a surviving writer would upsert rows rather than print the SKIPPED warning.
- Catches: new per-page memory being written after the mechanism is deleted.
- Command: same test (`c123-inert-rows`).
- Condition trace (D1): reachable violation = `recordCopyRepairs` still called after a fail emit. Deliberate break shown at planning (temporary edit, discarded before the test commit): deleted only the `checkCopyRepairLimit` call site, kept `recordCopyRepairs` — run exits 0, but the ledger's `site-1` row is upserted to `body_sha256: cdadc99724…, finding: 'cross_site_sentence_repeat: "intro notes." also on site-2'` and the assertion `copy_repairs toEqual [legacyRow]` fails.
- Red on base: run halts before emit (criterion-1 red covers the same run).

### C3 — Legacy `copy_repairs` rows still pass the ledger schema and every ledger read

- Same test asserts `isNetworkLedgerSchemaValid(readJson(ledger.json))` is true with the legacy row, and the verify run (which executes `readNetworkLedger` at the top of main) exits 0. `copy_repairs` remains optional in `ledger.schema.json` and `CopyRepairRecord` stays exported — both untouched per D3, so every ledger read path is unchanged.
- Command: same test (`c123-inert-rows`).
- Condition trace (D3): decisions touch no reader or schema; the only reachable violation is removing the optional field, which the schema assertion catches. Covered by the same test's schema assertion; no separate break needed beyond the shared red run.

### C4 — verify.md names no `VERIFY_COPY_REPAIR_LIMIT` and states the HALT Protocol bound

- Boundary: `cross-site-copy-rule.test.ts` reads `subroutines/phases/verify.md`; new assertion: `not.toContain('VERIFY_COPY_REPAIR_LIMIT')` and `toContain('HALT Protocol')`.
- Before: sentence present (red). After: replaced by the shared-protocol statement.
- Command: `akrogon run-check --name 'c4-verify-doc' -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts`
- Size: seconds. Rerun: verify.md changes.
- Condition trace (D2): violation = the old sentence survives or no protocol statement appears; both arms of the assertion catch each. Red on base (run-check `c4-verify-doc`, exit 1): `expect(received).not.toContain(expected)` — `Expected to not contain: "VERIFY_COPY_REPAIR_LIMIT"`, received the verify.md source still carrying the sentence.

## Acceptance criteria (from the brief)

1. Covered by C1 (shown red on base through the inert-rows test).
2. Covered by C2 (same test, deliberate-break shown).
3. Covered by C3 (schema assertion + successful read through main).
4. Covered by C4 (doc assertion, red on base).

## Notes

- Brief/design agreement: none conflicting. The design's "Open for the plan" (other `copy_repairs` readers) resolved at D6 — none found.
- Open limitation preserved: repair churn is bounded only by the prose HALT Protocol round budget; there is no mechanical cap. This is the deliberate trade the binding design took over a clear subcommand or detector-version field.
- Test commit carries `Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts deletes the obsolete lifetime-limit test (both halves assert the removed mechanism) and adds the inert-legacy-rows case proving criteria 1-3` and `Test-Change: .claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts adds the verify.md HALT-Protocol assertion proving criterion 4; no existing expectation changed`.
- No env vars; no credential check needed (`env_names: []`).

## Red evidence

- `check c123-inert-rows: 1` — 70 pass, 1 fail; the inert-rows case red on base at `expect(r.code).toBe(0)` with `VERIFY_COPY_REPAIR_LIMIT: site-1/page-01`. Deliberate-break rerun (limit call removed, writer kept): red at the `copy_repairs toEqual [legacyRow]` assertion with the row overwritten by `cross_site_sentence_repeat: "intro notes." also on site-2`; edit discarded.
- `check c4-verify-doc: 1` — 4 pass, 1 fail; `not.toContain('VERIFY_COPY_REPAIR_LIMIT')` red on the unedited verify.md.
- Tests committed first on `copy-repair-limit` (`7408703e1`) with `Test-Change` trailers.
