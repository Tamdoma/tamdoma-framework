# Plan: photo-relevance-review

Rendered review judges every entry of an affected site's current `06-images/photos.json` against its built page and the dist asset that page references for it. One `photo` verdict per entry: entry index, url_path, asset href, rule version, pass/fail, one line on what the image shows. A `PHOTO_VERDICTS_INVALID` halt refuses reviews whose verdicts do not cover exactly the current entries or whose binding does not match what ships. A fail verdict routes through the existing `PHOTO_REPAIR_REQUIRED`, whose message now names the re-place route.

## Read-first

- Brief/design state: `issues/open/photo-relevance-review/photo-relevance-review/{brief,design}.md`
- Grounding index: `docs/reference-index.md` (read at planning; lessons at `learnings/LESSONS.md` — applied: `bun test` needs `./` prefix; leaf artifacts live in the registered checkout, not the worktree)
- `claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — per-site freshness loop, `mergeReviewFindings`, `requireMeasuredJudged` shape
- `.claude/skills/_shared/libraries/satellite-review-records.ts` + `site-review.schema.json` — record contract, `PhotoVerdict` home, rule constants home
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadPhotosFile` (photos.schema.json-validated loader; the leaf exports it, no second parser), `copyHashedAsset` naming (`/assets/<slug>.<sha256[0:16]>.<ext>`)
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` — `readSitemap` (rows carry `slug`), `capturePageSet` (same-kind pages skipped), `pageDistFile` (url_path → dist file)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `writeReviewNetwork`/`stageReviewNetwork`/`expectVerifyHalt`/`photoCycle` fixture spine, `--only` filter
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`, `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`, `.claude/skills/test-rendered-satellite-batch/SKILL.md`
- `.claude/skills/design-satellite-homepage/scripts/check-design-instructions.ts` — the copy-check precedent (`checkSubroutines` + `design-instructions.test.ts` + `--check-subroutines` CLI)
- `.claude/skills/dev-render-satellite/schemas/photos.schema.json` — entry shape (`file`, `page` slug, `placement`, `target`, `decorative`, `alt?`)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites` (open cycle entries)
- Fixture peer record for the pre-change parse case: `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/review/accept/site-1/site-review.json`

## Decisions

- **D1 — additive field, no version bump.** `SiteReview` gains `photos?: PhotoVerdict[]`, optional at record and parser level. `site-review.schema.json` adds `photos` as an optional array of six-field objects (`entry_index` non-negative int, `url_path` non-empty string, `asset_href` matching `^/`, `rule_version` non-empty string, `result` pass|fail, `shows` non-empty string). An affected review with absent/empty `photos` is refused by the gate when the site has entries, so the field does not need a schema version bump; a peer review written before this change parses unchanged. Answers the design's open question in favour of the additive field over a version bump that accepts the prior version: peers never carry the field and affected sites get verdicts on their next review (fix forward).
- **D2 — one code-held rule, two verbatim copies, one check.** `satellite-review-records.ts` exports `PHOTO_RELEVANCE_RULE_VERSION = "1.0.0"` and `PHOTO_RELEVANCE_RULE_TEXT` (single definition). `rendered-satellite-review.md` (judge) and `photo-gate.md` (writer/placement agent) each carry the text and the version verbatim. New script `.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts` exports `checkPhotoRuleSubroutines(paths?)` returning failure lines and a `--check-subroutines`-style CLI; its bun test inside `test:audit-satellite-network` (the destination's checks) refuses a drifted copy or version. Verdict `rule_version` equality is checked in verify against the constant, never baked into the JSON schema.
- **D3 — verify reuses the photos loader and sitemap, reads dist directly.** `site-dist.ts` exports `loadPhotosFile` unchanged (schema-validated entries + `_content_hashes`; verify uses `entries` only — placement staleness is `site-dist`'s contract, not verify's). `satellite-site-capture.ts` `SitemapPage` gains `slug?: string` (rows already carry it; `loadPhotos` joins `entry.page` to `page.slug` the same way) and exports `pageDistFile`. No new parsers.
- **D4 — verdict gate on fresh affected reviews only.** Inside the existing per-site loop, after `requireMeasuredJudged` in the fresh-affected branch, `await requirePhotoVerdicts(siteRoot, siteId, review)` halts `GateHalt("PHOTO_VERDICTS_INVALID", "site=<id> entry=<n>: <reason>")` on: missing/extra/duplicate entry coverage; verdict `url_path` not the entry's sitemap `url_path` (self-evident consistency — the same page binding the href check uses); `asset_href` absent from the entry's built page HTML (attribute/url() refs, exact match); dist asset sha256 ≠ sha256 of `06-images/pages/<slug>/<file>` (catches a source swapped after build); `rule_version` ≠ `PHOTO_RELEVANCE_RULE_VERSION`; a `fail` verdict while review `result` is `pass` or without a `photo` finding for the same `entry_index`. Peers are exempt exactly as for `requireMenuOpenEvidence`. No entries ⇒ no verdicts needed and any verdict present is refused.
- **D5 — route text on the existing halt.** `mergeReviewFindings`' `PHOTO_REPAIR_REQUIRED` keeps its `site= photos= entry=` prefix and gains the re-place route: re-place through the photo gate `--reply done --placements`, then rebuild and rendered review. No new halt family, no repair queue.
- **D6 — docs state the judge's boundary, the batch gets read-only photo inputs.** `rendered-satellite-review.md`: one verdict per *current* `photos.json` entry judged from the built page and the asset bytes it references (verdict `asset_href` is the `/assets/<slug>.<hash16>.<ext>` whose bytes match the entry's source file and the page references — the reviewer derives it like `copyHashedAsset`, never from filename guessing); alt, file names and prompts are not evidence; a fail verdict maps to the existing `photo` finding. `test-rendered-satellite-batch/SKILL.md` Work narrows the never-read line to allow read-only `06-images/photos.json`, the sitemap rows of its placed pages, and the built pages and assets those entries resolve to; every write restriction stays. `rendered-review-verify.md` halt list gains `PHOTO_VERDICTS_INVALID` and the route wording.
- **D7 — proof at the owning boundaries.** New cases in `run-fixtures.ts` (fixture networks, `--only photo`) for the gate; `photo-verdicts.test.ts` for `requirePhotoVerdicts` mechanics and the route message; `photo-relevance-rule.test.ts` for the copy check and doc tokens; `all-kind-review.test.ts` for the record contract. No model run, browser or live run; verdicts are hand-written fixtures proving mechanics only. Catch rate stays unproven — named limit.

## Interface

```ts
// satellite-review-records.ts
export const PHOTO_RELEVANCE_RULE_VERSION = "1.0.0";
export const PHOTO_RELEVANCE_RULE_TEXT = "<rule text>";
export interface PhotoVerdict {
  entry_index: number;
  url_path: string;
  asset_href: string;
  rule_version: string;
  result: "pass" | "fail";
  shows: string;
}
// SiteReview.photos?: PhotoVerdict[]

// site-dist.ts
export function loadPhotosFile(siteRoot, siteId): { entries: PhotoEntry[]; contentHashes: Record<string,string> }

// satellite-site-capture.ts
SitemapPage.slug?: string
export const pageDistFile: (urlPath: string) => string

// verify-rendered-review.ts
export async function requirePhotoVerdicts(siteRoot: string, siteId: string, review: SiteReview): Promise<void>
// GateHalt code PHOTO_VERDICTS_INVALID, message "site=<id> entry=<n>: <reason>"

// check-photo-relevance-rule.ts
export function checkPhotoRuleSubroutines(paths?: Record<string, string>): string[]
```

## Rule text (draft for D2; U3 lands the verbatim copies)

`PHOTO_RELEVANCE_RULE_VERSION = "1.0.0"`. `PHOTO_RELEVANCE_RULE_TEXT` (single paragraph; both subroutines carry it verbatim):

> Photo relevance rule — a photo on a treatment or service page shows that treatment, its equipment, setting or result, and a generic wellness association fails; a setting or location photo passes only inside an identified setting or location section. A home page shows a credible spa or business setting and never presents stock as the actual clinic or staff. A location or landmark page shows the named place, its identity supported by what is visible plus page and provenance context. A different treatment, or an implied medical result the page does not claim, fails. Judge from the image bytes: alt text, file names and generation prompts are never evidence of content.

## Checklist — waves

### Wave 1

**U1 — record contract + rule constants + read surface**
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (`PhotoVerdict`, `SiteReview.photos?`, verdict parser, `PHOTO_RELEVANCE_RULE_VERSION`, `PHOTO_RELEVANCE_RULE_TEXT`)
- `.claude/skills/_shared/libraries/site-review.schema.json` (optional `photos` verdict array)
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (export `loadPhotosFile`)
- `.claude/skills/_shared/libraries/satellite-site-capture.ts` (`SitemapPage.slug?`, export `pageDistFile`)
- Tests: `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (criterion-4 block)
- Prerequisite for: U2 (verify imports), U3 (rule constants, loader export)

### Wave 2 (parallel; both depend on U1)

**U2 — verdict gate + route message**
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (`requirePhotoVerdicts` export, call in fresh-affected branch, `PHOTO_VERDICTS_INVALID`, `PHOTO_REPAIR_REQUIRED` route text)
- `.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts` (new)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (fixture photo staging, `photoAssetHref`, `writePhotoVerdicts`, `photoCycle`, e2e cases)
- Prerequisite for: none within the leaf

**U3 — rule definition copies + docs**
- `.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts` (new)
- `.claude/skills/test-rendered-satellite-batch/SKILL.md` (read-only photo inputs)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (verdict step, verdict fields, fail→`photo` mapping, rule verbatim, review example gains `photos`)
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` (placement agent instructions carry the rule verbatim)
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (halt list + verdict binding description)
- Tests: `.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` (new)
- Prerequisite for: none within the leaf

Docs checklist (criterion doc line): `rendered-satellite-review.md`, `photo-gate.md`, `rendered-review-verify.md`, `test-rendered-satellite-batch/SKILL.md` — one line each above. No other agent or human doc touches the verdict contract: `composition-slot-audit.md`, `rendered-satellite-variety.md` and `dev-render-satellite/subroutines/phases/run.md` mention photos only for unrelated checks and stay unchanged.

## Criterion verification

### C1 — affected-site verdict binding
- Observation: `verifyRenderedReview` over a staged network (site-1 affected via open cycle; two `article` pages of which the real `capturePageSet` captures only `/laser`). State before: no `PHOTO_VERDICTS_INVALID` exists; after: the named halt fires per violation and a covering set accepts.
- Command: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo'` (e2e) plus `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/photo-verdicts.test.ts` (mechanics at the same boundary). Size: minutes / seconds.
- Product failure caught: a reviewer skipping the uncaptured page's entry, hallucinating an entry, naming a href off another page, judging a stale build, or copying a stale rule version — each reaches production as a verdict the gate cannot trust; the halt stops the gate before any envelope.
- Rerun trigger: any change to verdict checks, the photos loader, `pageDistFile`, or `requirePhotoVerdicts` wiring.
- Condition trace (per skill rule): every refusal condition a decision could break has a case run where the checked state lives (the same `requirePhotoVerdicts` call). Coverage, phantom entry, wrong `url_path`, href absent, swapped bytes, wrong version — one unit case + one e2e case each. `url_path` self-check has no brief requirement; it is D4's own consistency leg and gets a unit case only (traced: cheap, same boundary).
- Deliberate-break note (design): comparing the verdict href against any dist asset instead of the entry's built page is caught by `photo verdicts naming an asset absent from the entry built page` — twin entries share source bytes so only the page binding can fail it; the unit twin mirrors it.

### C2 — fail routing and message
- Observation: `mergeReviewFindings`/`verifyRenderedReview` over the staged fail-verdict review. Before: `PHOTO_REPAIR_REQUIRED` names site/photos/entry only; after: the message names the re-place route, and the two refusal shapes halt `PHOTO_VERDICTS_INVALID` before merge.
- Command: same two commands as C1 (`--only 'photo'` covers `photo verdicts ... PHOTO_REPAIR_REQUIRED`; unit file carries the message-token test). Size: minutes / seconds.
- Rerun trigger: `mergeReviewFindings` or verdict-consistency changes.

### C3 — peer and empty exemptions
- Observation: envelope acceptance. Before: peers need no verdicts (already true); after: unchanged, proven so the affected-only wiring cannot regress. site-2 carries its own `photos.json` entries — the exemption is peer status, not an empty set. Empty `photos.json` on an affected site accepts with and without `photos: []`.
- Command: `bun ./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'photo'` — both exemption cases ride the same run (`a peer review without photo verdicts...`, `an affected site whose photos.json has no entries...`). Size: minutes.
- Rerun trigger: the affected/peer split or `requirePhotoVerdicts` insertion point changes.

### C4 — record writer/parser contract
- Observation: `parseSiteReviewValue`/`writeSiteReview` over hand-written values plus the checked-in pre-change peer fixture review. Before: `photos` ignored/refused; after: valid verdicts round-trip, malformed verdicts refuse `SITE_REVIEW_INVALID` naming `photos[i].<field>`, pre-change records parse.
- Command: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`. Size: seconds.
- Rerun trigger: record contract changes.

### C5 — rule copies, docs and batch access
- Observation: `checkPhotoRuleSubroutines()` over the live subroutine files; token asserts over the three edited docs plus the batch `SKILL.md`. Before: no rule text exists anywhere; after: verbatim copies, the verdict field names, the non-evidence statement and the narrowed batch restriction.
- Commands: `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/photo-relevance-rule.test.ts` and `bun ./.claude/skills/test-audit-satellite-network/scripts/check-photo-relevance-rule.ts --check-subroutines`. Size: seconds.
- Rerun trigger: any edit to the two subroutine rule copies or the rule constants — `test:audit-satellite-network` (inside `framework:verify:core`/`cheap` chain via `merge_checks → akrogon verify`) refuses drift.

## Red evidence at planning (akrogon run-check logs under `implementation/`)

- `check photo-verdicts-c12-mechanics` — `SyntaxError: Export named 'requirePhotoVerdicts' not found in module .../verify-rendered-review.ts` (whole file red: the export and constants do not exist).
- `check photo-rule-c5-check` — `Cannot find module '../scripts/check-photo-relevance-rule'` (script and constants absent).
- `check photo-verdicts-c4-records` — 17 pass, 6 fail: round-trip and all five malformed-verdict refusals fail (`photos` ignored by the parser today).
- `check photo-verdicts-c123-gate` — 8 FAIL: every refusal case hits `verifyRenderedReview did not halt`; the route case hits `halt message misses --reply done`. Positives pass vacuously (no checks exist).
- `check photo-verdicts-c123-gate-tempedit` — temporary edit (reverted): unconditional `throw GateHalt("PHOTO_VERDICTS_INVALID", site=... entry=0 ...)` in the review loop turned every positive case red — cover, peer, empty, and both existing photo cases — proving the cases catch a "demand verdicts everywhere/never" violation. Reverted; `git diff` confirms the file is clean.
- Condition red via temporary edit: covered by the tempedit run above for the affected/peer/empty boundary decisions. Remaining refusal cases are red by absent feature; their assertion details (`PHOTO_VERDICTS_INVALID`, `entry=<n>`, href text, `0.0.0`) pin the real reasons so a halt for the wrong reason cannot pass.

## Notes and limits

- Limit preserved: catch rate of the model reviewer is unproven; a real-size check is pending on the next network reaching rendered review (brief's stated limit).
- Conflicts: none found between brief and locked design.
- `satellite-review-records.test.ts` is orphaned from a prior leaf (references `p2`/`assignment` kinds no longer in the contract, run by no package script); this leaf leaves it untouched — new record cases live in `all-kind-review.test.ts` inside `test:audit-satellite-network`.
- `SitemapPage.slug` is optional: pre-photo fixture sitemaps (`writeReviewGapSite`) omit slugs; an entry naming a slug absent from the sitemap is a real defect and halts `PHOTO_VERDICTS_INVALID`.
- No credentials required: `akrogon status` shows no `Missing:` lines, `env_names` is empty, no grants needed (all checks are local bun runs).

## Implementation notes

- 2026-11-08: check.repair B runs the existing rule-copy CLI first in `framework:verify:cheap`, as required by design's single-rule decision that the check run inside destination `checks`; the existing core-only test wiring does not reach leaf checks.
- 2026-11-08: `loadPhotosFile` resolves `photos.schema.json` cwd-relative by design (frozen-bundle layout); verify imports it unchanged — production runs from the repo root and the bun tests run with cwd at a scratch root whose `.claude` symlinks to the checkout, so the schema resolves identically. No path fix in this leaf.
- 2026-11-08: check order inside `requirePhotoVerdicts`: coverage (missing/extra/duplicate index) → per-verdict url_path → href presence in the entry's built page → dist-vs-source byte equality → rule_version → fail-consistency. One halt per review naming the first violation; `entry=<n>` is the verdict's `entry_index` (or the missing entry's index for coverage).
- 2026-11-08: an absent `photos` parses to `undefined` (not `[]`); verify treats `undefined` and `[]` identically, so no normalization. A non-array `photos` refuses `SITE_REVIEW_INVALID` at `photos`.
- 2026-11-08: delegated waves — U1 (wave 1, one worker), U2+U3 (wave 2, two workers, disjoint paths, no shared test resource).
