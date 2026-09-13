---
name: finalize/page-assembly-finalize
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Single-writer finalization for page assembly. Runs after every bounded page
  assembly batch completes and writes shared page outputs that must not be
  produced from parallel batch contexts.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Path to page assembly manifest"
    - key: output_path
      type: path
      path_class: workspace-artifact-root
      description: "Astro project root"
  optional:
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory"
    - key: component_map
      type: path
      description: "Path to _component-map.json"
    - key: schema_recommendations_path
      type: path
      description: "Path to schema-recommendations artifact, when bound by the active blueprint/handoff"
outputs_written:
  - path: "[output_path]/src/pages/404.astro"
    description: "Framework default 404 page, written only when no project-authored override exists"
  - path: "[output_path]/public/robots.txt"
    description: "Static robots.txt with allow/disallow rules and the Sitemap line, written only when no project-authored override exists"
  - path: "[output_path]/.indexability-intent.json"
    description: "Indexability intent manifest listing routes stamped as nonindexable archetypes"
outputs:
  - key: page_files
    type: array
    description: "Shared page files and machine artifacts written by the finalization pass"
  - key: robots_txt
    type: path
    description: "Static robots.txt at public/robots.txt, or the project-authored override left unchanged"
  - key: indexability_intent
    type: path
    description: "Indexability intent manifest at .indexability-intent.json"
  - key: json_ld_routes
    type: array
    description: "Per-route JSON-LD presence results when schema_recommendations_path is bound"
---

# Page Assembly Finalize

## Purpose

Finalizes page assembly work that must run exactly once after bounded page batches complete. This subroutine owns shared page outputs, including the framework default 404 page, and never runs inside a per-page or per-batch context.

## When to Use

Invoke after all `dev-assemble-batch` workers have completed for the `page-assembly` scope. The manifest should show all page units at `complete` or `failed` status, with no `pending` or `in_progress` units.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Path to page assembly manifest |
| `output_path` | path | Yes | Astro project root |
| `composition_maps_path` | path | No | Path to composition maps directory |
| `component_map` | path | No | Path to `_component-map.json` |
| `schema_recommendations_path` | path | No | Path to schema-recommendations artifact, when bound |

## Process

### Step 1: Verify Batch Completion

1. Read manifest at `manifest_path`.
2. Verify no page units are `pending` or `in_progress`.
3. Count completed vs failed.
4. If any units still pending: `HALT: BATCH_INCOMPLETE: [N] pages still pending - page assembly batch agents may not have finished`.
5. Log: `Page assembly batches complete: [N] completed, [M] failed out of [total]`.

### Step 2: Respect Project Override

1. Resolve the default 404 target as `[output_path]/src/pages/404.astro`.
2. If that file already exists, do not modify it.
3. Log: `404 override present: src/pages/404.astro left unchanged`.

### Step 3: Write Default 404 Page

When `src/pages/404.astro` does not already exist, write exactly one page file with this shape:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';

const title = 'Page Not Found';
const description = 'The requested page could not be found.';
---

<BaseLayout title={title} description={description} noIndex={true}>
  <section class="bg-surface-base text-role-body mx-auto flex min-h-[60vh] max-w-3xl flex-col justify-center px-6 py-24 text-center">
    <p class="text-role-muted text-sm font-semibold uppercase tracking-wide">404</p>
    <h1 class="text-role-heading mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Page Not Found</h1>
    <p class="text-role-muted mt-6 text-lg">The page you are looking for is not available.</p>
    <a class="bg-surface-elevated text-role-link mt-8 inline-flex items-center justify-center self-center rounded-md px-5 py-3 font-semibold hover:underline" href="/">Return Home</a>
  </section>
</BaseLayout>
```

Required properties:

- Import and use `BaseLayout`.
- Declare indexability with `noIndex={true}` on `BaseLayout`. The layout emits the bare `noindex` robots meta and suppresses the canonical link and `og:url`. Never emit robots meta through `slot="head"`.
- Render one visible H1 with `Page Not Found` or equivalent friendly wording.
- Always include a homepage link as the universal floor.
- Keep the page self-contained and do not require new handoff inputs.

### Step 4: Optional Evidence-Bound Affordances

Additional links may be added only from signals already available during page assembly:

- built pages in `src/pages/`
- navigation entries from the navigation spec
- present route projections such as `service-family-routes`, `location-family-routes`, or already-generated `related-page-routes--<page-route-slug>` slices
- component-map evidence for an existing search affordance

Do not branch on blueprint identity. Do not invent links. Do not request a canonical projection that is not documented in `.claude/docs/canonical-data-sources.md`.

### Step 5: Write robots.txt

1. Resolve the target as `[output_path]/public/robots.txt`.
2. If that file already exists, do not modify it. Project override wins, same rule as the 404 page. Log: `robots.txt override present: public/robots.txt left unchanged`.
3. Otherwise read `site` from `[output_path]/astro.config.mjs` and write exactly:

```
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: <site>/sitemap.xml
```

### Step 6: Stamp Nonindexable Archetype Pages

After the 404 writer, read `../../kit/nonindexable-archetypes.json`. Its `segments`
array is matched by exact terminal route segment equality only: `/thank-you`,
`/shop/thank-you`, and `/thank-you/` match `thank-you`; `/thank-you-note`,
`/thank-you/archive`, and substring matches do not. The 404 page keeps its dedicated
writer and is not driven by this constant.

For each built page under `src/pages/` whose terminal route segment matches the
constant, declare indexability by setting `noIndex={true}` on the page's
`BaseLayout` invocation. Always use `noIndex={true}`; never emit robots meta
through `slot="head"`. The layout emits the bare `noindex` robots meta and
suppresses the canonical link and `og:url`, which is the indexability contract
path. If a project-authored page already carries an explicit robots/indexability
declaration, leave it unchanged and treat that project override as authoritative.

### Step 7: Verify JSON-LD Presence

When `schema_recommendations_path` is bound, grep `src/pages/**` for
`application/ld+json` and log per-route presence for every route covered by the
recommendations artifact. Emission stays in page assembly via
`../../libraries/schema-graph-rendering.md`; this step verifies presence only and
the `SCHEMA_SPEC_UNCONSUMED` halt is unchanged. When the input is not bound, skip
this step.

### Step 8: Write Indexability Intent Manifest

Write `[output_path]/.indexability-intent.json` after archetype stamping. Use this
exact schema:

```json
{
  "schemaVersion": 1,
  "routes": [
    { "route": "/thank-you", "reason": "nonindexable-archetype:thank-you" }
  ]
}
```

List only routes stamped through Step 6. Do not include the 404 route and do not infer
intent from routes the project override kept indexable.

### Step 9: Merge Form Declarations

Collect the `forms-config-v1` entries returned by the page batches (pages that
invoked `forms/formspark` during island wiring). When at least one entry
exists, create or update
`/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml` per
`.claude/skills/_shared/schemas/forms-config.md`:

1. Read the existing `forms.yaml` when present; otherwise start a new
   `$schema: forms-config-v1` document.
2. Merge each collected entry, keyed by (`action`, `source`): replace an
   existing entry with the same key, append otherwise. Never drop entries for
   pages outside this run's batches.
3. Update `generated` and write the file once.

This finalize pass is the single writer of `forms.yaml`; page batches only
hand entries here. When no batch returned entries, do not create the file.

### Step 10: Install Section Content Reader

Copy `../../kit/section-content.ts` to `[output_path]/src/utils/section-content.ts`. It is the single reader for all section block access in generated pages and components; page batches consume it as the mandated API but cannot read kit files themselves.

### Step 11: Return

```
DONE
Log: [handoff.outputs.log_path]
Page files: [src/pages/404.astro or unchanged; public/robots.txt or unchanged; archetype pages stamped or unchanged; .indexability-intent.json; forms.yaml when form entries were merged; src/utils/section-content.ts]
```

## Output

After finalize completes, the Astro project has a real `src/pages/404.astro` and a `public/robots.txt` with the Sitemap line unless project-authored overrides were already present, `.indexability-intent.json` records the nonindexable archetype routes stamped by this finalization pass, and `forms.yaml` declares every provider-backed form the batches wired (when any).

## Validation Checklist

- [ ] All page batches verified complete before starting.
- [ ] Finalization ran once in a single-writer context.
- [ ] Existing `src/pages/404.astro` was left unchanged.
- [ ] New default 404 imports and uses `BaseLayout` with `noIndex={true}`.
- [ ] No page emits robots meta through `slot="head"`; `noIndex={true}` is the only declaration path.
- [ ] `public/robots.txt` was written with the Sitemap line, or an existing override was left unchanged.
- [ ] Page renders one friendly H1 and a homepage link.
- [ ] Optional links are backed by existing route or navigation evidence.
- [ ] No page-batch subroutine writes or coordinates the default 404 page.
- [ ] Nonindexable archetype routes are matched by exact terminal segment equality.
- [ ] Archetype pages declare `noIndex={true}` on `BaseLayout`, which emits bare `noindex` and suppresses canonical and `og:url`.
- [ ] Project-authored indexability overrides are left unchanged.
- [ ] JSON-LD presence was verified per route when `schema_recommendations_path` was bound.
- [ ] `.indexability-intent.json` lists only the routes stamped through the archetype mechanism.
- [ ] `forms.yaml` is written only by this finalize pass, merges without dropping entries from other batches, and is not created when no form entries were returned.
- [ ] `kit/section-content.ts` was copied to `src/utils/section-content.ts`.
