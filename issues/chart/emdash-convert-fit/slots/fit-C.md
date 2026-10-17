# EmDash convert fit, blind notes slot C

Code at main 7190ac4b6, read 2026-10-16. Paths under `.claude/skills/` unless absolute.

# Q1 Fit scope

## Pick

A read-only fit check that lists every incompatibility and refuses, run before the first write at both entry points, over a stated minimum contract. No migration, no integration preservation beyond what conversion already carries, plus two mechanical widenings folded in (below).

Mechanics: one collector, `scripts/lib/fit-check.ts` in dev-build-emdash, pure file reads, returning findings (code, file, detail). `runLaunchPreflight` calls it after registry/deploy validation and before it writes `worker.runtime: emdash` into deploy.yaml (`launch-core.ts:213-223` is the persist site), records findings in `preflight.json`, and halts `LAUNCH_PREFLIGHT_FAILED` listing all of them. `write-profile.ts` calls the same collector as its first step, because the convert route (`subroutines/convert.md` steps 1-6) can be dispatched without launch-preflight having run in this session, and 4a wants the check at the consuming step, not only at an earlier gate someone can skip. One implementation, two gates, second run is milliseconds of file reads.

The minimum contract is the check list itself, versioned in code, not a prose version number that drifts (v1 refusals):
1. `src/layouts/BaseLayout.astro` carries a literal `siteTitle = '...'` (or the project is a generated rerun), because `extractSiteTitle` reads only that shape (`write-profile.ts:340-345`).
2. `src/data/shared/site-chrome.json` and `navigation.json` exist (read unconditionally at `write-profile.ts:443` and injected into rewritten static routes), brand logo/favicon as today.
3. Approved static output exists (`dist/` or `dist-static/` with `index.html` and a `.build-origin.json` carrying `site`): today a missing origin silently degrades canonicals to null (`readBuildOrigin`, `write-profile.ts:195-202`) and missing dist silently empties the carried-over layout scripts (`extractLayoutMarkup` empty case). Silence is the defect class; list it.
4. `csp-policy.json` at project root and `.page-map.json` (copied/read with raw throws today, `write-profile.ts` put of `src/emdash/csp-policy.json`, `build-seed.ts:282`).
5. Every composition section role maps (kit rows plus project rows per Q3), every used role has exactly one renderer component and its file exists — i.e. `ROLE_UNMAPPED` (`lib/block-mapping.ts:138-140`, `lib/offer-content.ts:244-245`) and `BLOCK_RENDERER_MISSING` (`build-seed.ts:562-573`) computed up front, for all sections at once, instead of one throw deep inside step 2.
6. No unconverted `src/data` import would survive, resolving tsconfig `paths` aliases (`@data/`, `@/`) as well as relative specifiers. This also fixes the guard itself in write-profile, whose loop skips non-relative specifiers (`write-profile.ts:586-591` region: `if (!spec.startsWith(".")) continue`). Fit lists them; the guard broadening is one of the two mechanical widenings.
7. Every `src/pages/<family>/[slug].astro` is classified under Q2's rule, `src/pages/index.astro` is not `prerender = false`.
8. `astro.config.mjs` uses no integration, adapter or Vite plugin outside what the kit config emits (`pattern-emdash-astro-config.mjs`); conversion replaces the file whole, so anything else (Tailwind, Svelte, sitemap `customPages`, a non-Cloudflare adapter) is dropped behavior, listed by name. Hand-written `src/middleware.ts` joins this list (today a lone late halt, `MIDDLEWARE_EXISTS`).
9. Components importing shared JSON sit only in files the chrome rewrite will touch. Second mechanical widening: generalize `rewriteChrome` from the hardcoded `CHROME_FILES` (`write-profile.ts:52,550-557`) to any `src/components/**` file whose only shared imports are the known `navigation`/`siteChrome` ones it already handles; anything importing shared JSON in a shape the rewrite does not remove stays a refusal. This is safe because the rewrite is per-file and returns null when it removed nothing.
10. Forms: a workspace `forms.yaml` with entries, and separately a recorded `worker.uploads` in deploy.yaml (locked refusal, `UPLOAD_SCOPE_UNSUPPORTED` remains the deploy backstop). Static Formspark markup might physically survive, but its script carry-over depends on the common-scripts extraction and nobody can promise the submission flow, so v1 lists forms as incompatible until #269 decides what an EmDash form is. Refusing a case that might have worked is the destination's stated preference ("refuses up front" over silent loss).

Cost: one new lib module of file scans reusing parsers the scripts already have (`importSpecifiers`, composition loaders, block rows), two call sites, one evidence shape. Old sites get a work list instead of a conversion.

## Rejected options

- Migration inside the converter (synthesize site-chrome.json from navigation/footer, evaluate a computed siteTitle, rewrite alias imports): each is a guess about pre-contract semantics, and the correct migration already exists — rebuild the site with the current dev-build-astro pipeline, whose shared-data-prepass produces these artifacts by definition (the 2026-09-13 contract). A second, converter-side migration duplicates the build owner's job and then has to be kept compatible with it forever. The fit findings are exactly the rebuild's delta list, so refusal is actionable, not a dead end.
- Preserve the site's own integrations and layout (merge astro.config, keep BaseLayout): unbounded. The kit config is a filled template with EmDash/Cloudflare/react wiring and site slots (`pattern-emdash-astro-config.mjs`); merging arbitrary user config (integrations order, Vite plugins, adapter options) has no merge semantics anyone can test. What is already preserved by design stays: project section components, chrome components after rewrite, layout scripts common to every built page, the consent banner (`extractLayoutMarkup`). Everything else about the old shell is the thing being replaced.
- Fit check only in launch-preflight: convert is independently dispatchable (its handoff does not require preflight evidence, `convert.md` inputs), so the gate can be skipped by construction; only in write-profile: the runtime flip in deploy.yaml has already happened by then in the launch flow. Both gates over one collector is the smallest shape that cannot be bypassed.
- Warning-only findings (convert proceeds, report lists drops): turns "succeeds without losing site behaviour" into a hope and recreates #186's silent-loss list with better typography. The destination's either/or is the point.
- Minimum dev-build-astro version as a date or version pin instead of checks: unenforceable and usually wrong in both directions (an old site that happens to match, a new site hand-edited out of contract). Checks on artifacts are the contract.

## Evidence

- operator (seed report) · INTAKE #186 · the six failures in order: computed siteTitle hard-stops step 1; missing site-chrome.json (pre-2026-09-13 sites) unchecked by preflight; `@data/` alias imports pass the guard silently (48 files); non-product slug families overwritten incl. an SSR Shopify shop; generated config/layout/index drop Tailwind, Shopify sitemap, Svelte islands; preflight passes, failures surface one at a time.
- practitioner (repo code) · `dev-build-emdash/scripts/write-profile.ts:25-26,50-53,340-345,443-448,528,550-557,586-591` · one top-to-bottom main that reads, rewrites and writes in a single pass, hardcodes `STATIC_FAMILIES` and `CHROME_FILES`, guards only relative data imports, and overwrites `astro.config.mjs`, `BaseLayout.astro`, `index.astro`, `404.astro`. Every refusal above is a read this file or build-seed already performs, moved before the first `put` is flushed (`main()` collects `writes` and flushes near the end, so a pre-pass is natural).
- practitioner (repo code) · `dev-build-emdash/scripts/launch-core.ts:3-26,213-223` · preflight validates registry, env names and brand files, then writes `worker.runtime: emdash` and review off into deploy.yaml. It is the route's first write, so the fit scan belongs inside it, before that persist.
- practitioner (repo code) · `dev-build-emdash/scripts/build-seed.ts:263-265,291-312,540-573` and `scripts/lib/block-mapping.ts:138-140` · roles, renderer existence and template families are all computed from composition maps in step 2; the same loaders let the fit check compute them in step 0 with no new parser.
- lock · systemic-structure Taken 4a; form-uploads upload-scope Taken (fit lists `worker.uploads` up front, deploy halt stays the backstop). #269 (EmDash forms) is explicitly not built in this chart, which is what makes forms a refusal rather than a deliverable here.

## Pitfalls and what removes each

P1. The fit scan and the scripts drift: write-profile later learns a new assumption and the scan does not, so step 1 throws a raw error after fit passed. Removed structurally where cheap: the scan calls the scripts' own pure helpers where they exist (`extractSiteTitle`'s regex, `sectionRole`, `mapSectionsToSchema`, `readBuildOrigin`) instead of re-implementing their predicates; where a check is a copy (file existence), it names the same path constant. Remaining drift fails as today's late halt, never worse than now.
P2. Alias resolution invents a tsconfig dialect. Removed by reading only `compilerOptions.paths` from the project's tsconfig/jsconfig, resolving a specifier to a file, and flagging it only when the resolved path is under `src/data` — the same `isUnderDir` test the guard already uses. Unresolvable aliases are listed as their own finding, not silently passed (today's bug) and not guessed.
P3. The integration scan parses `astro.config.mjs` by regex and misses a computed integrations array. Removed by failing closed in the other direction for one release: an `integrations:` that is not a literal array of call expressions the scan can name is itself a finding ("cannot inventory integrations"). A site that computes its config is exactly the class convert cannot promise to preserve.
P4. Fit on every rerun refuses an already-converted project (generated layout has no literal siteTitle; site-chrome still exists; generated files import adapters). Removed by detecting the generated-middleware marker first (`write-profile.ts:51`, the same rerun signal main() uses) and switching to the rerun column of each check, mirroring how `main()` branches siteTitle/lang on `rerun` today. The test matrix needs one converted fixture run through fit expecting zero findings, or reruns break.
P5. Findings with no owner. Each finding names the fix surface in its detail (rebuild with current kit, add a project block row, classify the family, wait for #269). Without that, a complete list is still a dead end and operators will patch convert locally — the stock this chart exists to drain.

## Questions the fork does not ask

Q-a. Who fixes a refused site: is "rebuild with current dev-build-astro, then convert" an accepted, staffed path for a production site like seebeyond-medicine, or does refusal in practice mean those sites never convert and need the hand-written integration the seed mentions? The destination is silent on whether the framework owes pre-contract sites a road at all.
Q-b. Convert assumes a verified static build (dist, page-map, build-origin). Should fit also refuse when the static build evidence is stale relative to sources (dist older than src), or is that the build owner's freshness gate problem, already covered by the published build identity?
Q-c. Should the fit findings list become the versioned minimum contract other skills can cite (deployment intake could warn at site creation "this will not convert later")? If intake can see it, some findings should be prevented at build time rather than detected at convert time.

# Q2 Route families

## Pick

Families are classified, never inferred from the directory name alone, by one classifier shared by fit check, write-profile and build-seed, deleting both hardcodes (`write-profile.ts:50`, `build-seed.ts:296,558-560`):

- Collection: a `<family>/[slug].astro` becomes an EmDash entry route only when a template composition exists with `templateType == family` and the route file does not declare `prerender = false`. The template is the site's own existing declaration that this family is content; build-seed already keys schema plans off templates (`build-seed.ts:295-312`), so write-profile stops inventing collections build-seed never heard of.
- Preserved: any route file whose frontmatter sets `prerender = false` is never overwritten, whatever its family, and the same for families the handoff lists in a new optional convert input `preserve_families`. Products and categories arrive there by the caller naming them, not by a constant; for the blueprint path the handoff writer lists the site's data-backed families. Preserved `[slug]` routes get exactly today's static treatment (shared-data imports kept, `rewriteStaticRoute` BaseLayout/seo rewrite).
- Refused (fit finding, per Q1): a `[slug]` family that is neither templated nor preserved (unknown ownership — the Shopify shop shape); a family that is both templated and `prerender = false` or both preserved-listed and templated (contradiction the operator resolves by editing the declaration, not by convert guessing); `src/pages/index.astro` with `prerender = false`, since the home route is always replaced.
- Belt and braces independent of classification: write-profile's `put` refuses to stage a write over any existing `src/pages/**` file containing `prerender = false`. Classification can have a bug; the overwrite guard cannot. This is the line that makes "never overwrites live SSR routes" a property of the writer, not of the classifier's correctness.

Cost: one lib classifier (family discovery exists twice today, in write-profile's directory scan and build-seed's template load), one optional handoff input, one guard in `put`. Sites whose products/categories work today need `preserve_families: [products, categories]` in their next convert handoff, or the first fit run refuses and tells them so — acceptable, and better than a silent constant, but it is a caller-visible change (see P2).

## Rejected options

- Keep directory inference, just move `STATIC_FAMILIES` to a config file: still guesses ownership from a name. A `shop` family with no SSR marker (prerendered product pages fed by an API at build) would be converted into a CMS collection because nobody listed it. The dangerous direction is inference; the fix is declaration.
- Classify by data imports (imports `src/data` ⇒ static, else collection): write-profile's own guard already shows imports are about data residency, not route ownership. A collection route whose template component imports a shared data file would be misclassified as preserved and silently keep serving static data after conversion.
- Preserve everything not in products/categories as-is (only pages become collections): this abandons family collections that convert correctly today from templates (locations in the fixture suite), and leaves their content outside the CMS with no listing. Underreach in the name of safety.
- Convert SSR families too and reimplement their server logic as EmDash endpoints: that is the hand-written integration path, sized per site, explicitly the road-not-taken in #186. Refusal today keeps the door open without pretending.

## Evidence

- operator (seed report) · INTAKE #186 point 4 · "Every `src/pages/<family>/[slug].astro` outside products/categories becomes an EmDash collection route... A Shopify shop at `src/pages/shop/[slug].astro` (SSR, `prerender = false`) would be overwritten"; 16 SSR routes on the reporting site.
- practitioner (repo code) · `dev-build-emdash/scripts/write-profile.ts:50,523-538` · family discovery is a directory scan minus the hardcoded set; every hit gets the entry-route pattern written over its `[slug].astro`, with no read of the file's frontmatter at all. `build-seed.ts:295-312` independently derives families from template compositions and skips the same two names, so the two scripts can already disagree about what a family is.
- practitioner (repo code) · `dev-build-emdash/scripts/build-seed.ts:558-576`, `write-profile.ts:558-568` · products/categories are special-cased twice more (recordSections skip, static-route rewrite). One classifier replaces three expressions of one fact.
- practitioner (repo code) · `write-profile.ts:473-505` (writes map, `put`) · all writes funnel through one staging map flushed at the end, so a single prerender guard at staging time covers routes the classifier produced and routes it never heard of.

## Pitfalls and what removes each

P1. `prerender = false` detection by text scan misses re-exports (`export { prerender } from ...`) or a computed value. Removed in layers: the classifier treats any `prerender` export it cannot read as a literal `true`/absent as preserved-by-default (safe direction: preserve, then fit notes it), and the `put` guard uses the same scan, so a miss degrades to "not converted", never to "overwritten".
P2. Existing converted sites rerun write-profile (rerun path): their entry routes were generated by convert and carry no `prerender=false`, and their families came from templates, so classification is stable; but a rerun handoff that forgets `preserve_families` now refuses on products/categories. Removed by the refusal naming the exact input line to add; still a behavior change on rerun that the leaf must call out in its adoption note, with one rerun fixture in the test matrix.
P3. A preserved SSR route imports layouts/components that conversion rewrites (BaseLayout is replaced wholesale), so "preserved" can still break at the import seam even though the route file is untouched. Removed only partially here: fit lists preserved routes whose imports reach replaced files (BaseLayout, the three chrome components) as a named risk finding with the crawl-compare step as the proof; full prop-compat of the new layout is existing conversion behavior, not new work. Stated so "preserved" is not oversold as "untouched end to end".

## Questions the fork does not ask

Q-a. Non-`[slug]` dynamics (`[id]`, `[...path]`, API endpoints under `src/pages/**/*.ts`) are untouched by convert today and keep working only if their imports survive. Does the destination's "never overwrites live SSR routes" extend a fit listing to them, or is the overwrite guard on `put` (which already never stages them) sufficient?
Q-b. Should `preserve_families` live in the handoff per run, or in the project (a convert section of deploy.yaml) so reruns and the upgrade route cannot forget it? Per-run input risks P2 on every future call; project state is one more recorded config the operator must keep true.

# Q3 Project block map

## Pick

A project-owned rows file beside the composition maps it extends: `<composition_maps_path>/block-map.project.json`, same `BlockMapRow[]` shape as the kit file, merged at build-seed load with refusal rules instead of silent precedence:

- A project row whose `role` equals a kit role is refused (name both). A project row whose `blockType` slugifies (`toSchemaSlug`) to a kit block slug is refused. Duplicate roles inside the project file are refused. No override mechanism in v1.
- Project rows must have a non-null `blockType`. Null rows are page-field (hero-style) rows, and the renderer for those reads a fixed field list (`adapters.ts` `HERO_FIELDS`), so a project null row would seed fields nothing renders; refuse it with that reason.
- Rows are shape-validated on load (field types in the existing union, repeater items present, names non-empty); today even the kit file is an unchecked cast (`build-seed.ts:263`), so the validator is new code shared by both files.
- Same-role renderer variants are refused up front (fit finding, Q1 item 5): if two distinct components serve one role (hero included), the finding names the role and both components, and the fix is the project's to make — give one design its own role in the composition maps plus a project row. No code path silently keeps the first component after this change; `build-seed.ts:540-554`'s first-wins `recordSections` becomes unreachable because fit refuses first, and the same check inside build-seed turns the silent collapse into a `CodedError` for direct script runs.

Renderer identity does not go in the rows file. It already has exactly one home: each composition section names its `component`, the registry maps block slug to that component, and `BLOCK_RENDERER_MISSING` proves the file exists (`build-seed.ts:540-573`). With one component per role enforced, role → row → slug → component is a chain with no second declaration to drift.

Cost: one loader/merge plus validation in build-seed (the only block-map consumer), the two refusal checks, and docs. No handoff change: build-seed already receives `--composition-maps`, and convert step 2 passes it (`convert.md` step 2), so the file is discovered, not configured. Framework updates never touch composition maps, which removes the #233 patch-and-reapply loop entirely.

## Rejected options

- Derive rows from section data: keys in page data docs give field names, but type is a guess (a string could be text, an image path, or markdown — and the `markdown` flag drives Portable Text conversion, `lib/block-mapping.ts:19-34`), required-ness inferred from presence in samples breaks on the next sparse page, and a derived schema claims editability in the CMS that nobody designed. Derivation is a fine way to *draft* a rows file once, by hand; as the mechanism it manufactures silent wrong schemas, the failure class this chart exists to end.
- Project rows may override kit rows by role: then a framework update that changes a kit row's fields silently stops applying to that site, and two sites' identical role names mean different schemas with the difference buried in an override. "Use a new role" costs the project one rename in its own maps and keeps every role's meaning global.
- Support same-role variants now (mint a block type per component): mechanically possible — content generation knows each section's component — but it changes `mapSectionsToSchema`'s input shape (sections today are `{id, role}` only, `lib/block-mapping.ts:69-76`), duplicates schema bodies per variant in the CMS, fragments the editor's block palette by design accident rather than intent, and complicates labels. Refusal with a named fix (split the role) gets the Clinique case converting with explicit roles per design, which is what 43 components actually are. Variants can be a later fork with a named need.
- Copy block-map.json into each project at convert time (fork the whole file): the project's copy then ages against kit rows the framework later fixes, and merge conflicts move from update-halting to silent staleness. Extension-by-addition keeps one canonical kit list.

## Evidence

- operator (seed report) · INTAKE #233 · converter accepts only the 13 kit roles (`kit/emdash/block-map.json`, verified 13 rows), everything else is `ROLE_UNMAPPED`, local edits halt `framework:update` at exit 2 and are deleted by `--overwrite`; 43 section components on the reporting site; expected behavior asks for a project-owned file merged with the framework list.
- practitioner (repo code) · `dev-build-emdash/scripts/build-seed.ts:263-265` · the kit file is the only block-map load site in the pipeline, parsed by unchecked cast; write-profile never reads it. One consumer means the merge has exactly one place to live.
- practitioner (repo code) · `dev-build-emdash/scripts/lib/block-mapping.ts:131-140,145-167` and `lib/offer-content.ts:62-67,242-248` · role is the composition section's `shape`; an unmapped role throws in two places; a block slug is derived and deduplicated by slug, so two components of one role produce one block type whose renderer is whichever `recordSections` saw first (`build-seed.ts:543-554`).
- practitioner (repo code) · `dev-build-astro/kit/emdash/adapters.ts:200-223,226-261` · rendering folds stored fields generically (camelCase, `_alt` image folding), so a project block type needs no renderer code beyond its existing component receiving the same props it gets statically; but hero/page fields are a fixed list, which is why null project rows would seed unrendered fields.
- practitioner (repo code) · `dev-build-emdash/test/unit/block-mapping.test.ts` · `mapSectionsToSchema` is pure and already unit-tested; merge, collision and same-role checks are provable at that layer with the two-components/one-role fixture, no convert run needed.

## Pitfalls and what removes each

P1. A project row is valid JSON, passes shape validation, and still produces an uneditable or wrong CMS schema (image field typed `string`, markdown flag missing). Cannot be removed mechanically; bounded by keeping the row format the only place a human states intent, and by the existing downstream proofs doing their job (`checkSeed` schema checks, crawl-compare on rendered output, `build-seed.ts:590-598`). The fit check additionally cross-references each project row's field names against the data keys actually present for that role's sections and lists names no section data carries — a warning-class finding (still a refusal in v1's all-or-nothing list, but it catches the common typo'd field before a fill run does).
P2. Slug collisions after slugification, not before: two project roles, or a project role and a kit block type, differ as strings but collide under `toSchemaSlug`. Removed by validating the merged set post-slugification (roles and block slugs as two namespaces), naming both spellings in the finding.
P3. Grouped (offer) collections prefix block slugs with the collection slug (`lib/block-mapping.ts:157-158`), so a project block type used in an offer is a different CMS block than the same row on pages. Removed by nothing; it is existing behavior for kit rows too, but project-row authors will meet it first as "my block appears twice in the palette". Stated in the rows-file doc next to the offer note, not discovered later.
P4. The rows file is absent on a site that needs it because composition maps were generated before this fork: fit reports each unmapped role by name with its component (from `recordSections` data), which is precisely the shopping list for writing the file. One pass of refusal produces the file's contents list; that is the intended first-run experience, stated so it is not mistaken for a regression against today's single `ROLE_UNMAPPED` throw.

## Questions the fork does not ask

Q-a. Should the kit's 13 rows keep being the merge base forever, or is there a point where a project role that proves generally useful gets promoted into the kit (with its component becoming a kit pattern)? No promotion path is named; without one, popular project rows will be copied site to site by hand.
Q-b. Labels for project block types fall back to humanized role names (`lib/block-mapping.ts:84-91`) since label catalogs are kit files. Is an optional `label` on the project row in scope, or is the humanized fallback the accepted editor-facing name for project blocks?

# Q4 Headers on EmDash pages

## Pick

A conversion deliverable in this chart, small and mechanical, not a fit refusal: converted sites must not come out less hardened than the static sites they were, and the site cannot fix this itself, so refusing over it would block every conversion for a framework gap. Two changes, both at conversion output points that already exist:

1. Baseline fallback. `write-profile.ts` writes `src/emdash/security-headers.json` from `loadAnalyticsHeaders(...) ?? {}` (currently in the writes map near `:570`). It writes instead the merge the headers-owner Taken defines for static: the csp library's baseline constants, overridden per name by the declared `security.headers` map. The mechanical prerequisite is that the baseline constants exist as an export of the csp library; workers-deploy-run's headers-single-writer leaf creates them next to `BASELINE` for `_headers`, so this chart's leaf is blocked on that landing, or introduces the export itself if it lands first — one home either way, named in the leaf so the two charts do not each mint a copy.
2. Preview noindex. `pattern-emdash-middleware.ts` additionally sets `X-Robots-Tag: noindex` when the request host is not the site's canonical host, canonical taken from `Astro.site` at runtime (`context.site`), which the generated astro config already pins through `pinSiteUrl` — no new slot in the pattern file, so its byte-copied status survives. Applied to all responses (the `/_emdash/*` skip is about not breaking the admin SPA with site headers; noindex on an authenticated admin is harmless and arguably wanted, but keep the existing exclusion boundary to avoid unreviewed surface: pages and media get it, EmDash-owned paths keep today's behavior).

Static-side parity is then exact in effect by a different mechanism: `_headers` for asset responses, middleware for Worker responses, same declared map and baseline over both.

Cost: one pattern-file change (plus its dev-build-astro kit tests), one write-profile change, and the cross-chart ordering note on the constants. No fit-check item: gating conversion on a framework deliverable would refuse every site until it lands and teach nothing about the site.

## Rejected options

- Fit-check refusal (convert refuses until EmDash header parity exists elsewhere): punishes sites for a framework gap, blocks the chart's own destination, and — unlike uploads — the gap is closable inside conversion output with no missing product capability. Uploads are a refusal because EmDash lacks the feature; headers lack only two small writes.
- Separate work in no chart (leave the Fog note): converted sites silently ship indexable workers.dev hosts and possibly zero security headers (the `{}` case), which is #254 recurring on the EmDash side of the family — the exact silent-loss shape this chart exists to end. The handover (workers-deploy-run Q2 2a) named this chart; parking it again needs a reason stronger than tidiness.
- Rely on the `_headers` in the static dist or on `workers_dev: false` after go-live: asset rules never reach Worker-generated HTML (headers docs caution, verified in the headers fork), and the pre-go-live window (launch, review, acceptance on workers.dev and version URLs) is exactly when a duplicate host is public and indexable.

## Evidence

- lock (handed over) · workers-deploy-run headers-owner Taken Q2 2a and this chart's Fog · EmDash parity was assigned here, with the mechanism named: middleware adds noindex on non-canonical hosts and falls back to the csp baseline when `security.headers` is absent; `write-profile.ts:570-571` writes `{}` today.
- practitioner (repo code) · `dev-build-astro/kit/emdash/pattern-emdash-middleware.ts:20-36` · the middleware already merges `security-headers.json` into every non-EmDash-owned response that lacks the header, and the worker sets CSP from `csp-policy.json` (`pattern-emdash-worker.ts`); the two gaps are only the empty-map fallback and the absence of any host logic.
- practitioner (repo code) · `dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs` and `write-profile.ts` `pinSiteUrl` usage · the canonical origin is already pinned into generated routes from the static build origin, so the middleware has a same-source canonical to compare `context.url.host` against via `context.site` without a new config slot; when origin is unknown (`readBuildOrigin` null, now a Q1 fit refusal), conversion does not reach this code.
- better-than-training · Cloudflare headers docs (read for the headers fork, 2026-10-15) · `_headers` rules are not applied to Worker-generated responses, and version URLs are public when enabled — so neither the file nor obscurity covers EmDash previews.

## Pitfalls and what removes each

P1. `Astro.site` in a converted project may be unset or hold the preview origin instead of production (site URL pinning has a null path), which would noindex production or nothing, respectively. Removed by construction where possible: Q1's fit check already requires `.build-origin.json` with a `site`, and the middleware rule is "host equals site host ⇒ no header; site unset ⇒ set the header" — fail toward noindex, since a wrongly noindexed production deploy is loud in the first acceptance crawl while an indexed preview is silent. The kit's worker-response tests (`dev-build-astro/test/emdash-kit/`) gain the two host cases with fake requests; no live probe is needed because the behavior is local header logic on a fake context, unlike the `_headers` platform behavior the workers-deploy-run probe had to buy.
P2. Double headers: a response that already carries `X-Robots-Tag` from a route or `security-headers.json` must not gain a second, comma-joined value. Removed by following the middleware's existing convention — set only when absent (`pattern-emdash-middleware.ts:30-34`).
P3. Two charts mint the baseline constants. Removed by the blocked-by ordering named in the pick: whichever leaf lands first creates the export in the csp library; the second consumes it. If this chart lands first, its leaf creates the constants with the exact names and values the headers Taken binds, and workers-deploy-run's writer leaf adopts them; the Taken values, not either implementation, are the contract.

## Questions the fork does not ask

Q-a. Version URLs for EmDash workers are public when enabled and follow the `workers_dev` default; conversion could also write `preview_urls: false` into the generated config until go-live instead of relying on noindex. Is suppressing the surface preferred over marking it, given launch/acceptance may legitimately use version URLs to review a build?
Q-b. The static baseline now ships `X-Frame-Options: DENY` beside CSP `frame-ancestors 'none'`; on EmDash the middleware baseline would apply the same pair to any embeddable surface the CMS later grows (oEmbed-style, previews in an iframe). Is there an EmDash feature on the roadmap that needs framing allowed, which would make DENY the wrong shared default rather than a per-runtime one?
