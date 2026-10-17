# Fit forks, merged notes (A, B, C), 2026-10-16

Sources: [fit-B](fit-B.md), [fit-C](fit-C.md), A's own reading at main 7190ac4b6. Tags name the slots whose notes hold the line.

## Q1 Fit scope

Pick (A,B,C): one read-only fit check that collects every incompatibility and refuses, before the first write, at both entry points. Launch-preflight runs it before it writes `worker.runtime: emdash` and review off into deploy.yaml (`dev-build-emdash/scripts/launch-core.ts:213-223`), and write-profile runs it again first, because the convert route can be dispatched without preflight (`subroutines/convert.md`). One collector, two call sites. No migration and no merging of the site's own config or layout.
- The minimum contract is the check list in code, judged on files, not a build date or version (A,B,C). An old site that meets it passes, and a newer hand-edited site that breaks it fails.
- The checks reuse the scripts' own helpers and path constants, so the check and the writers cannot drift apart (B,C). B adds: the analysis also produces the route and block decisions the writers consume.
- v1 list (A,B,C unless tagged): literal `siteTitle` (or a converted rerun); `site-chrome.json`, navigation and brand files; static build evidence (dist, `.build-origin.json` with `site`, `csp-policy.json`, `.page-map.json`), which today fail late or silently (C); every section role mapped and exactly one renderer per role; no `src/data` import left behind, with tsconfig `paths` aliases resolved and unresolvable ones listed, which also fixes the guard that skips non-relative imports (`write-profile.ts:586-591`); route families per Q2; `astro.config.mjs` integrations, adapters or Vite plugins beyond the kit config, and a hand-written `src/middleware.ts`, listed by name (an integrations value the check cannot read is itself a finding, C); contact forms (workspace `forms.yaml` entries) and recorded `worker.uploads`.
- Forms are refused until #269 (A,B,C). #269 records that a converted static site loses its working form and that EmDash 1.0.1 has no forms feature (`issues/seeds/269-…md`, Urgency). Consequence (A): every lead-taking blueprint site is refused until #269 lands, which matches #269's stated workaround "keep lead-taking sites on the static runtime".
- Converted reruns: the check detects the generated middleware marker (`write-profile.ts:51`) and uses the rerun form of each check, proven by one converted fixture with zero findings (C).
- Chrome files: C widens `rewriteChrome` from the three hardcoded files to any `src/components/**` file whose only shared imports it already handles. A: leave it out of v1; a chrome file outside the three is a named finding. B: not raised.

Rejected (A,B,C): converter-side migration (guesses old semantics; rebuilding with the current dev-build-astro pipeline already produces the missing files, C); merging arbitrary config and layouts (no testable merge rules); warn and proceed (breaks "succeeds or refuses"); one gate only (preflight-only can be skipped, write-profile-only comes after preflight's deploy.yaml write); a date or version gate.

Evidence: #186 report (operator); `write-profile.ts:339-345,443,466-548,586-591,614` and `launch-core.ts:213-223` (B,C, A via Explore 2026-10-16); `build-seed.ts:585-591` throws only the first seed issue (A).

Pitfalls and what removes each: check/writer drift, removed by shared helpers (B,C); alias handling inventing a tsconfig dialect, removed by reading only `compilerOptions.paths` and listing what does not resolve (C); a complete list with no owner, removed by naming the fix with each finding (C); a marker comment alone authorizing overwrite of a later hand-edited generated file (B).

Done-criteria shape (B): several incompatibilities reported in one run; project and deploy files byte-unchanged on refusal; direct convert refused too; a current-kit fixture accepted; existing conversion behaviour unchanged.

Open for the operator (B, C Q-a): v1 refuses the reporting Shopify site (seebeyond-medicine) and every site with forms. Does the operator accept refusal with a full work list, or must this chart make such sites convert?

## Q2 Route families

Agreed (A,B,C): stop inferring collections from directory names; one classification feeds write-profile, build-seed and route/cache rules (today `write-profile.ts:50,526-534` and `build-seed.ts:294-296` each hold their own products/categories rule); an SSR route (`prerender = false`) is never overwritten.
- C adds a writer guard: the staging `put` refuses any write over an existing `src/pages/**` file with `prerender = false`, or with a `prerender` it cannot read, so a classifier bug cannot overwrite SSR. A agrees.
- Kept routes that import files conversion replaces (BaseLayout, chrome): B refuses the whole conversion; C lists it as a risk and leans on crawl-compare. A sides with B: crawl-compare crawls static output, so it does not prove SSR routes still render.

Where the "keep static" declaration lives (slots differ):
- B: an explicit project-owned list of families to convert; every other family is kept.
- C: a family with a template composition (`templateType == family`) becomes a collection; families named in a new optional convert input `preserve_families` (products and categories come from the caller, not a constant) are kept; a `[slug]` family with neither is refused. Cost: every convert and rerun handoff must list products/categories, or the run refuses (C P2).
- A: C's template rule and refusal, with no new input: products and categories stay the kit's built-in static storefront families (they are kit names, not site names), SSR is kept by the writer guard, and any other untemplated `[slug]` family is refused with a named finding.

Evidence: #186 item 4 (operator); `write-profile.ts:526-534` writes the entry route over every family's `[slug].astro` without reading it (A,B,C); `build-seed.ts:294-296` skips products/categories when building family schemas (A,C).

## Q3 Project block map

Pick (A,B,C): a project-owned rows file in the kit row shape, merged with the 13 kit rows as additions only. Refused before writes, naming both sources: a project role equal to a kit role, a block type colliding after `toSchemaSlug`, duplicate project roles, invalid rows (the kit file is an unchecked cast today, `build-seed.ts:263`). Same-role renderer variants are refused up front with both components named; the fix is a new role plus a project row (A,B,C). No variant support and no kit-row overrides in v1.
- Location: C puts it beside the composition maps (`<composition_maps>/block-map.project.json`), found through `--composition-maps`, which build-seed and add-offer both already take (`add-offer.ts:8,240`). B: a fixed documented project path. A sides with C.
- Every reader uses one loader (B): `add-offer.ts:250` reloads the kit map separately, so a conversion-only merge breaks later offers. C named build-seed as the only consumer, which `add-offer.ts:250` contradicts.
- Project rows need a non-null `blockType`, because page-field (hero) rows render a fixed field list (C).
- Rejected (A,B,C): deriving rows from section data (types and required fields are guesses); editing the kit file (#233's update conflict); first-wins.
- Pitfalls: grouped offer collections prefix block slugs, so a project block appears per collection (C, doc note); field names no section data carries are listed (C).

## Q4 Headers on EmDash pages

Pick (A,B,C): a conversion deliverable in this chart, not a fit refusal and not separate work. The site cannot fix it itself, and the handover named this chart.
- Where (slots differ): B makes the Worker's response wrapper the one owner: `withCsp` in `dev-build-astro/kit/emdash/pattern-emdash-worker.ts:42-69` already wraps every response, redirects and 410s included, and would add the baseline security headers and preview noindex there, with the overlapping merge leaving the middleware. C extends the middleware (`pattern-emdash-middleware.ts:20-36`), keeping its `/_emdash` exclusion. A sides with B: one wrapper already sees every response, while the middleware misses Worker redirects and EmDash-owned paths.
- Canonical host: B uses deploy.yaml `worker.canonical_host` (required at bring-up), written into generated output by write-profile; C uses `Astro.site`. A sides with B: a site first launched on workers.dev can carry a workers.dev build origin, which would never mark the preview host noindex.
- Baseline values come from the csp library export that workers-deploy-run leaf headers-single-writer creates; this chart's leaf is blocked by it, so the values have one home (C, A).
- Existing headers: set baseline headers only when absent (C, existing middleware rule); on a non-canonical host make sure noindex is present (B).
- Proof is local: kit worker tests with fake requests on canonical, workers.dev and version hosts, covering HTML, redirects, 404, admin and media (B,C). No new outside call.

## Points where slots differ
1. Q1 chrome files: C widens `rewriteChrome`; A leaves it out of v1.
2. Q2 kept routes importing replaced files: B refuse, C risk finding; A with B.
3. Q2 declaration home: B explicit convert list, C template rule plus `preserve_families` input, A template rule with built-in products/categories and no new input.
4. Q3 file location: B fixed project path, C beside composition maps; A with C.
5. Q3 consumers: C build-seed only, B build-seed and add-offer; A with B.
6. Q4 owner: B Worker wrapper, C middleware; A with B. Canonical source: B deploy.yaml, C `Astro.site`; A with B.
