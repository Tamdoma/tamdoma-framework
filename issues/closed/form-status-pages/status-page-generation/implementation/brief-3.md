# Brief 3 (unit U3, wave 2): lead-trigger fixture rebuild on generated output

## 1. Goal

Rebuild `test/lead-trigger` so the suite runs generated status pages, not kit bytes (done-criterion 7). The new fixture is a set of real Astro projects whose status pages are produced by `scripts/generate-status-pages.mjs` at run time, built with `astro build`, served over local HTTP, and proven in headless Chromium. Plan decisions D1–D7. Leaf: `status-page-generation` under `form-status-pages`.

Base already landed: `kit/status-lead.js` (read it — its `initStatusLead({transport, forms})` contract is authoritative), `scripts/generate-status-pages.mjs` (read it — its flags, page-data schema, transport stamping, and `STATUS_*` findings are authoritative; run `node .claude/skills/dev-build-astro/scripts/generate-status-pages.mjs --self-test` to see expected behavior).

## 2. Acceptance criteria

Each AC names the brief criterion it proves.

1. (DC1) Project `projects/shared-gtm/` has a layout `src/layouts/BaseLayout.astro` that requires a prop beyond `title`/`description`/`noIndex` (e.g. `orgName: string`, populated from page data) and uses `<main id="content">` (not `main-content`). Generated `thank-you`/`form-error` pages build and render through that layout with the prop value and landmark present in the served DOM.
2. (DC2) Project `projects/distinct-ga4/` uses `lang="fr"` on `<html>` and French copy in `src/data/pages/*.json`; the built pages serve the localized strings.
3. (DC3) `shared-gtm`: two forms POST→302 onto `/thank-you/?form=contact` and `/thank-you/?form=quote&form_location=hero`; the second submission's lead carries `form_name=quote`/`form_location=hero` — no first-form default. `distinct-ga4`: two forms with distinct `thank_you_path`s (`/merci/contact/`, `/merci/devis/`); each lead attributes its own form.
4. (DC4) `shared-gtm` (transport gtm via `analytics.public.json` `gtm_container_id` + GTM snippet): exactly one `generate_lead` per form per session; reload strips `form=` params and adds no lead; direct visit adds none; with `defer_gtm` (sink key `"defer_gtm": true` rendered by the project's own `Analytics.astro` — accept button `data-consent-accept` injects gtm.js only after click) the lead still lands after consent, proving stamped transport works when injection is deferred. `distinct-ga4` (transport `ga4-direct` via `ga4_measurement_id`): one lead per form. `owned-none` (no sink): zero lead events of any kind.
5. (DC5) Every served status route across all projects carries `<meta name="robots" content="noindex">` in head and no robots meta outside the layout's contract.
6. (DC6) `owned-none/src/pages/thank-you.astro` is a project-authored file WITHOUT the lead init. `run.js` asserts the file is byte-identical after generation and that the generator's JSON report contains a `STATUS_PAGE_REPAIR` finding for it.
7. (DC7) `run.js` no longer reads `kit/thank-you.astro` or grafts a seed block; it runs the generator on each project before `astro build`. `site/` static HTML is deleted; `site/gtm-stub.js` may be kept and moved under the project that uses it.
8. `run.js` still: `bun install` per project when `node_modules` missing, serves each `dist/` over 127.0.0.1 with the same POST `/formspark-stub` 302 handler, runs Playwright per project (`bunx playwright test e2e/<project>.spec.ts --config` or equivalent), lists trace zips, fails non-zero on any failure.
9. `bun run test:lead-trigger` passes end to end.
10. One deliberate break turns a spec red, shown in your report (e.g. flip a `form_name` expectation, observe the failure, revert).

## 3. Read-first

- `.claude/skills/dev-build-astro/kit/status-lead.js`, `scripts/generate-status-pages.mjs` (current behavior — transport keys, page-data schema, findings, `--status-lead`)
- `.claude/skills/dev-build-astro/test/lead-trigger/**` (current harness: `run.js`, `e2e/lead.spec.ts`, `site/gtm-stub.js`)
- `.claude/skills/dev-build-astro/test/mpa-navigation/` (real-project precedent: `package.json` astro 7.3.3 + playwright 1.63.0 devDeps, `astro.config.mjs` with `site:` + sitemap optional, `src/layouts/BaseLayout.astro` Props/`noIndex` pattern, `src/components/Analytics.astro` shape, `src/data/pages/thank-you.json` copy shape)
- `subroutines/finalize/page-assembly-finalize.md` Step 8 (the emission contract the generator implements)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns: `.claude/skills/dev-build-astro/test/lead-trigger/**` entirely. May delete `site/*.html`, `site/thank-you/`, old `e2e/lead.spec.ts`.

Layout: `test/lead-trigger/projects/{shared-gtm,distinct-ga4,owned-none}/` each self-contained: `package.json`, `bun.lock` (run `bun install` to create), `astro.config.mjs` (static output, `site: 'http://localhost'` or equivalent), `src/layouts/`, `src/components/`, `src/data/pages/*.json`, `src/data/analytics.public.json` (except owned-none), `src/pages/{contact,quote,...}.astro` with Formspark-style forms POSTing to `/formspark-stub` with `_redirect` query strings, `e2e/` or spec files per project.

`analytics.public.json` shapes: shared-gtm `{"gtm_container_id":"GTM-FIXTURE","spa_mode":false,"defer_gtm":true|false}`; distinct-ga4 `{"ga4_measurement_id":"G-FIXTURE","spa_mode":false}`. GTM snippet and consent deferral live in each project's own `Analytics.astro` — hand-write the minimal shape; the generator doesn't emit it. For the deferred case prefer a second spec scenario in shared-gtm (Playwright fresh context per test) over a fourth project; a `defer_gtm` flag read by that project's `Analytics.astro` from the sink is the sanctioned mechanism — set it per scenario by toggling the sink file before build only if that's simpler than two builds; if it needs a rebuild, instead run the deferred consent case as a separate spec against a project `shared-gtm-deferred/` seeded as a copy. Pick the cheaper of: (a) build shared-gtm twice, (b) a fourth project cloned from shared-gtm. Justify briefly in your report.

GA4 stub: `distinct-ga4` needs the equivalent of `gtm-stub.js` for gtag — a route interception fulfilling `googletagmanager.com/gtag/**` with a script that drains `dataLayer` `arguments` entries into `window.__leads`. `window.gtag`/stub dataLayer push already queues `arguments`, so the stub only needs to mark them (or the spec can read `window.dataLayer` raw and count `generate_lead` entries — pick the simpler, justify).

For distinct paths in `distinct-ga4`, forms' `_redirect` values target the per-form paths; generator emits those pages from the same data files (`src/data/pages/merci-contact.json` naming convention = the per-form page's data stem — check what the generator resolves for `src/pages/merci/devis.astro`: stem resolution may expect `src/data/pages/merci-devis.json` or `merci/devis.json`; read the code, supply whichever it reads).

## 5. Do-not

- Do not modify `kit/`, `scripts/generate-status-pages.mjs`, `page-assembly-finalize.md`, `mpa-navigation/`, or anything outside `test/lead-trigger/` — those landed or are out of scope. A generator defect found is a mismatch return, not a fix.
- No new npm deps beyond `astro`, `@astrojs/sitemap` (only if needed), `typescript`/`@astrojs/check` (only if needed), `@playwright/test` pinned to mpa-navigation's versions (astro 7.3.3, playwright 1.63.0).
- No real network: every external script (gtm.js, gtag.js) intercepted via `page.route`, forms POST to `/formspark-stub`.
- Playwright: chromium, workers 1, trace on, video off — reuse the existing config shape.
- Do not weaken the removed-coverage rule: the deleted `data-form-key` assertions stay deleted (D4); assert lead params instead.
- Mismatch rule: return a mismatch with evidence instead of widening scope.

Exclusions keep this unit inside `test/lead-trigger` and browser-proven; the only authorized exception is a revised brief.

## 6. Ordered steps

1. Read generator + status-lead; extract their exact contracts (spec file paths, page-data stem rules, transport stamping, findings JSON).
2. Build `projects/shared-gtm/` (layout + prop + `id="content"`, GTM Analytics component with `defer_gtm` support, two form pages, page data, sink). Wire generator + build + serve in run.js for it; write `e2e/shared-gtm.spec.ts` covering AC1, AC3-shared, AC4-gtm, AC5, AC6-n/a.
3. Same for `distinct-ga4` (fr lang, StatusPanel.astro component present to exercise that generator branch, distinct thank_you_paths, ga4 stub) → AC2, AC3-distinct, AC4-ga4.
4. Same for `owned-none` (no sink, project-authored thank-you) → AC4-none, AC5, AC6.
5. Deferred consent scenario (AC4-deferred).
6. `run.js`: delete kit graft, loop projects; `package.json` at `test/lead-trigger/` root keeps `test` script shape; `run-meta`-style checks if trivial. Update root `package.json` `test:lead-trigger` only if the entry path changed (it did not).
7. Deliberate-break evidence (AC10), then changed-tests command.

About 25-35 files (mostly fixture sources), ~60 turns.

## 7. Commands

`cd <worktree> && bun install` once at repo root; `bun install` inside each fixture project happens via run.js.
`AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`
Full fixture proof: `bun run test:lead-trigger` (run it; it is this unit's core evidence and will take minutes — that's expected).

## 8. Done-when, evidence and report

`bun run test:lead-trigger` green end-to-end; changed-tests green; deliberate-break evidence recorded. Commit only this chunk on the detached worktree HEAD. Changed existing files under a `test/`/`e2e`/`spec` segment (`run.js`, `e2e/lead.spec.ts` if edited rather than replaced) need `Test-Change:` trailers; pure-addition/new files need none. Name trailer reasons as: replacing static-kit graft with generated-project fixtures per leaf `status-page-generation` plan D6. Return the commit ID(s), the `test:lead-trigger` tail output, and trace zip paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
