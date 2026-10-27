# U3 — build-record gates module/assignment/chrome hashes on no-site-package (plan D3)

## 1. Goal

In `.claude/skills/_shared/libraries/build-record.ts`, the four module/variant/headers/chrome hash fields are computed only when the site carries NO `05-design-system/site-design/` package. Sites with a package stop binding module outputs into the review freshness hash. Plan decision D3.

## 2. Numbered acceptance criteria

1. In `writeBuildRecord`, `module_hashes`, `variant_assignment_hash`, `headers_hash`, `chrome_hash` are computed only when `!hasSitePackage(siteRoot)`. Sites with a package omit all four keys entirely.
2. `hasSitePackage` is imported from `./site-design` (check it doesn't already).
3. `readBuildRecord` (the `buildRecordFields` reader) treats absent keys as `undefined` as today — no reader change needed beyond verifying behavior; do not widen the `BuildRecord` type.
4. The committed test case 'build-record hashes omit variant/modules/chrome for a packaged site' in `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` passes: `writeBuildRecord` on a packaged site emits no `variant_assignment`/`modules`/`chrome` keys; a site without a package keeps the fields (existing behavior unchanged).
5. No other file changes.

## 3. Read-first list

- `.claude/skills/_shared/libraries/build-record.ts` (whole file, ~330 lines)
- `.claude/skills/_shared/libraries/site-design.ts` (`hasSitePackage`)
- `ponytail.md`

## 4. Change list and needed interfaces

- Owns: `.claude/skills/_shared/libraries/build-record.ts`.
- Consumes: `hasSitePackage(siteRoot): boolean` (exported). No interface produced.
- Lands first (W1): nothing. No shared test resources beyond the criterion test file (read-only).

## 5. Do-not, reasons and exceptions

- Do not change `build_record_hash`, `dist_tree_hash`, `build_record_version`, or any unrelated field.
- Do not touch `build-record.test.ts` — if a case there asserts the fields exist for a packaged site, return a mismatch with the test name.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read `build-record.ts`; find the `hashes` block in `writeBuildRecord` (~line 255).
2. Guard the four fields behind `!hasSitePackage(siteRoot)`. Keep pooled-site behavior byte-identical.
3. Run the test; `build-record.test.ts` too.
4. Commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test ./.claude/skills/_shared/libraries/build-record.test.ts`
- `bun test ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`

## 8. Done-when, evidence and report

Packaged sites emit no module/assignment/chrome hash fields; unpackaged sites unchanged; commit on the worker worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
