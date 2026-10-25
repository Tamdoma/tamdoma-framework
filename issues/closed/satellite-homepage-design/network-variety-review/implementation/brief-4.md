# Brief 4 — verify variety block + design-prep dedup + docs (U4, S5)

Worktree: `/home/ivan/.akrogon/worktrees/framework/network-variety-review-u4`
Wave: W2. Chunks that must land first: U1 (`parseVarietyFindings`, `writeVarietyFindings`, `VARIETY_FINDINGS_FILENAME`, `DesignReviewRequest`, `DESIGN_REPAIR_ALLOWANCE`, `HomepageDesignAcceptance`). Shared test resource: none.

## 1. Goal

Verify consumes the variety file: staleness/coverage halts, per-pair repair requests or the blocked report, and acceptance records on a passing verify; `design-prep.ts` shares the blocked merge and the allowance constant; verify docs updated. Plan D7 (halts), D8 (request write + target pick), D9 (acceptance), D10 (allowance + blocked report), N3 (write order).

## 2. Numbered acceptance criteria

- C1. With a designed site present and `08-review/variety-findings.json` absent or malformed, verify halts `HALT: VARIETY_FINDINGS_MISSING` / `HALT: VARIETY_FINDINGS_INVALID` naming the path.
- C2. A `capture_manifest_hashes` value different from the capture manifest's current sha256, or a pair naming a site outside `sites`, halts `HALT: VARIETY_FINDINGS_STALE` naming site and path.
- C3. A `sites` list missing a designed site halts `HALT: VARIETY_COVERAGE_MISSING` naming the site.
- C4. Every `same_design` pair produces `mergeVarietyFindings` output naming the first allowance-holding site; verify writes `<site>/05-design-system/design-review-request.json` `{ reasons, pairs, source: 'homepage-variety' }` via `writeJsonAtomic` and appends `{ site, revision, reasons, at }` to `network/00-network/homepage-design-blocked.json` only when no site holds allowance (merge-write `readJsonFile || []`, never replace a row).
- C5. On a passing verify (envelope written, before judged-round writes), every designed site not named in a same-design pair gets `acceptance = { design_hash, build_record_hash, review_record: '08-review/repairs.json' }` written into its manifest via `writeJsonAtomic`; paired sites keep `acceptance: null`.
- C6. `mergeVarietyFindings(findings, sites)` is exported from `verify-rendered-review.ts`; `sites` entries carry `{ site_id, repairs_used }`; pick order = `sites` order, first entry with `repairs_used < DESIGN_REPAIR_ALLOWANCE`; `repairs_used` absent (peer without a design) counts as 0; no candidate → all reasons into `blocked`.
- C7. `design-prep.ts` imports `DESIGN_REPAIR_ALLOWANCE` from `_shared/libraries/homepage-design` (remove the local constant at line 24) and `mergeBlockedVarietyRows` from `verify-rendered-review.ts`; its allowance-exhausted path appends the same `{ site, revision, reasons, at }` shape via that helper (replace `writeBlockedVarietyReport` internals to call it, keeping the exported `appendDesignRepairAllowanceBlockedRow` signature).
- C8. `subroutines/phases/rendered-review-verify.md` gains a `## Homepage variety` section documenting the file, the four halt codes, the request/blocked/acceptance writes; `test-audit-satellite-network/SKILL.md` verify route Key outputs gains the variety artifacts.

Planned tests (in the lane diff; run only these):

- `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts` — all cases green after this unit.
- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "verify"` — all `verify` cases green, including the eight new variety ones. Exception: `variety-accept-2026-q2` also asserts `STATUS.html` contains the scope text, which is U5's render change in the same wave and absent from your worktree — if that is its only failure, record it as a wave-timing note in your report, not a defect.
- `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "same-design pair"` — the `variety-noaccept` case green.
- `bun test ./.claude/skills/design-satellite-homepage/test/` — all green (the `design-prep.ts` import change must not break the existing suite).

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — full file; note `mergeReviewFindings` (line 84, the `MergeSite`/`picked`/`blocked` pattern `mergeVarietyFindings` mirrors), `reviewSha256File` (line 110), the site-check loop (line 187), the envelope write (`writeJsonAtomic(envelopePath, ...)`, line ~240), judged-round writes after it, and `verifySite` return shape (line 342).
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — `DESIGN_REPAIR_ALLOWANCE` (line 24), `writeBlockedVarietyReport`/`appendDesignRepairAllowanceBlockedRow` (lines 51-58), `repairReportPath` (line 67).
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — the new U1 exports + `hasHomepageDesign`, `parseHomepageDesignManifest` (in `homepage-design.ts`), `captureManifestHash` (line 107).
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`, `SKILL.md` — doc edit targets.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`verify-rendered-review.ts`:

- Export `mergeVarietyFindings(findings: VarietyFindings, sites: Array<{ site_id: string; repairs_used?: number }>): { repairs: Array<{ site: string; pairs: [string, string][]; reasons: string[] }>; blocked: string[] }` — same pick/block mechanics as `mergeReviewFindings`, but blocked entries are human-readable reason strings; a site named in a pair may appear in at most one `repairs` entry (first pick wins).
- In `verifyRenderedReview`, inside the designed-network branch (compute `designedSiteIds` by `hasHomepageDesign` over the config's sites — verify already reads `config.sites`; if a designed-site list isn't in scope, derive it where the profile-defect block reads manifests), after `mergeReviewFindings` and before `writeJsonAtomic(envelopePath, ...)`: require `VARIETY_FINDINGS_FILENAME` under `network/08-review/` (halt `VARIETY_FINDINGS_MISSING` when absent, `VARIETY_FINDINGS_INVALID` when `parseVarietyFindings` throws — include the parse message), `VARIETY_COVERAGE_MISSING` when a designed site is absent from `findings.sites`, `VARIETY_FINDINGS_STALE` when a `capture_manifest_hashes` value differs from `reviewSha256File` of that site's manifest, and when any `pairs[].sites` member is not in `findings.sites` (parser already covers this — keep the explicit check only if the parser does not). Order inside the block: coverage → staleness → merge → request/blocked writes.
- Write each picked site's `design-review-request.json` at `<network>/<site>/05-design-system/design-review-request.json` `{ reasons: [...], pairs: [[a, b], ...], source: 'homepage-variety' }`.
- Export `mergeBlockedVarietyRows(existing: Array<{ site: string; revision: number; reasons: string[]; at: string }>, additions: Array<{ site: string; revision: number; reasons: string[] }>): typeof existing` — merge-write rows keyed on `site` (existing row keeps its `at`; new reasons append, dedup'd). `design-prep.ts` imports this; keep it pure (no file I/O).
- Blocked write: read `network/00-network/homepage-design-blocked.json` when it exists (`readJsonFile` + `|| []`), merge additions via `mergeBlockedVarietyRows` (revision from `parseHomepageDesignManifest(site).revision`), write back via `writeJsonAtomic`. A same-site row from a prior run gains new reasons, never a second row.
- Acceptance (after the envelope write, before judged-round writes): for each designed site whose manifest parses and which is not named in any `same_design` pair, write `acceptance: { design_hash: homepageDesignHash(<site design dir>), build_record_hash: <sha256 of 05-design-system/build-record.json>, review_record: '08-review/repairs.json' }` into `<site>/05-design-system/homepage-design/manifest.json` via `writeJsonAtomic`. Use `homepageDesignHash` (already exported from `homepage-design.ts`, imported elsewhere in this file) for `design_hash` and `reviewSha256File` for `build_record_hash`. Write only on the pass path — when verify halts or writes repairs for a gate result, no acceptance writes happen (the variety block runs only inside the passing flow after `mergeReviewFindings` produced no gate-halting defect; confirm placement: the variety block sits after the site loop and `mergeReviewFindings`, before the envelope write — halts there mean no envelope, so acceptance must not be written on halt either).

`design-prep.ts`: replace `const DESIGN_REPAIR_ALLOWANCE = 2` with `import { DESIGN_REPAIR_ALLOWANCE } from '../../_shared/libraries/homepage-design'` (merge into the existing import if one exists) and reimplement `writeBlockedVarietyReport` as `writeJsonAtomic(path, mergeBlockedVarietyRows(existing, [addition]))` — same `{ site, revision, reasons, at }` shape, signature unchanged.

Docs: `rendered-review-verify.md` `## Homepage variety` section (input `08-review/variety-findings.json` + spec, halt codes, request file, blocked file, acceptance record, placement note `before gate2`); `SKILL.md` verify route Key outputs adds `08-review/variety-findings.json`, `design-review-request.json`, `homepage-design-blocked.json`, `manifest.json acceptance` — match the table's style.

## 5. Do-not, reasons and exceptions

- Do not write acceptance for sites named in a same-design pair, even those holding allowance (plan D9/verification).
- Do not write a request file for a site with no allowance — blocked row instead (D10).
- Do not move the variety block ahead of `mergeReviewFindings` or after the envelope write; N3 fixes the order.
- Do not write or edit tests; do not touch files outside the four named. Restating: the variety block, the dedup, the docs; conflicts return a mismatch.

## 6. Ordered steps

1. `mergeVarietyFindings` + `mergeBlockedVarietyRows` exports (C6, C4).
2. The variety block in `verifyRenderedReview`: file gate, coverage, staleness, merge, request + blocked writes (C1–C4).
3. Acceptance writes after envelope write (C5).
4. `design-prep.ts` dedup (C7).
5. Doc edits (C8).
6. Run all four targeted commands (§7).

Advisory: 4 files, under ~24 turns.

## 7. Commands

Run each via `akrogon run-check --name <label> -- <cmd>` from the unit worktree:

- `--name u4-unit`: `bun test ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts`
- `--name u4-verify`: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "verify"`
- `--name u4-noaccept`: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "same-design pair"`
- `--name u4-design-prep`: `bun test ./.claude/skills/design-satellite-homepage/test/`

## 8. Done-when, evidence and report

All criteria met; all four commands green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
