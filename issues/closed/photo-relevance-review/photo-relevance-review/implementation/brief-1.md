# Worker brief 1 — record contract + rule constants + read surface (plan unit U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/photo-relevance-review-u1`
Leaf branch base: `photo-relevance-review` @ `5e80f8e44b` (already checked out detached)

## 1. Goal

Implement plan D1–D3 and the U1 half of the interface: the `photos` verdict field on the site-review record (parser + JSON schema + optional field), the single code-held photo relevance rule (version + text constants), and the read surface the gate needs (`loadPhotosFile` export, `SitemapPage.slug`, `pageDistFile` export). No verify logic, no docs — those are wave 2.

## 2. Acceptance criteria

1. `parseSiteReviewValue` returns `photos` entries for a review carrying valid verdicts, and a review without `photos` parses with `photos` `undefined` (records written before this change still parse).
2. `parseSiteReviewValue` throws `ReviewRecordHalt` naming `photos[i].<field>` for: a missing required field, `result` outside `pass|fail`, `asset_href` not starting with `/`, `entry_index` not a non-negative integer, empty `shows`, a non-array `photos`.
3. `writeSiteReview` accepts a review carrying valid verdicts and refuses malformed ones (schema parity with the parser).
4. `PHOTO_RELEVANCE_RULE_VERSION` and `PHOTO_RELEVANCE_RULE_TEXT` are exported from `satellite-review-records.ts` with the exact text below.
5. `loadPhotosFile` is exported from `site-dist.ts`, `SitemapPage` carries optional `slug`, `pageDistFile` is exported from `satellite-site-capture.ts`.
6. The planned test file `test/all-kind-review.test.ts` criterion-4 block turns green; nothing else regresses.

## 3. Read-first

- `.claude/skills/_shared/libraries/satellite-review-records.ts` — copy `parseFinding`'s `ReviewRecordHalt` style for the verdict parser; `state` defaulting precedent.
- `.claude/skills/_shared/libraries/site-review.schema.json` — extend `properties` with `photos` items; keep `additionalProperties: false` everywhere it already applies; the verdict item object needs its own `additionalProperties: false` and all six fields `required`.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` lines ~764-800 — `loadPhotosFile` body; only add `export`.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `SitemapPage` (~line 48, add `slug?: string`), `pageDistFile` (~line 119, add `export`).
- `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` — the criterion-4 block your code must pass (do not edit it).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and interfaces

- `satellite-review-records.ts`: add `PhotoVerdict` interface; `SiteReview` gains `photos?: PhotoVerdict[]`; export `PHOTO_RELEVANCE_RULE_VERSION = "1.0.0"` and `PHOTO_RELEVANCE_RULE_TEXT` (exact text below); add `parsePhotoVerdicts(value)` used by `parseSiteReviewValue` — `photos` absent → field absent (never `[]`), non-array → `SITE_REVIEW_INVALID` at `photos`.
- `site-review.schema.json`: `photos` optional array; item `{additionalProperties: false, required: [entry_index, url_path, asset_href, rule_version, result, shows]}`; `entry_index` integer ≥0, `url_path` minLength 1, `asset_href` pattern `^/`, `rule_version` minLength 1, `result` enum `["pass","fail"]`, `shows` minLength 1.
- `site-dist.ts`: `function loadPhotosFile` → `export function loadPhotosFile` (same signature/behavior).
- `satellite-site-capture.ts`: `SitemapPage.slug?: string`; `const pageDistFile` → `export const pageDistFile`.
- Owns (wave values): the four files above plus none of the test files — tests were committed at planning and are locked.

Rule constants — copy verbatim:

```ts
export const PHOTO_RELEVANCE_RULE_VERSION = "1.0.0";

// One definition the placement lane (photo-gate.md, writer) and the rendered
// review (rendered-satellite-review.md, judge) state verbatim; check-photo-
// relevance-rule.ts refuses a drifted copy. Judged from bytes only — alt
// text, file names and prompts are never evidence.
export const PHOTO_RELEVANCE_RULE_TEXT =
  "A photo on a treatment or service page shows that treatment, its equipment, setting or result, and a generic wellness association fails; a setting or location photo passes only inside an identified setting or location section. A home page shows a credible spa or business setting and never presents stock as the actual clinic or staff. A location or landmark page shows the named place, its identity supported by what is visible plus page and provenance context. A different treatment, or an implied medical result the page does not claim, fails. Judge from the image bytes: alt text, file names and generation prompts are never evidence of content.";
```

## 5. Do-not

- Do not touch `verify-rendered-review.ts`, any `.md` doc, or any test file (planned tests belong to A; a red test that survives correct code is a mismatch returned, not a test edit).
- Do not make `photos` required or bump `REVIEW_RECORD_SCHEMA_VERSION` — pre-change records must parse (criterion 4).
- Do not rename the constants or reword the rule text — wave-2 docs and the copy check bind them verbatim.
- Do not change `loadPhotosFile` behavior or its cwd-relative schema path (frozen-bundle layout; implementation note in plan.md).
- Reasons and exceptions restated: schema bumps break criterion 4's pre-change parse; interface renames break wave-2 imports; test edits are reserved to A under the test rules. Exception for all of the above: a revised brief from A.

## 6. Steps

1. `satellite-review-records.ts`: `PhotoVerdict`, `SiteReview.photos?`, constants, `parsePhotoVerdicts` wired into `parseSiteReviewValue` (AC1, AC2, AC4).
2. `site-review.schema.json`: `photos` verdict array (AC3).
3. `site-dist.ts` + `satellite-site-capture.ts`: the three exports (AC5).
4. Run the targeted tests below; green = done (AC6).

Advisory size: ~4 files, under 16 turns.

## 7. Commands

Run from the worktree root; install deps first if `node_modules` is absent:

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
bun test --isolate ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts
bun run skills:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line; if run-check fails in the detached worktree, run the command plainly and paste its tail instead.

## 8. Done-when, evidence and report

Commit your chunk on the detached HEAD (message `feat(photo-relevance-review): site-review photo verdict field and relevance rule definition`) and return the commit id, changed files/reasons, pasted test results, limitations and unverified criteria in the four-line report format.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
