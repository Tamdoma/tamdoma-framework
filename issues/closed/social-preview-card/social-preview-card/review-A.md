# Review A: social-preview-card

- Base: `0e502866b988a0bd52a9a6b96a1a0455908561a5` (origin/main)
- Reviewed head: `270de7ff9d` (10 commits on `social-preview-card`)
- Verdict: **fix** (1 Fix, 4 Nits)

## Evidence reviewed

- Diff `0e502866b9..270de7ff9d`: 239 files; all planned surfaces present (social-card.ts, checkSocialImages + both call sites, emdash layout substitution tokens, write-profile mining, crawl-compare capture/fetch, docs, fixtures, tests).
- Implement proofs cited in `implementation/report.md`: verify-sitemap self-test exit 0, social-card 3/3, sitemap-emdash-gate 11/11, crawl-compare 8/8, run-gates 3/3, simple-banner 1/1, route-fidelity 3/3, spine 2/2, emdash suite 635/636 with the `served-page-proof` polls-timing flake retried green (inconsistent, both logs kept), `akrogon verify` green on head `5ab6bc4ee3` (the trailer-only empty commit `270de7ff9d` changes no code).
- Criteria 1–10: each maps to a green proof per the plan's table. Criterion 7's offer-route family is covered via the shared `getSeoMeta` fallback (plan note accepted — same code path; not a blocking gap).
- AREA.md: no `AREA.md` files in the reviewed diff.
- Docs: read `site-media-publish.md`, `convert.md`, `seo-structured-data.md`, both `verification-gates.json` against the changed behavior.
- Test-Change audit: 231 unique cited paths vs test-matched diff paths; `akrogon phase` citation guard passed at the check.review move.

## Fixes

### F1 — `convert.md` documents a `--design-system <design_system_path>` argument but the subroutine declares no such input

Realistic source: any operator or seat running the documented EmDash conversion. Consequence today: `convert.md` frontmatter (`inputs.required`/`optional`) names no `design_system_path`; the value is nowhere defined or produced for conversion — an EmDash project's tokens live outside the project, so nothing supplies it implicitly. A seat following the doc hits `SOCIAL_CARD_INPUT_MISSING:tokens.yaml` at step 4 and cannot resolve the placeholder from the declared interface. Hits: the subroutine contract itself (frontmatter is the input surface every documented placeholder must trace to) and by extension criterion 7/8's documented path to the card. Fix: add `design_system_path` to `inputs.optional` (mirroring `site-media-publish.md`, whose step the card shares), describing it as the design-system deliverable dir or `tokens.yaml` file.

## Nits

### N1 — `social-card.ts` treats an absent or non-light/dark/both `theme_mode` as light instead of halting

`scheme = tokens.meta?.theme_mode === 'dark' ? 'dark' : 'light'` silently defaults; plan D1 says other/missing is "treated as absent", and `meta.theme_mode` is exactly light|dark|both in generated tokens. Concern: a hand-written or stale tokens file missing `theme_mode` quietly renders on the wrong-scheme assumption. Deferred: generated tokens always carry the field, and if the light block is also absent the accent/onAccent halts still catch it. Promotion: show a real tokens file without `theme_mode` in production use.

### N2 — `inspectSocialImage` strips a `base` prefix without a segment boundary

For base `/docs`, a same-site URL `https://example.com/docsx/og.jpg` resolves the file as `dist/x/og.jpg` instead of `dist/docsx/og.jpg`, yielding a wrong `SOCIAL_IMAGE_MISSING` over a present file. Deferred: handcrafted URL path (Astro builds under base emit `base` with a boundary); no real page generator today produces `/docsx` URLs under base `/docs`. Promotion: a real fixture dist emitting such a tag.

### N3 — EmDash approved-origin read hides a malformed preferred record when the fallback parses

`verifyEmdashDist` tries `dist-static/.build-origin.json` then `dist/.build-origin.json` and uses the first parseable `site`; origin findings are pushed only when none parse. A `dist-static` record that is malformed JSON or carries an unusable `site` is silently bypassed while `dist` still parses — the gate proceeds under a degraded record with no finding. Deferred: requires a corrupted fixture state, and `assertDistRoot` already requires the completed dist-emdash record. Promotion: a real project where `dist-static` is hand-edited or corrupt.

### N4 — `seo-structured-data.md` says the gate wants tags "identical across pages"

The check requires `og:image` == `twitter:image` within a page; pages may carry different images (the `social-page-image-pass` fixture proves it). A reader could wrongly remove a valid per-page override. Deferred: doc wording only; the gate itself is correct. Promotion: an operator report that the wording caused a wrong change — or fold the wording fix into any nearby doc touch.

## Notes

- Both design-named deliberate breaks are covered by planned tests (og/twitter mismatch fixture; transport-vs-production identity assertion).
- One earlier review concern — `main().then(...)` on an async `verifyEmdashDist` returning findings — resolved: `main` awaits via `.then` before `process.exit`.
