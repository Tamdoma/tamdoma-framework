# Review A: status-page-generation

Base: `09f8b8047` | Reviewed head: `74ab2a1d2` | Slot: A | Phase: check.review (initial)

## What the diff does

- `kit/status-lead.js` (new): canonical `initStatusLead({transport, forms})` — session flag per `?form=` key, param strip on repeat, stamped transport (`gtm`→dataLayer push, `ga4-direct`→gtag event, `none`→no push), `form_name`/`form_location` passthrough, `forms` list for name enrichment.
- `kit/thank-you.astro`: only the `:48` `dataset.formKey` block removed; `:31` seed kept byte-identical as the #170.1 negative fixture (verified present).
- `scripts/generate-status-pages.mjs` (new): layout resolution, Props-satisfaction from page data, StatusPanel convention, transport stamping from `analytics.public.json`, project-owned preserve+`STATUS_PAGE_REPAIR` findings, `--self-test` (24 checks).
- `page-assembly-finalize.md` Step 8 + frontmatter + checklist rewritten for generation (offer_slug/per-offer tokens preserved — 9 hits vs 8 at base).
- `test/lead-trigger` rebuilt as three real Astro projects generated per-run (D6/D7), plus deferred-consent build phase. `mpa-navigation` FormKeyScript mirror removed.

## Done-criteria check

| # | Evidence | Verdict |
|---|---|---|
| 1 extra prop + `id="content"` | shared-gtm spec `through-the-project-layout`: `main#content`, `orgName` rendered in header/title | proved |
| 2 localized copy | distinct-ga4 `lang="fr"`, `Merci pour votre message` through `StatusPanel` | proved |
| 3 attribution | shared path: `form_name=quote`+`form_location=hero` on second submit; distinct paths attribute own forms | proved |
| 4 once/session, transports | gtm 1-per-form, reload→0, direct→0; deferred: lead queued pre-consent, delivered after accept (`gtmHits==0` before click); ga4 via dataLayer args; none → dataLayer empty | proved |
| 5 noindex via layout | every spec asserts `meta[name=robots][content=noindex]` count=1 | proved |
| 6 owned page preserved + reported | run.js byte-identical check + `STATUS_PAGE_REPAIR:…initStatusLead:page-batch` report assert | proved |
| 7 generated output | run.js deletes generated targets, invokes generator before each `astro build`; kit graft deleted | proved |

## Verification rerun (this seat)

- `node scripts/generate-status-pages.mjs --self-test` → PASS, 24 checks.
- `bun run test:lead-trigger` → `lead-trigger: ok`, 6/6 browser tests, exit 0.
- `bun run test:mpa-navigation` → `ok`, 15 gates pass.
- `bun run hooks:parity` 17/17; `bun run contracts:verify` ok (warnings pre-existing in `test-audit-backlink-portfolio`).

## Checks of specific concerns

- No `BAKED_FORM_KEY`, `data-form-key`, or `dataset.formKey` remnants outside `offer-forms`/`verify-offer-tracking` (unrelated `formKey` naming).
- `git show` of kit/thank-you.astro confirms the head seed block (the `script[src*="gtm.js"]` sniff) is intact for #170.1.
- `sources` note in Step 11: `pattern-page-map-writer.cjs`/`verify-page-map.js`/`page-map/index.ts` accept arbitrary strings; `cast-draft-changelog link-check.ts` only reads them for set membership.
- Generated fixture pages are correctly `.gitignore`d per project and regenerated deterministically each run.

## Findings

### Nits

**N1 — Offer-page `prerender` gap inherited, still latent.** `generate-status-pages.mjs` never emits `export const prerender = true`, but offer-bound runs reserve `src/pages/<slug>/thank-you.astro` which `page-assembly.md:415` requires to carry `prerender`. Only reachable if an offer's batch fails to write its thank-you while its entries still reach finalize (the batch owns the file normally, and the old byte-copy had the same gap). No realistic trigger in the diff's tested paths; deferred because the fixture and offer contract make the batch the normal writer. Promotes to Fix if a run is observed producing an offer thank-you via the generator.

**N2 — `sources` field gains a non-path string.** Step 11 instructs recording the `STATUS_PAGE_REPAIR` note inside `.page-bindings.json` `sources`, a path-list elsewhere. Schema is `string[]` so it validates, and the one consumer that resolves paths (`link-check.ts`) only intersects it with changed-file sets where a `STATUS_PAGE_REPAIR:...` string can never match. Deferred: today's consumers tolerate it; promotes to Fix if a consumer ever treats `sources` entries as readable paths.

## Verdict

**ready** — all done-criteria proved at the browser boundary on generated output; checks green; two deferred Nits, neither with a concrete consequence today.
