# Worker brief 2 — verdict gate + re-place route (plan unit U2)

Worktree: `/home/ivan/.akrogon/worktrees/framework/photo-relevance-review-u2`
Leaf branch base: `photo-relevance-review` @ `2fc7c7ec88` (detached, includes U1's record contract + rule constants)

## 1. Goal

Implement plan D4–D5: the `PHOTO_VERDICTS_INVALID` verdict gate in `verify-rendered-review.ts` and the re-place route on `PHOTO_REPAIR_REQUIRED`. Brief done-criteria 1, 2, 3.

## 2. Acceptance criteria

1. On a fresh affected-site review, verdicts covering every current `photos.json` entry with a bound `asset_href` (referenced by the entry's built page, whose dist bytes sha256-equal the entry's source file) and the current `rule_version` are accepted; verdicts on an uncaptured same-kind page are still required.
2. `GateHalt("PHOTO_VERDICTS_INVALID", "site=<id> entry=<n>: <reason>")` on: missing/extra/duplicate entry coverage; `url_path` not the entry's sitemap `url_path`; `asset_href` not referenced by that entry's built page HTML; dist asset bytes ≠ source bytes; `rule_version` ≠ `PHOTO_RELEVANCE_RULE_VERSION`; `fail` verdict in a `pass` review or without a `photo` finding for the same `entry_index`.
3. An affected site with no `photos.json` entries needs no verdicts (absent or `[]`); any verdict there is refused. Peers are exempt from every verdict check.
4. `PHOTO_REPAIR_REQUIRED` message keeps `site=<id> photos=<path> entry=<n>: <failure>` and gains `; re-place through the photo gate --reply done --placements, then rebuild and rendered review`.
5. Planned tests green: `photo-verdicts.test.ts`, the e2e cases in `run-fixtures.ts --only 'photo'`, and the restated `verify-rendered-review.test.ts` expectation.

## 3. Read-first

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — per-site loop (insert `await requirePhotoVerdicts(siteRoot, siteId, review)` in the fresh-affected `else` branch after `requireMeasuredJudged`); `mergeReviewFindings` photo branch; `GateHalt` shape; imports (`hashFile` from `./audit-io` already imported).
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `PhotoVerdict`, `SiteReview.photos?`, `PHOTO_RELEVANCE_RULE_VERSION` (already landed).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `export function loadPhotosFile(siteRoot, siteId)` (already landed; throws `SiteRenderHalt` on unparseable photos.json — let it propagate).
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `readSitemap` (rows carry `slug?: string`), `export const pageDistFile`.
- `.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts` — the unit contract your export must satisfy (do not edit).
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — the staged e2e cases (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

`verify-rendered-review.ts` only (plus imports). New export:

```ts
export async function requirePhotoVerdicts(
  siteRoot: string,
  siteId: string,
  review: SiteReview,
): Promise<void>
```

Behavior: `loadPhotosFile(siteRoot, siteId)` for entries; `readSitemap(siteRoot, siteId)` for `slug → url_path`; halt detail names `entry=<verdict_or_missing_index>` and the reason. Href presence: parse the built page's attribute/url() refs (`src=`, `srcset=` candidates after trimming width suffixes, `href=`, `url(...)`) and require an exact match — never a substring scan. Dist asset path = `path.join(dist, asset_href.slice(1))`; require it to stay inside `dist` (prefix check, no `..` escape) and exist; compare `hashFile` of it vs `readFileSync(source path under 06-images/pages/<slug>/<file>)`. `mergeReviewFindings`: append the route text in AC4 to the photo `GateHalt` message.

Do not implement a second photos parser — `loadPhotosFile` is the only read. `contentHashes` is unused (placement staleness is the build's contract).

## 5. Do-not

- Do not touch `satellite-review-records.ts`, `site-dist.ts`, `satellite-site-capture.ts` (U1's files, already landed), any `.md` doc, or any test file. Tests are locked; a red planned test with correct code is a mismatch returned to A.
- Do not run verdict checks on peers or on non-fresh reviews — placement stays inside the fresh-affected else-branch (criterion 3).
- Do not require verdicts when `entries` is empty (criterion 3) and do refuse any verdict there.
- Do not widen `asset_href` acceptance beyond the built page of that entry (the deliberate break the tests catch) and do not skip the `..` prefix guard on the dist path.
- Reasons and exceptions restated: check placement decides criterion 3; the binding legs decide criterion 1; test edits belong to A. Exception for all: a revised brief from A.

## 6. Steps

1. `requirePhotoVerdicts` + imports (`loadPhotosFile`, `pageDistFile`, `readSitemap` already imported — verify) and wire it into the fresh-affected branch (AC1–AC3).
2. `mergeReviewFindings` route text (AC4).
3. Run the targeted tests; green = done (AC5).

Advisory size: ~1 file, under 12 turns.

## 7. Commands

From the worktree root; install deps first if `node_modules` is absent (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`):

```bash
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts ./.claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts
bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo'
bun run skills:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` citing the `check <label>: <exit> <path>` line; if run-check fails in the detached worktree, run plainly and paste the tail.

## 8. Done-when, evidence and report

Commit your chunk on the detached HEAD (message `feat(photo-relevance-review): photo verdict binding gate and re-place halt route`) and return commit id + the four-line report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
