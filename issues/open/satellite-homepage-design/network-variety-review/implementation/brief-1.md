# Brief 1 — variety records + design acceptance types (U1, S2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/network-variety-review-u1`
Wave: W1. Chunks that must land first: none. Shared test resource: none.

## 1. Goal

The shared variety findings schema + parser/writer and the design-side acceptance/request types, per plan decisions D2 (records), D5 (schema), D6 (findings path/hash binding), D8 (request shape), D9 (acceptance shape), D10 (allowance).

## 2. Numbered acceptance criteria

- C1. `parseVarietyFindings` returns a `VarietyFindings` for a valid object and throws on: `pairs[].sites` missing/not exactly two/not members of `sites`; a reason key missing or empty; a hash value not lowercase `^[0-9a-f]{64}$`; a site with a `capture_manifest_hashes` entry absent from `sites`.
- C2. `writeVarietyFindings` writes a canonical JSON file (sorted top-level keys) via `writeJsonAtomic`; parse of what it writes round-trips `toEqual`.
- C3. `DESIGN_REPAIR_ALLOWANCE === 2` and `HomepageDesignManifest['acceptance']` is `null | { design_hash: string; build_record_hash: string; review_record: string }` (optional `at` allowed).
- C4. `DesignReviewRequest` = `{ reasons: string[]; pairs: [string, string][]; source: 'homepage-variety' }`.

Planned tests (already in the lane diff, run only these; a red or wrong expectation returns a mismatch, never a test edit):

- `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`
  Expect after this unit: the `parseVarietyFindings` and `writeVarietyFindings` cases green; the `mergeVarietyFindings` cases and the subroutine-token check stay red (other units own them). A parse rejection case failing is a mismatch — return it.

## 3. Read-first list

- `.claude/skills/_shared/libraries/satellite-review-records.ts` (existing `REVIEW_FINDINGS_SCHEMA_VERSION`, `ReviewFindings`, `canonicalJson`; append here)
- `.claude/skills/_shared/libraries/homepage-design.ts` (existing `parseHomepageDesignManifest`, `HomepageDesignManifest`, `isHomepageDesignHash`; add allowance + acceptance + request type)
- `.claude/skills/_shared/libraries/site-review.schema.json`, `build-record.schema.json` (schema file style)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `satellite-review-records.ts` — append:
  - `export const VARIETY_FINDINGS_SCHEMA_VERSION = '1.0.0'`
  - `export const VARIETY_FINDINGS_FILENAME = 'variety-findings.json'`, `export const VARIETY_SPEC_FILENAME = 'variety-spec.json'`
  - `export interface VarietyPair { sites: [string, string]; same_design: boolean; reasons: Record<string, string> }`
  - `export interface VarietyFindings { _schema_version: '1.0.0'; review_session_id: string; sites: string[]; capture_manifest_hashes: Record<string, string>; pairs: VarietyPair[] }`
  - `parseVarietyFindings(raw: unknown): VarietyFindings` — throws `Error` naming the offending path on any violation; every pair must name exactly two different members of `sites`; `reasons` must carry non-empty strings for exactly the keys `composition`, `type`, `colour`, `imagery`; every `capture_manifest_hashes` value matches `/^[0-9a-f]{64}$/` and every hashed site is a member of `sites`.
  - `writeVarietyFindings(path: string, findings: VarietyFindings): void` — `writeJsonAtomic(path, canonicalJson({ _schema_version, review_session_id, sites, capture_manifest_hashes, pairs }))`.
  - `export interface DesignReviewRequest { reasons: string[]; pairs: [string, string][]; source: 'homepage-variety' }`
- `.claude/skills/_shared/libraries/variety-findings.schema.json` — new JSON-schema file mirroring the shape above, `$id: 'variety-findings.schema.json'` (documentation surface; the parser is the enforcement).
- `homepage-design.ts` — add `export const DESIGN_REPAIR_ALLOWANCE = 2`, `export interface HomepageDesignAcceptance { design_hash: string; build_record_hash: string; review_record: string; at?: string }`, change `acceptance: null` to `acceptance: HomepageDesignAcceptance | null` in `HomepageDesignManifest`, and `repair_allowance: DESIGN_REPAIR_ALLOWANCE` in the constant's type if one is declared there (check the file; `DESIGN_REPAIR_ALLOWANCE` currently lives inside `design-prep.ts` at line 24 — do not remove it there, U4 does that; you may not edit `design-prep.ts`).

## 5. Do-not, reasons and exceptions

- Do not edit `design-prep.ts`, `prepare-rendered-review.ts`, `verify-rendered-review.ts`, any `.md`, or any test file — owned by other units or locked after planning. Exception: a revised brief from A.
- Do not write or edit tests — planned tests are A's; a red/wrong expectation returns a mismatch with evidence.
- Do not add fields beyond D8/D9/D5 shapes. Restating: scope stays inside the three named files; any conflict is a mismatch, never a silent scope change.

## 6. Ordered steps

1. Append the records block to `satellite-review-records.ts` (C1, C2).
2. Add the schema file (documentation of the same shape).
3. Add `DESIGN_REPAIR_ALLOWANCE`, `HomepageDesignAcceptance`, widen `acceptance` in `homepage-design.ts` (C3, C4).
4. Run the targeted test command; confirm expected green/red split (C1, C2).

Advisory: ~3 files, under ~14 turns.

## 7. Commands

- `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` (via `akrogon run-check --name u1-records -- ...` from the unit worktree)
- `bun run hooks:typecheck` if it exists in package.json scripts (check first; if absent skip)

## 8. Done-when, evidence and report

All criteria met; parse/write test cases green, merge cases still red for `mergeVarietyFindings` not being exported.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
