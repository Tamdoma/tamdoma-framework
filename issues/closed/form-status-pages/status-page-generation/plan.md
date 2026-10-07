# Plan: status-page-generation

Synthesis direct from brief/design (`debate: "no"`). Leaf scope: `page-assembly-finalize` generates success/error pages from the project; byte-copy of kit pages ends; one shared lead script keeps lead-once/query-cleanup/no-direct-visit; transport comes from the resolved analytics config; attribution comes from the submission's `?form=` with no first-form default; project-owned pages are checked and reported, never overwritten.

## Decisions

- **D1 — Generation is a deterministic script, not agent templating.** New `scripts/generate-status-pages.mjs` under `dev-build-astro` is the executable core. `finalize/page-assembly-finalize` Step 8 invokes it instead of copying `kit/*.astro`. This mirrors the `reserve-offer.ts` precedent (subroutine declares contract, script encodes mechanics) and gives `run.js` real generated output to test (done-criterion 7).
- **D2 — One shared lead script, inlined per generated page.** New `kit/status-lead.js` is the canonical source. The generator inlines it into each generated status page's layout head slot (ahead of `gtm.js` execution, same position as today's seed) followed by `initStatusLead({ transport, forms })`. It keeps the current semantics: `sessionStorage['lead:'+formKey]` once-per-form-per-session, first load keeps params, repeat load strips `form`/`form_name`/`form_location` via `replaceState`, no-op without `?form=`.
- **D3 — Transport is stamped from config, never sniffed.** The generator reads `src/data/analytics.public.json`: `gtm_container_id` → `transport: 'gtm'` (push lead params to `dataLayer`), `ga4_measurement_id` → `transport: 'ga4-direct'` (`gtag('event','generate_lead', lead)`), absent/empty sink → `transport: 'none'` (no push). This is the LESSONS.md 2026-09-18 fix: `script[src*="gtm.js"]` probing encodes a load-order assumption; a stamped value survives consent-deferred injection because `dataLayer.push` queues regardless of when `gtm.js` loads.
- **D4 — No baked keys; attribution is the submission's.** `BAKED_FORM_KEY` machinery is deleted: per-form `thank_you_path` pages and the shared `/thank-you/` page behave identically — attribution reads `?form=` plus optional `form_name`/`form_location` params. The dead `data-form-key` write on `#main-content` (kit `thank-you.astro`:48, no reader) goes, including its `mpa-navigation` mirror (`FormKeyScript.astro`, page import, spec assertion at `form-archetype.spec.ts`:57).
- **D5 — Project-owned pages: preserve, check, report.** When a target `.astro` exists, the generator does not touch it. It greps the file for the required behavior (`initStatusLead` usage and `noIndex={true}` on the layout invocation) and emits a repair finding naming the owning page batch when a check fails. Per standing lens 3a this is a finding for the owner, not a HALT and not an overwrite.
- **D6 — The lead-trigger fixture becomes real generated Astro projects.** `test/lead-trigger/site/*.html` static grafting is retired (run.js:98 stops loading the kit file). Checked-in fixture project *inputs* (layout, components, page-data JSON, analytics sink, forms) plus the generator script produce the pages; `astro build` + the existing POST→302 stub + Playwright (trace on, video off, workers=1) prove behavior at the browser boundary, mpa-navigation style.
- **D7 — Doc/contract tokens preserved.** `offer-scoping/run-fixtures.ts` DOC_CONTRACTS greps `page-assembly-finalize.md` for `offer_slug` and `per-offer`; the rewritten Step 8 keeps both tokens and the additive-collection language. `outputs_written`/`outputs` frontmatter descriptions are updated to describe generated pages (contracts:verify reads them).

## Read-first paths

- `subroutines/finalize/page-assembly-finalize.md` — Step 8 (:199-220) emission contract, Step 6 form_entries, Step 7/10 indexability, `:314` checklist line naming `BAKED_FORM_KEY`.
- `kit/thank-you.astro` — `:31` script-tag transport sniff (stays as #170.1 negative fixture), `:48` dead formKey write (goes).
- `kit/form-error.astro` — current error page shape (layout + copy only).
- `scripts/reserve-offer.ts` + `subroutines/prep/offer-reservation.md` — script-backed-subroutine precedent.
- `test/lead-trigger/{run.js,e2e/lead.spec.ts,site/gtm-stub.js}` — current harness; the GTM stub emulating Page View trigger + dlv-var read is reusable.
- `test/mpa-navigation/` — real-Astro-project fixture precedent (astro.config, src/, `astro build`, Playwright). Also `FormKeyScript.astro` + `form-archetype.spec.ts`:57 cleanup targets.
- `subroutines/analytics/{apply-config,gtm,ga4-direct,consent-lifecycle}.md` — `analytics.public.json` sink keys, deferred-consent mechanics.
- `_shared/subroutines/forms/formspark.md` — `_redirect` shape (`?form=<key>`, `thank_you_path`, `&variant=`).
- `test/offer-forms/run-fixtures.ts` + `test/offer-scoping/run-fixtures.ts` — DOC_CONTRACTS literal conventions.
- `learnings/LESSONS.md` — esp. 2026-09-18 script-tag-mode-detection, 2026-09-29 red-baseline-fixture-note, 2026-10-05 leaf-worktree-needs-bun-install.

## Interfaces

- `generate-status-pages.mjs --project <path> --forms <json>` → writes `src/pages/{thank-you,form-error}.astro` and one page per distinct `thank_you_path`; prints a JSON report `{ written: [...], preserved: [{path, findings: [...] }] }`.
- Generator resolves from the project: layout path (the layout imported by existing `src/pages/*.astro`, convention `src/layouts/BaseLayout.astro` when ambiguous-free), its required `Props` (non-optional, no default) satisfied by prop-name key lookup in the page data file (`src/data/pages/<stem>.json`), `<html lang>` locale for record-keeping, `<main id>` landmark, an existing status component from `component_map`/components dir when present, else a minimal inline section fed by page-data copy. An unsatisfiable required prop is a `STATUS_PROP_UNSATISFIED:<prop>` finding; that page is not written.
- `initStatusLead({ transport: 'gtm'|'ga4-direct'|'none', forms: [{key,path,name}] })` — `forms` supplies configured names for lead enrichment; identity still comes from `?form=`.
- Kit `status-lead.js` exposes the function as a string-safe inline module; the generator stamps `transport`/`forms` into the emitted init call.

## Waves

### Wave 1 (independent paths)

| Unit | Owns | Criterion |
|---|---|---|
| U1 shared lead script + dead-write removal | `kit/status-lead.js` (new), `kit/thank-you.astro` (remove :48 block only — keep :31 seed as #170.1 fixture), `test/mpa-navigation/src/components/FormKeyScript.astro` (delete), `test/mpa-navigation/src/pages/thank-you.astro` (drop import/usage), `test/mpa-navigation/e2e/form-archetype.spec.ts` (drop :57 `data-form-key` assertion) | 4, 7 |
| U2 generator + finalize doc | `scripts/generate-status-pages.mjs` (new), `subroutines/finalize/page-assembly-finalize.md` (Step 8 rewrite, frontmatter `outputs_written`/`outputs` descriptions, validation checklist — replace BAKED_FORM_KEY lines, keep `offer_slug`/`per-offer` tokens), `SKILL.md` catalog row for page-assembly-finalize | 1, 2, 5, 6 |

### Wave 2 (needs U1 script + U2 generator landed)

| Unit | Owns | Criterion |
|---|---|---|
| U3 lead-trigger fixture rebuild | `test/lead-trigger/**` (fixture projects, specs, run.js, package.json devDeps) — shared test resource: the local HTTP server + Playwright run | 1–7 |

Fixture projects inside `test/lead-trigger/` (checked-in inputs, pages produced by the generator at run time):
- **F-A (gtm, shared path, variant layout):** layout with an extra required prop and `<main id="content">`, two forms sharing `/thank-you/`; consent-defer variant defers `gtm.js` injection until a `data-consent-accept` click. Proves criteria 1, 3(shared), 4(gtm, deferred-consent, reload, direct-visit), 5.
- **F-B (ga4-direct, distinct paths, non-EN):** `lang` non-English, localized page-data copy, two forms with distinct `thank_you_path`s. Proves criteria 2, 3(distinct), 4(ga4), 5.
- **F-C (no analytics, project-owned page):** no analytics sink; a project-authored `src/pages/thank-you.astro` lacking the lead init. Proves criteria 4(none), 6.

## Acceptance criteria → proof

| # | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `bun run test:lead-trigger` (F-A build+spec: generated pages render through the custom layout with its extra prop and `id="content"` main) | Hardcoded `BaseLayout`/`main-content` assumptions in generator | minutes | generator or F-A fixture change |
| 2 | same (F-B spec: localized strings + `lang`) | Copy hardcoded in generated pages instead of page data | minutes | generator or F-B fixture change |
| 3 | same (F-A: `?form=quote` on shared path → `form_name=quote`; F-B: each distinct path attributes its own form) | First-form default / baked-key attribution | minutes | lead script, generator, or spec change |
| 4 | same (F-A: gtm once-per-form, reload→0, direct→0, deferred consent→lead after accept; F-B: ga4-direct once; F-C: zero lead events) | Reload/direct-visit leak, transport mis-detection, missing deferred-consent delivery | minutes | lead script or Analytics fixture change |
| 5 | same (spec asserts `meta[name=robots][content=noindex]` on every generated status route, none via slot="head") | Robots emitted outside the layout contract | minutes | generator change |
| 6 | same (run.js asserts F-C authored file byte-unchanged and report carries the repair finding naming its owner) | Overwrite or silent acceptance of a non-conforming owned page | minutes | generator check change |
| 7 | `bun run test:lead-trigger` itself — run.js invokes the generator on fixture `src/` before `astro build`; the kit-copy/`templatePath` graft is deleted | Tests silently exercising kit bytes | minutes | run.js change |
| leaf checks | `bun run hooks:parity && bun run contracts:verify` | Frontmatter/contract drift from the rewritten Step 8 and SKILL.md row | seconds | any .md/frontmatter change |
| sibling suite | `bun run test:mpa-navigation` | Dead `FormKeyScript` reference or stale spec assertion | minutes | U1 file removals |

Restart boundaries: `run.js` treats each fixture project as one boundary (install → generate → `astro build` → serve → spec), so a rerun resumes at the fixture level; Playwright `workers:1`, trace on.

## Docs affected

- `subroutines/finalize/page-assembly-finalize.md` — Step 8, frontmatter outputs, validation checklist.
- `.claude/skills/dev-build-astro/SKILL.md` — `finalize/page-assembly-finalize` catalog row description.
- No other agent or human doc carries the retired copy semantics (`contracts.md`, `quickref.md`, `gtm.md`'s Pageview-trigger note all remain accurate).

## Notes for review

- Design wins over brief where they diverge: rendered look/wording is excluded (finished-site-review owns it); `thank-you.astro:31` stays as the #170.1 negative fixture — this leaf does not delete the file, only the `:48` dead write.
- Open limitation preserved: the GTM-side `generate_lead` Page View tag/trigger is container configuration documented in `analytics/gtm.md`, not something this leaf emits.
- mpa-navigation's thank-you page remains a project-authored fixture page exercising its own spec (noindex, sitemap omission, formspark wiring); only the dead `formKey` mirror is removed.

## Implementation notes (2026-10-07)

- **Copy schema** refines D6/D2 interface: page data files use the mpa-navigation shape — `meta.{title,description}`, `hero.{eyebrow,title,lead}`, `block.{heading,body}`, optional `home` label (inline fallback only). The generator passes `meta.title`/`meta.description`/`noIndex={true}` to the layout and looks up every other required layout prop by name in the data file (`data[prop]`, then `data.meta[prop]`), else `STATUS_PROP_UNSATISFIED:<prop>` and no write.
- **Status component contract** refines the "existing status component" input: convention `src/components/StatusPanel.astro`; when present the page emits `<StatusPanel data={data} />` (whole parsed page-data object); when absent the generator inlines the kit section fed by `hero`/`block`/`home` keys.
- **Layout/main-landmark resolution** refines the generator input: if `src/layouts/` holds exactly one `.astro`, use it; else prefer `BaseLayout.astro`; else majority vote over `import ... from '*/layouts/*.astro'` in `src/pages/`; none found → `STATUS_LAYOUT_MISSING` finding, no writes. Main landmark id is read from the layout's `<main id="...">` and recorded; absent → `STATUS_MAIN_LANDMARK_MISSING` finding, pages still written (the seed needs no main element now that the formKey write is gone).
- **Deferred-consent fixture mechanism**: `shared-gtm` carries `"defer_gtm": true` in `analytics.public.json`; its Analytics.astro renders an accept button with `data-consent-accept` and injects `gtm.js` only after click, modelling the consent-lifecycle deferred path.
- **Fixture layout**: `test/lead-trigger/projects/{shared-gtm,distinct-ga4,owned-none}` — each self-contained (own package.json/bun.lock, mpa-navigation precedent); run.js loops install → generate → `astro build` → serve → `playwright test e2e/<project>.spec.ts`.
