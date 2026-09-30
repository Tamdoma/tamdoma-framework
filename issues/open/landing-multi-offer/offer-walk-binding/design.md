# Design: offer-walk-binding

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
No fork probe rule binds this leaf. It makes no external call.

### Excluded binding decisions
- landing-fleet: EmDash site per client, Workers Paid and ended offers. No binding, re-entry or receipt surface.
- scope: what EmDash holds. No workflow binding surface.
- runtime-shape: EmDash runtime, conversion and launch attach point. Not the walk mechanism.
- content-model: EmDash collections and blocks. Not touched.
- deploy-runtime: deploy runtime profile, owned by `emdash-deploy-profile`. Not touched.
- content-authority: REST update mode, owned by `emdash-content-fixes`. Not touched.
- verification: EmDash conversion checks. Not touched.
- editor-access: Access gate and sign-in. Not touched.
- seo-surfaces: sitemap, redirects and SEO fields. Not touched.
- media: EmDash media. Not touched.
- admin-branding: admin config. Not touched.
- operations: backup, upgrade and health. Not touched.
- landing-multi-offer 2a to 4a and landing-hub 1a to 3a beyond "one `[project]` per offer": owned by `offer-join-deploy`, `offer-analytics-join` and `emdash-offer-join`. This leaf supplies the offer slug they read.

## Standing design
Path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: no auth surface.
- Server-side authorization on every non-public path: no served path.
- State changes as real backend mutations: receipts and state rewrites run through the real `withProgression` and `enterBlueprintChecked`, and tests read the written files.
- No hardcoded secrets: none used.
- No vanity tests: each test fails when its criterion breaks, for example the receipt test fails if the receipt is written after the records are deleted.
- Mandatory negative and edge-case tests: invalid slugs, `--project` conflict, failed receipt write, same slug walked twice, blueprint without `project_binding`.
- User-visible flow: the operator's re-entry is a CLI flow. The replay test runs the real `enter-blueprint.ts` path and leaves the receipt file as the artifact. No browser flow.
- Cheapest sufficient test: `bun:test` replays over temp workspaces. No outside call exists, so no live run.
- Chain trigger: the bound offer slug is consumed by `offer-join-deploy`, `offer-analytics-join` and `emdash-offer-join` through resolved `[project]` paths. Their tests read paths drafted by the real resolver. No model or outside stage is recorded here.
- Slow-run repair scope: not a slow-run leaf.
- Writer and checker share one rule: the slug pattern `^[a-z][a-z0-9-]*$` is one exported constant used by `enterBlueprintChecked` and by the resolver's conflict check.
- Agent-owned work: no operator step.
- Secrets in `.env`: none needed.

## Leaf architecture

### Owned surfaces
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: frontmatter `bindings: [offer_slug]`, `project_binding: offer_slug`, and a "Later offer" paragraph in the workflow section.
- `.claude/schemas/blueprint.schema.yaml`: `bindings` (array of strings) and `project_binding` (string naming a declared binding).
- `.claude/hooks/infrastructure/phase-actor.ts`: `parseBlueprintProjectBinding(blueprintName): string | null`, next to `parseBlueprintBindings` (l.340).
- `.claude/hooks/infrastructure/handoff-resolver.ts`: `interpolatePattern` (l.241) takes `input.project`, else the bound project value, else today's fallback. `resolveImmediateEntry` fills the inputs `project_name` and `project_slug` from the bound project value ahead of the existing-handoff, overlay and programmatic sources. One helper, `assertProjectBindingAgrees(key, value, bound)`, refuses a differing value from any of those sources and a conflicting CLI `--project` with `PROJECT_BINDING_CONFLICT`. (A,B)
- `.claude/hooks/infrastructure/walk-receipt.ts` (new): `buildWalkReceipt(state: HookStateData, snapshot: WorkspaceStateSnapshot): WalkReceipt | null` (pure) and `walkReceiptPath(workspace, blueprint, bindings, firstOpenedAt): string`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: `enterBlueprintChecked` (l.669) validates the project binding value and returns the receipt with its result. The receipt file is written before the hook-state and `state.md` writes commit, and a failed write aborts the entry.
- `.claude/workflow/scripts/enter-blueprint.ts`: writes the receipt inside the same `withProgression` call.
- Tests: `.claude/hooks/tests/handoff-resolver.test.ts`, `.claude/hooks/tests/phase-advance-replays.test.ts`, and a fixture blueprint under the existing test fixtures.

### Interfaces
```ts
interface WalkReceipt {
  schema: 'walk-receipt-v1';
  blueprint: string;
  bindings: Record<string, string>;
  phase: string;
  workflow_state: string;
  finished: boolean;
  dispatches: Array<{ key: string; skill: string; handoff_path: string; log_path: string; opened_at: number; completed_at: number }>;
  step_commits: string[];
  written_at: string;
}
```
Field types follow `SkillDispatch` and `HookStateData.step_commits` in `.claude/hooks/infrastructure/hook-state-core.ts`. Receipt path: `/.spec/workspaces/<workspace>/orchestrator/walks/<blueprint>/<binding values joined by "+" in key order>/<first opened_at>.json`. A walk with no blueprint-mode records writes no receipt.

The extension offer is asked again because `enterBlueprintChecked` already writes `selected_extension_ids: []` and `extension_selection_log: []` (l.744-745), and `admin-select-blueprint` steps 5-8 run the offer after entry. This leaf proves that with a test and changes no selection code.

### Exclusions
- No refusal of a new offer while the previous walk is unfinished. The existing refusal for unfinished dispatch records stays, and the receipt records `finished: false`.
- No deploy, forms, route or analytics changes. Those belong to `offer-join-deploy` and `offer-analytics-join`.
- No `issues/` paths.

### Dependencies
None.
