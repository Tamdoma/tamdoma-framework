# Review A: pinned-favicon-record

Base `ff9c9a8ea`, reviewed head `5bc7c6c6b`. Diff: 8 files, +290/-34.

## What was checked

- Guard removal in `renderSiteRecorded` matches plan D1: `verifyFaviconRecord` + both `commitFavicon` calls now run unguarded; `planFavicons` still restricts fresh marks to `currentVersion` targets (criterion 3 intact — `favicon` is undefined for pinned recordless sites).
- `verifyIconLinks` runs only when `verifyFavicon` returns null, so recorded sites keep `FAVICON_RECORD_MISMATCH` precedence and messages (criteria 4, 6).
- Resolver covers criterion 5: `?`/`#` stripped, scheme/`data:`/`//` skipped, decode before resolve, `/` → dist, else page dir, `resolve()` + `dist + sep` prefix check, `isFile()` check, malformed `%` → same code. Zero links passes.
- Halt names site and page via `${siteId}: ${filePath} links ${href} ...`.
- `failPerSite` rewrites `audit.log.json` post-rename — disclosed in report.md; `log_path` is a declared handoff output so keeping it reachable is coherent.
- Docs: quickref row + per-site halt bullet present; `dev-render-satellite/SKILL.md` L130 already matches the new record-decides rule — no dead claim. No `AREA.md` touched.
- `Test-Change` trailers: `8e77f33d7` cites both planned test files; `5bc7c6c6b` cites `render-fixture-run.ts` with real source (new audit rule). Verified present via `git log %(trailers:key=Test-Change,valueonly)`.
- `render-fixture-run.ts` 1.6.3 pin for archived held-out sites: correct root-cause repair — archived sites get no `planFavicons` entry, so a current-renderer baseline render is recordless and legitimately fails the new check; the pin keeps the fixture's held-out shape recordless.
- Proof recency: `favicon-e2e-all-2` (14/14) and `fixtures-full` (165/0 FAIL) ran after the last code change; `akrogon verify` green on `5bc7c6c6b`. No planned test ran stale.

## Findings

### Nits

- N1: `verifyIconLinks` is exported but only `runPerSiteStrict` calls it — nothing outside audit-core.ts needs it. Reproduction: `grep -rn 'verifyIconLinks' .claude/skills/` shows only the definition and the single call. Deferred: zero behavioral consequence today; promoting evidence would be a second consumer needing it or a repo rule against unused exports.

## Verdict

`nits` — one cosmetic finding, no Fixes.

## Evidence

- `check favicon-e2e-all-2: 0` …/implementation/check-favicon-e2e-all-2-1792602722288-3442793.log
- `check fixtures-full: 0` …/implementation/check-fixtures-full-1792602783959-3445676.log
- `verify cheap: 0` …/implementation/check-cheap-1792602818630-3455196.log (`verify leaf 5bc7c6c6b: green`)
- Red-before-fix: `check icon-link-cases-2: 1`, `check favicon-e2e-pinned-2: 1` (cited in plan.md/report.md)
