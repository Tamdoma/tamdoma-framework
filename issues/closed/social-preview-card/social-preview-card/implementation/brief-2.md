# Sub-brief 2: shared social-image checker, static branch — U2

Worktree: `/home/ivan/.akrogon/worktrees/framework/social-preview-card-u2` (detached at `67cc870e`, leaf `social-preview-card`, repo framework).

## 1. Goal

Implement plan decisions D3, D5, D6(partial: `verifyDist` call + `checkSocialImages` export + the `verifyEmdashDist` call), D10(partial: dev-build-astro `verification-gates.json`). One shared social-image checker inside the existing blocking `sitemap-shape` gate: every built HTML page except 404, noindex included, carries exactly one non-empty `og:image` and one `twitter:image`, absolute http(s), identical, same-site, resolving to a real file whose bytes are JPEG/PNG ≥1200×630 ≤8 MB. Brief done-criteria 4, 5, 6 (static side; criteria 7–10 are U3's, not yours).

## 2. Numbered acceptance criteria

1. `node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test` exits 0: all existing cases pass AND the 14 new `social-*` cases behave: 13 fail cases each exit 1 printing their expected `SOCIAL_*` code, `social-page-image-pass` exits 0.
2. The EmDash call path: `verifyEmdashDist` reads the approved static origin `site` from `<project>/dist-static` (else `<project>/dist`) `.build-origin.json` and runs the same check over `*.html` under dist-emdash minus `404.html`. You will not prove this (U3's gate tests do) but you must implement it correctly for U3.
3. Each finding names page route, tag, URL, property and a fix hint, matching the existing `CODE:route:tag:expected=…:actual=…` style.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (whole file: `HEAD_TAGS`, `checkHeadTags` early-continue-on-noindex — your check must NOT skip noindex —, `expectedPages`, `verifyDist`, `verifyEmdashDist`, `selfTest`, `parseDistRoot`/`assertDistRoot`)
- `.claude/skills/_shared/libraries/file-route/index.js` (`readUrlPolicy` → `{site, base, format, trailing_slash}`; `fileUrl`)
- `scripts/fixtures/sitemap/` under the skill — fixtures already carry tags + real `og-image.jpg`; `social-*` fixtures carry one defect each; `patch-social-tags.ts` is the committed tool that did it.
- `package.json` root deps: `sharp@0.35.4` for byte decode (this is a `.js` CJS file — `require("sharp")` is already used at the repo root? verify; if sharp fails to load under plain `node`, use `sharp` anyway — `test:sitemap-shape` runs `node` and the lockfile has sharp for node too).

## 4. Change list and needed interfaces

Owned paths:

- EDIT `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` only for the checker + call sites + module.exports. (The `selfTest` cases array is already committed — do not edit it further.)
- EDIT `.claude/skills/dev-build-astro/verification-gates.json` — extend the `sitemap-shape` gate description with one sentence covering the social check.

Interface (locked by plan):

```js
checkSocialImages(distPath, pages, urlPolicy) → string[]   // findings
// pages: [{filePath, rel, route, noindex}]  route = "/about" style, noindex informational
// urlPolicy: {site, base}
```

Rules per page: exactly one `og:image` and one `twitter:image`; missing/empty → `SOCIAL_TAG_MISSING`; duplicates → `SOCIAL_TAG_DUPLICATE`; values must be absolute `http(s)` (relative and protocol-relative `//host/…` rejected) → `SOCIAL_TAG_ABSOLUTE`; og≠twitter → `SOCIAL_TAG_MISMATCH`; URL host ≠ `new URL(urlPolicy.site).host` → `SOCIAL_TAG_REMOTE`. For each valid unique URL (cache decode per URL in a Map): pathname minus a non-root `base` prefix must map to a file under distPath → `SOCIAL_IMAGE_MISSING`; bytes decoded by sharp: format jpeg|png else `SOCIAL_IMAGE_FORMAT`; width ≥1200 and height ≥630 else `SOCIAL_IMAGE_SMALL`; byte size ≤8 MB else `SOCIAL_IMAGE_LARGE` (check size first — a >8 MB file still decodes). Each finding ends with a short fix hint (`:fix=…` or a trailing phrase) naming the repair, e.g. "set og:image to an absolute same-site URL" / "write the image to dist at this path".

`verifyDist`: after `checkHeadTags` collects its findings, build `pages` from `records` filtered to those where `routeFilePath` returns a file and `route !== '/404'` (noindex stays — criterion requires it), call `checkSocialImages(distPath, pages, {site: policy.site, base: policy.base})`, push into `blocking`. The checker must be sync or the call sites need `await` — the file is sync today; sharp metadata is async. Cheapest correct option: make the two affected entry points (`verifyDist`, `verifyEmdashDist`) async and `await` them in `expectStatus`/main (the self-test calls `verifyDist` directly — adapt `expectStatus`/`selfTest` to async). Alternative acceptable: `sharp(file).metadata()` via `await` is unavailable in sync code, so async call sites it is — keep `checkSocialImages` async and `await` it.

`verifyEmdashDist`: collect `*.html` under `distPath` recursively, minus `404.html`, building pages with `rel`/`route` (route = `"/" + rel` minus `.html`, index → `/`); read `<project>/dist-static/.build-origin.json` then `<project>/dist/.build-origin.json`, take `site` (string, non-empty) as the approved origin; absent/unreadable/missing `site` → `SITEMAP_ORIGIN_MISSING`/`SITEMAP_ORIGIN_MALFORMED` findings naming the tried path (reuse the readJsonInput helper pattern). Call `checkSocialImages(distPath, pages, {site: approvedSite, base: '/'})` and push findings into `findings`. Gate the page collection on the html files existing; a dist-emdash with no HTML contributes no pages (older fixtures keep passing).

Must land first: nothing. Shared test resource: `verify-sitemap.js` is also written by U3 — U3 runs after you, no conflict now.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture, or `patch-social-tags.ts` — locked; a red test is a code bug or a mismatch back to A.
- Do not touch `checkHeadTags`, sitemap logic, `findLocProblems`, or `HEAD_TAGS` — out of scope; social tags are checked separately so noindex pages keep their HEAD rules and gain the social rule.
- Do not touch `dev-build-emdash/` scripts, `kit/emdash/pattern-emdash-layout.astro`, or `dev-build-emdash/verification-gates.json` — U3 owns them.
- Do not skip 404 inside the checker — the callers exclude 404 when building `pages`.
- Return a mismatch instead of changing the interface or scope; the exception is a revised brief from A.
- Restated: locked tests/fixtures stay; sibling code and other units' paths are returned as mismatch.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree (sharp + node-html-parser needed).
2. Confirm `node -e "require('sharp')"` loads under plain node in the worktree (the gate runs under node in `test:sitemap-shape` but also under bun via `akrogon run-check`; if plain-node sharp fails, report a mismatch immediately — do NOT work around with sync hacks).
3. Implement `checkSocialImages` + the two call sites + async plumbing; export it from `module.exports`.
4. Run the self-test command until green.
5. Edit `verification-gates.json` description.

Advisory size: ~2 files, under 20 turns.

## 7. Commands

- `akrogon run-check --name sitemap-shape -- node .claude/skills/dev-build-astro/scripts/verify-sitemap.js --self-test`
- `akrogon run-check --name sitemap-emdash-gate -- bun test ./.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts`  (your `verifyEmdashDist` change affects this suite's new cases — it should go from 6 failures to 0; if it does not, fix your emdash call path, not their tests)

Run only these. `akrogon verify`, criterion proofs and `checks` belong to A.

## 8. Done-when, evidence and report

Both commands green through cited `check` lines; commit(s) on detached HEAD containing only owned paths; report the commit ID. No `Test-Change:` trailers (you touch no test path).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
