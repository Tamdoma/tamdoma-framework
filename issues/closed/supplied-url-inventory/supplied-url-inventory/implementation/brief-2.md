# Sub-brief 2: consumers (U2)

## 1. Goal

Implement plan decision D11: update the two type/wording consumers of the inventory shape so the committed tests pass. Worktree: `/home/ivan/.akrogon/worktrees/framework/supplied-url-inventory-u2` (detached at the leaf head `3870391f9e`; the planned tests are present and must NOT be edited).

## 2. Numbered acceptance criteria

1. `redirect-contract.ts` `ExistingUrlInventory`/`InventoryEntry` match the new shape: `ExistingUrlInventory = { version: "1.1.0", origin: string, sources: <records>, entries: InventoryEntry[] }`; `InventoryEntry = { source: string, found_in: string[] }` (the `status: 200` field is gone).
2. `verify-redirect-continuity.ts` `Inventory` interface drops `crawl_timestamp` and the per-entry fields `original_url`, `normalized_path`, `status`, `final_status`, `final_canonical_url`; gains `found_in` (type only — `verifyRedirectContinuity` reads only `origin` and `entries[].source` and stays that way).
3. Wording loses "crawled": error `"Crawled 200 URL is unclassified: <p>"` → `"Inventory URL is unclassified: <p>"`; error `"Approved-map source is absent from the crawled inventory: <p>"` → `"Approved-map source is absent from the inventory: <p>"`; `coverage_basis.surface` → `"eligible prior HTML and PDF server paths classified against the approved redirect map and every emitted _redirects rule"` (exact phrase the committed test asserts via `.includes("eligible prior HTML and PDF server paths")`).
4. `bun run test:redirect-continuity:tsc` typechecks your two files cleanly; fixture tests that consume `verifyRedirectContinuity`/`buildProposedMap`/`freezeRedirectMap`/`renderRedirects`/`emitRedirects` pass against the committed fixture inventory shape.

## 3. Read-first list

- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — `ExistingUrlInventory`/`InventoryEntry` at the top.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` — `Inventory` interface, `validateInventoryEntry` ("unclassified" error), `validateMapInventoryParity` ("absent" error), `coverage_basis.surface` in `verifyRedirectContinuity`.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — committed tests; `inventoryForMap`/`inventoryEntry` helpers near the top and `SuppliedInventoryFile`/`SuppliedSourceRecord` interfaces near the bottom show the shape your types must match.
- `.claude/skills/test-audit-technical-seo/schemas/existing-url-inventory.schema.json` — currently the OLD schema; unit 1 rewrites it in parallel. Your interface changes do not depend on that file's contents — write the new shape per the fixture's `SuppliedInventoryFile`.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Files owned (only these): `redirect-contract.ts`, `verify-redirect-continuity.ts`.

- In `redirect-contract.ts`: change `InventoryEntry` to `{ source: string; found_in: string[] }`; change `ExistingUrlInventory.version` to `"1.1.0"`; add `sources` — type it as `Array<{ kind: string; label: string; path: string; sha256?: string; run_id?: string; crawl_end?: string; kept: number; collapsed: number; refused: number }>` (readers ignore the fields; the type documents the record).
- In `verify-redirect-continuity.ts`: replace the `Inventory` interface with `{ version: "1.1.0"; origin: string; entries: Array<{ source: string; found_in: string[] }> }` plus `sources` typed loosely or the same record type; the `readValidated<Inventory>` call site stays.
- Wording edits exactly as listed in criterion 3. Do not touch `classified_200_count`, `excluded_200`, or any logic (held disagreement in the design keeps field names).
- No behavior change beyond strings: `verifyRedirectContinuity`, `buildApprovedContext`, `validateInventoryCoverage`, `validateMapInventoryParity` logic unchanged.

## 5. Do-not, reasons and exceptions

- Do NOT edit the fixture/test file or any file outside the two owned paths.
- Do NOT change verification behavior, add checks, or rename report fields.
- Do NOT touch `build-redirect-inventory.ts`, the schema, SKILL.md, subroutine md, extension files, or test files — other units own them.
- Mismatch return (with evidence) instead of scope/interface changes; exception: a revised brief from A.

Restated: edits confined to the two owned files, no test edits, no behavior changes beyond the three strings, mismatches return with evidence unless A revises the brief.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit `redirect-contract.ts` interfaces (criterion 1).
3. Edit `verify-redirect-continuity.ts` interface + three strings (criteria 2,3).
4. `bun run test:redirect-continuity:tsc` — your files clean; errors inside `build-redirect-inventory.ts` or the schema are U1's (report them, don't fix).
5. `bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — verify-consumer tests (`passing map classifies`, `unclassified crawled 200 fails` [still expects "unclassified" substring], `coverage basis names the eligible prior URL set`, `dynamic Astro routes`, `mapping decisions…`, `missing required target`, `origin mismatch…`, chains/loops/rules tests) should pass once U1's schema exists — note: in YOUR worktree the schema and script are still old, so inventory-PRODUCING tests and schema-dependent tests may fail here; report which FAIL names persist and which side (U1 vs yours) they sit on. You may locally simulate: if a failure is only the old schema rejecting the new inventory shape, that is U1's file, not yours.

## 7. Commands

- `akrogon run-check --name u2-tsc -- bun run test:redirect-continuity:tsc`
- `akrogon run-check --name u2-fixtures -- bun .claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`

## 8. Done-when, evidence and report

Criteria 1–4 met; commit on detached HEAD with a conventional `feat(supplied-url-inventory):` message covering only the two owned files. Report below with the commit id and pasted check lines; name persisting FAILs and attribute them to U1-in-flight surfaces where true.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
