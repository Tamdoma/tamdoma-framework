# Brief-R2: check.fix round 2 (B-F3 cap, B-F6 relative export path)

## 1. Goal

Remove the silent 50-page list cap and resolve the export existence check against the project root. Refines plan D8 and the D7 export contract. No other behavior changes.

## 2. Numbered acceptance criteria

1. `listD1Databases`, `listKvNamespaces` and `accountSubscriptions` page until the first short page with no item cap, so a target on page 51 is returned. A new test builds 50 full pages plus a page-51 target programmatically and proves all three lists find it. The existing page-two tests keep passing.
2. `exportToFile` checks output existence against the runner project root, so a relative output written by wrangler under `cwd: projectRoot` passes. A new executable-shim test mirrors the absolute-path case with relative `export.sql` and proves the SQL survives plus the placeholder is recorded. Absolute, missing-output and dry-run cases keep passing.

## 3. Read-first list

- Leaf review-B.md round 1 re-check (F3 repair defect, F6)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (list helper with the cap)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` (`exportToFile` existence check)
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` (page-two test and shim test patterns to copy)
- Implement-issue skill folder `ponytail.md` if present, else skip
- Workers open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `scripts/libraries/cf-rest.ts` (helper only), `scripts/libraries/wrangler-runner.ts` (existence check only), `test/emdash-profile.test.ts` (new tests only). No prerequisites beyond the lane head.

- Pagination: delete the page cap, keep `per_page=100` and stop-on-short-page. Real APIs terminate on finite data, so no replacement bound is needed.
- Existence check: `existsSync(path.resolve(projectRoot, outputPath))`. `path.resolve` leaves absolute paths unchanged, so both forms work. `path` is already imported in the runner; verify before adding imports.
- Page-51 fixture: generate in-test with `Array.from`, 100 entries per full page, the target as the single entry on page 51. Fetch stub serves pages by the `page` query param.
- Relative shim test: shim writes to `$PROJECT/export.sql` via its `--output` argument exactly like the absolute test, but the test passes relative `export.sql` and a temp project cwd.

## 5. Do-not, reasons and exceptions

- Do not change anything else in either library. The re-check inspects this diff narrowly. Exception: none, mismatch back instead.
- Do not weaken or rewrite existing tests. Append the two new tests. Exception: none.
- Do not touch deploy-core, schemas, docs, frontmatter or hook tests. Out of scope this round. Exception: none.
- Do not hit network or Cloudflare. All I/O is stubbed or temp-local. Exception: none.
- Restated: the diff stays inside two defects because narrow re-checks punish scope drift, tests stay additive because existing coverage is green, and any conflict returns as mismatch unless A revises this brief.

## 6. Ordered steps

1. Write the page-51 test red, remove the cap, prove green (AC1).
2. Write the relative-output test red, resolve against project root, prove green (AC2).
3. Run the target test file plus changed tests, commit only this chunk.

Advisory size: about 3 files and under 12 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run once after `bun install`:

```bash
export AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus the targeted test file. A runs the full suite and selftest separately.

## 8. Done-when, evidence and report

Done when criteria 1-2 hold, the target file passes, changed tests pass, and exactly the owned files are committed. Paste command results with test counts.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
