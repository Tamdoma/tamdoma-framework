# Design: offer-analytics-join

## Binding decisions, verbatim

### landing-multi-offer

Operator 2026-09-29, verbatim: " 1a | 2a | 3a | 4a |"
- 1a: offers are walked one after another in the client's landing workspace and repo. The blueprint declares an `offer_slug` binding, passed as the project on every handoff. Re-entry uses the existing blueprint entry, and the finished offer's receipt and evidence paths are saved first. Each walk answers the extension offer again. Foreclosed: 1b workspace per offer, 1c mini-blueprint per offer.
- 2a: join is a landing blueprint feature, with or without EmDash. Offer folder `src/offers/<slug>/`, routes `/<slug>` and `/<slug>/v/<variant>` reserved before assembly. One `deploy.yaml`: prep keeps the push checkpoint, bringup waits for Builds on the existing Worker, go-live checks new paths without cutover. One forms declaration per offer with its own env name. Analytics reuses the shared GTM and GA4 base and adds only offer-slug-named tags and triggers limited to the offer's paths, with a before/after container read and a browser check on an existing and the new offer. New gate: for every existing route, HTML with asset names normalized plus the contents of every loaded asset match the live commit's build, and only declared additions may differ. Foreclosed: 2b full-file diff, 2c no proof.
- 3a: standalone landing projects stay as they are. Moving one in is a client-requested one-off, a mini-blueprint fit. Foreclosed: 3b mass move.
- 4a: static multi-offer is its own issue that ships first. The EmDash "add to client site" extension depends on it and adds REST schema and entry creation, preview compare and publish. Foreclosed: 4b inside the EmDash epic.

### landing-hub

Operator 2026-09-29, verbatim: "1 - Leaning toward A, but we already have an /admin-design-mini-blueprint skill. Look it up, can it be used to add to? Can we combine it somehow, so it's an elegant solution. We don't have to use it, I'm just asking. | 2a | 3a |"
- Q1: open. The operator leans 1a and asked about the mini-blueprint (answered in Findings).

Operator 2026-09-29, verbatim: " 1a - but this should be done even in the non-EmDash landing page builds. Does this already exist or not?"
- 1a: one client repo, one `[project]` per offer. A first offer creates the client site. A later offer joins it only when the workspace has a hub binding (repo, Worker, domain) that verifies live, never because a receipt is missing. Join-mode inputs reach the blueprint's deploy phases: prep merges the offer folder and keeps the push checkpoint, bringup deploys on the existing Worker through Builds, with no new Worker, Access gate, setup, import or cutover, and go-live verifies the offer path. The EmDash "add to client site" extension attaches after `deployment-bringup`: REST schema and draft entry, signed-preview compare, publish. The receipt records each step and ID for resume, and running offers get a smoke check. Foreclosed: 1b operator answers first or later, 1c export and reimport.
- The operator's note makes joining a landing blueprint feature for static builds too. It doesn't exist today (see fork `landing-multi-offer`), so the EmDash join depends on it.
- 2a: one code folder per offer (`src/offers/<slug>/`, `public/offers/<slug>/`), scoped tokens and fonts, routes `/<slug>` and `/<slug>/v/<variant>`. Each offer is its own EmDash collection with its own block types, SEO enabled, found by the sitemap at request time, all in one sidebar group, and hidden when ended. Foreclosed: 2b shared block types, 2c prefixed types in `pages`.
- 3a: per client: landing domain, EmDash site and login, sitemap, redirects, one GTM and GA4 setup. Per offer: collection, design, variants, offer- and variant-tagged conversions, ad URLs, disclaimer, forms declaration with its own provider-key env name merged into one `forms.yaml`. Privacy and consent shared only when purposes and vendors match. Website and landing offers are two EmDash sites. Analytics apply gains add-without-removing, proven by a probe. Foreclosed: 3b landing inside the website site, 3c GTM per offer.

### Probe rules
landing-hub Probes, S5:
- S5 GTM add-without-removing (2026-09-29): not run, by operator decision. GTM changes reach containers through the kit's `gtm-container-import.json` and an operator import in the GTM UI (Admin → Import Container → Merge → overwrite conflicting, per `arch-create-analytics-config/kit/templates/implementation-guide.md.j2:72-81`). No agent-run API call exists, so the operation-proof rule has no call to run. Finding: `serialize-gtm-import.js:81-90` sorts by name and numbers IDs from 1 per file, so two offers' files reuse the same IDs (checked: `GA4 - generate_lead - offer-a` and `- offer-b` both get tagId 3). Secondary sources say Merge detects conflicts by name, which would keep the other offer's tags. That is not proven. Rule for L3: every offer resource name carries the offer slug, and the import step is gated on the operator's preview showing no Deleted rows and no overwritten resource named for another offer, with a screenshot kept as evidence.
Correction to the quote's consequence: "No agent-run API call exists" is false today. Route `execute` runs `apply/execute-api-sequence`, which creates GTM resources through the API when `api_mode=enabled` (`arch-create-analytics-config/SKILL.md:166,185`), and the landing blueprint's `analytics-apply-execute` uses route `execute` (`advertising-landing-page.md:165-172`). This leaf moves landing walks to the import route by the operator decision of 2026-09-30, "the framework now uses gtm json tag exporting and importing". No fork line forbids the change. (A,C)

landing-hub Probes, S7:
- S7 GA4 collect capture (2026-09-30). Identity: anonymous visitor, Playwright 1.63.0 headless Chromium with trace on, on the agency site `https://mdconsultingny.com` (GTM-522FQG7Q, GA4 G-1KJQKFJ8GC). `context.route(/\/g\/collect/)` recorded each request and aborted it. Two were caught on load and scroll: `region1.analytics.google.com/g/collect` with `en=page_view`, `dl=https://mdconsultingny.com/`, `tid=G-1KJQKFJ8GC`, and `stats.g.doubleclick.net/g/collect` with no event name. No hit reached GA4, because both were aborted.
  - Rule for L3: the checker matches `/g/collect` on any host, reads `en`, `dl`, `tid` and `ep.*` from the URL and from each line of a batched POST body, and ignores collect requests with no `en`.
  - Limits: this site showed no consent banner (no accept-like button found), so the consent click is proven only on the kit's own banner in L3's local fixture. Offer-scoped `ep.offer_slug` events were not present on this site.

### Excluded binding decisions
- landing-multi-offer 1a: binding and receipts, owned by `offer-walk-binding`. This leaf reads the bound slug.
- landing-multi-offer 2a deploy, folder, forms and unchanged-output sentences, and landing-hub 1a and 2a: owned by `offer-join-deploy`. This leaf reads the offer routes from `offers.yaml` and the `variant` query that `offer-join-deploy` wires into each form redirect. (A,B)
- landing-multi-offer 3a, 4a and the EmDash sentences of landing-hub: standalone projects and the EmDash extension, owned by `offer-join-deploy` and `emdash-offer-join`.
- landing-hub 3a "Analytics apply gains add-without-removing, proven by a probe": the probe (S5) was not run by operator decision. The S5 rule replaces it with the operator preview gate, and this leaf adds the before/after export diff from landing-multi-offer 2a.
- landing-fleet: EmDash site per client, Workers Paid, offer end. No analytics surface.
- scope: EmDash content scope. No analytics surface.
- runtime-shape, deploy-runtime, content-model, content-authority, verification, editor-access, seo-surfaces, media, admin-branding, operations: EmDash runtime, content, access, SEO, media, admin and operations. No GTM or GA4 surface.
- Every DRAFTING cross-leaf probe rule (cache, seed, import, media, deploy, go-live, email, backup, publish evidence): EmDash only.

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: no agent auth. The operator signs in to GTM.
- Server-side authorization on every non-public path: no served path is added.
- State changes as real backend mutations: the container changes only through the operator's real import. No stand-in claims a container change.
- No hardcoded secrets: none used. The GTM public ID comes from `google-analytics.yaml`.
- No vanity tests: each fixture breaks one rule (name, path condition, drift, deletion, cross-offer change, cross-path event) and asserts the named failure.
- Negative and edge cases: first offer into an empty container, first offer with no other offer to check, drifted shared resource, missing evidence files, deleted resource, missing planned resource, wrong trigger reference, wrong measurement ID, event on the wrong offer's path, missing variant, missing planned event, wrong `tid`, `external_cmp` consent. (A,B,C)
- User-visible flow: tracking on the live offers. `verify-offer-tracking.ts` runs Playwright, headless Chromium, trace on, no video, and keeps the trace. It aborts collect requests so no test hit reaches the client's GA4.
- Cheapest sufficient test: `bun:test` and node fixtures for the serializer, verifier and diff. The Playwright checker is tested on local fixtures with hand-written collect requests. Only a real import proves GTM behavior, and that run is deferred by operator decision (brief criterion 11). (A,B)
- Chain trigger: the operator's GTM exports and preview screenshot are outside outputs consumed by `verify-offer-import.js`. Fixtures are hand-written negative and edge inputs. A recorded pass fixture from a real import is deferred with the real import. When the first real offer walk runs, its before-export, import file, preview and after-export, with date and container ID, become that fixture, re-recorded when GTM's export format changes. (A,B)
- Slow-run repair scope: not a slow-run leaf.
- Writer and checker share one rule: `gtm-import-rules.js` holds the offer name suffix, the path regex and the shared-resource list. The model-read mapping documents cite it, and the serializer, `verify-gtm-import.js` and `verify-offer-import.js` import it. Tests keep their own expected names.
- Agent-owned work: the export, import, screenshot and publish are product-flow checkpoints in the blueprint, run by the operator in each real walk. They are not leaf prerequisites, and their first real run is deferred by the operator decision of 2026-09-30. Leaf criteria run without them. (A,B)
- Secrets in `.env`: none needed.

## Leaf architecture

### Owned surfaces
- `.claude/skills/arch-create-analytics-config/scripts/gtm-import-rules.js`: `OFFER_NAME_SUFFIX(slug)`, `offerPathRegex(slug)`, `SHARED_RESOURCE_NAMES` ("GA4 - Config", "Pageview - All Pages" and the shared offer-variant variable), `isOfferResource(resource, slug)`.
- `.claude/skills/arch-create-analytics-config/scripts/serialize-gtm-import.js`: `parseArgs` adds `--offer-slug` and `--before-export`. `buildGtmImport(desiredState, desiredStatePath, offer?: { slug: string; beforeExport: ContainerExport })` (l.214) applies the offer rules. `sortedResources` (l.76) takes a per-kind ID start. Trigger references (l.119-124) and variable references (l.167-175, 195-205) resolve against the emitted set plus the before-export's retained shared resources, keeping those resources' IDs. (A,B)
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js`: offer rule checks and self-test fixtures.
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-import.js` (new): `verifyOfferImport(before: ContainerExport, after: ContainerExport, importFile: ContainerExport, slug: string): OfferImportResult`. The expected after state is the before-export plus every import-file resource, compared with references keyed by target resource name. (A,B)
- `.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts` (new): `runOfferTrackingCheck({ baseUrl, measurementId, consentMode, offers: Array<{ slug, routes, formKey, expected: Array<{ route, variant, events }> }>, traceDir }): Promise<TrackingResult>`. Offers and routes come from `offers.yaml`, expected events from each offer's desired state, `measurementId` from the desired state's `measurement_id` and `consentMode` from `privacy.consent.mode`. (A,B,C)
- `verify-offer-tracking.ts` loads the browser library with `await import('@playwright/test')`, as `dev-build-astro/scripts/verify-variant-parity.ts:30` does, because the browser policy scan (`hooks/infrastructure/default-browser-policy.ts`) rejects a static import under `scripts/`. (A)
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`: the `simple_banner` row of Dispatch Mode Closure requires `data-consent-accept` on the accept control. (A,C)
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`: `simple_banner` without `data-consent-accept` is a finding, with self-test fixtures. (A,C)
- `.claude/skills/arch-create-analytics-config/verification-gates.json`: gates stay keyed by phase. A new gate runs `offer-import-verify` for phase `analytics-apply-verify`. (A,B)
- The offer route is told apart by the existing branch artifact. `offer-import-preflight` writes `analytics-apply-branch.json` with `decision: "offer-import"`. `scripts/verify-analytics-apply.js` passes that decision with an ok line naming `offer-import-verify`, the same way it passes `declined` today, and `scripts/verify-gtm-import.js` runs the offer rule checks of criterion 3 for it. (A)
- `.claude/skills/arch-create-analytics-config/subroutines/apply/offer-import-preflight.md`, `apply/offer-import.md`, `apply/offer-import-verify.md` (new) and the `routes:` map in `SKILL.md`.
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` and `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`: offer naming, path conditions, `scope`, offer and variant parameters.
- `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`: the offer gate lines in "Loading gtm-container-import.json".
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: `analytics-apply-preflight` route `offer-import-preflight` with `checkpoint: true`, `analytics-apply-execute` route `offer-import` with `checkpoint: true`, new phase `analytics-apply-verify` (route `offer-import-verify`) before `deployment-go-live`, plus the phase text and Phase Contracts rows. The gate row `landing-analytics-apply-output` (`AAO-LAND-001`) is replaced by a row for `offer-import-verify`. (A,B)
- Tests: fixtures under `.claude/skills/arch-create-analytics-config/scripts/fixtures/offer-import/`, `.claude/hooks/tests/analytics-config-contracts.test.ts`.

### Interfaces
Files per offer, in `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/`:
- `gtm-export-before.json`: operator export before import.
- `gtm-container-import.json`: serializer output.
- `gtm-import-preview.png`: operator screenshot of the import preview.
- `gtm-export-after.json`: operator export after import.
- `offer-import-verify.json`: diff result.
- `offer-tracking/`: Playwright traces and `offer-tracking.json`.

Variant parameter: on `/<slug>/thank-you` the shared variable reads the `variant` query parameter that the form redirect carries. On other routes it maps `{{Page Path}}` with `^/[^/]+/v/([^/]+)` to the variant letter, else `main`. (A,B) Offer conversions reuse the event names the shared GA4 setup already marks as key events, so no GA4 key-event call is needed per offer.

### Exclusions
- No GTM API call and no GA4 Admin API call in the offer routes. Landing walks use the import route and no longer use `execute-api-sequence`. Other blueprints keep it. (A,C)
- No GA4 custom dimension registration.
- No change to page code beyond the `data-consent-accept` marker. The `/<slug>` routes and the form redirect's `variant` come from `offer-join-deploy`. (A,B,C)
- No `issues/` paths.

### Dependencies
- `offer-walk-binding`: the bound `offer_slug` and per-offer `[project]` analytics folders.
- `offer-join-deploy`: `offers.yaml` routes and the form redirect's `variant`, consumed by the checker. (A,B)
