# Brief 2: audit legacy branches, carrier contract, payload schema

## 1. Goal

Remove the legacy branches from `test-audit-satellite-network` so frozen
networks are refused, and delete the two callerless carrier functions.
Plan decisions D8, D11; checklist C1.13-C1.16, C6.9, C6.13.

## 2. Numbered acceptance criteria

1. `audit-core.ts`: `auditContract` (~315) halts with a dedicated
   `AuditHalt` code on any non-`renderer` contract; the 2.0.0
   `buildPayload` return (~578-586), the `requiredInputPaths`
   anonymizer alternative (~674), `2.0.0` in `payloadSchemaVersions`
   (~288) plus the `:609` message, `designSystemSlug` (~761, sole
   caller was the legacy return), and the `readContrastTokenModel`
   legacy branch (~986-993) are gone; comments at ~314 and ~539
   reworded to renderer-only.
2. `contrast-core.ts`: `parseLegacyContrastTokens` deleted (collapse
   `parseTokensWithSurfaceRule` to the strict path), the
   `repairLegacyCarrierClasses` re-export (~241) deleted with both
   legacy comments (~134, ~241).
3. `_shared/schemas/semantic-carrier-contract.ts`: only
   `repairLegacyCarrierClasses` and `isSemanticCarrierToken` deleted;
   all `SEMANTIC_*` constants, patterns and types stay (used by token
   generation, colour allowlist, contrast core).
4. `data/per-site-comparison-payload.schema.json`: `2.0.0` dropped from
   the `_schema_version` enum, `anonymizer_summary_hash` property
   dropped, the 2.0.0 `allOf` branch and the vacuous `not required`
   clauses dropped. The network comparison doc keeps its own `2.0.0`.
5. `SKILL.md:48-49` and `subroutines/validation/check-dom-uniqueness-deferred.md:27`,
   `check-generator-metadata.md:27`: renderer-only inputs
   (`build-record.json`, no anonymizer alternative).
6. `test/run-fixtures.ts`: anonymizer imports (~36-37) and every legacy
   fixture/case gone (`anonymizerConfigFor`, `legacyTint`,
   anonymizer-summary writes ~479/1557/2308, `legacy-anonymizer`
   selection ~1660, MISSING_INPUTS legacy case ~2313, pair-table case
   ~2346, #59 end-to-end ~2360-2383, 2.0.0 payload case ~3085-3097,
   `parseLegacyContrastTokens`/`repairLegacyCarrierClasses` uses);
   one new case asserts a 0.3.0 ledger halts with the criterion-1 code.
7. `_shared/libraries/build-record.test.ts:53` asserts not-`renderer`
   for 0.3.0 instead of naming the `legacy-anonymizer` string.
8. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`
  (~280-330, ~530-590, ~600-680, ~755-770, ~980-995, ~1260-1270)
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts`
  (~130-145, ~235-245)
- `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`
- `.claude/skills/test-audit-satellite-network/data/per-site-comparison-payload.schema.json`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `AuditHalt` construction style in
  `audit-core.ts` for the new refusal code.

## 4. Change list and needed interfaces

- Edit the files in criteria 1-7. Refusal shape:
  `auditContract` reads the ledger, resolves
  `ledgerBuildContract(...)`, throws `AuditHalt` unless `renderer`.
- Chunks that must land first: none. Owned paths: the files above.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not edit `_shared/libraries/build-record.ts` itself (keep-set;
  another unit verifies it unchanged).
- Do not change renderer-path behavior or the network comparison doc
  schema: v2 audit must keep passing.
- Do not touch other briefs' files.
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: keep-set edits break C4; renderer changes break v2
  suites; scope changes need B. Exception: revised brief.

## 6. Ordered steps

1. `bun install` (criterion 8 setup).
2. `audit-core.ts` refusal + branch removal (criterion 1); show the new
   halt fires on a 0.3.0 input and renderer flow is untouched (red:
   0.3.0 audits; green: halts).
3. `contrast-core.ts` + `_shared` deletions (criteria 2-3); repo-grep
   both function names to prove zero remaining references except none.
4. Payload schema edit (criterion 4); validate a 3.1.0 payload still
   passes and 2.0.0 fails using the repo's ajv setup.
5. SKILL.md + subroutine doc edits (criterion 5).
6. `run-fixtures.ts` rewrite + refusal case (criterion 6).
7. `build-record.test.ts:53` rewrite (criterion 7).
8. Section 7 command (criterion 8).

Advisory: about 10 files, under 40 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
