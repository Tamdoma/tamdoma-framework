---
name: finalize/page-assembly-finalize
parent_skill: dev-build-astro
version: "1.1.0"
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
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). Form entries are collected per-offer and emitted tagged with the slug; entries from other offers' runs are never dropped."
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
  - path: "[output_path]/src/pages/thank-you.astro"
    description: "Shared thank-you page from kit/thank-you.astro, emitted only when at least one collected form entry lacks thank_you_path and no project-authored override exists"
  - path: "[output_path]/src/pages/form-error.astro"
    description: "Shared form-error page from kit/form-error.astro, emitted only when collected form entries are non-empty and no project-authored override exists"
  - path: "[output_path]/.page-bindings.json"
    description: "Page bindings collected from batch results plus kit-written page bindings, consumed by page-map-writer.cjs at build end"
  - path: "[output_path]/page-map-writer.cjs"
    description: "Byte-identical install of kit/pattern-page-map-writer.cjs beside astro.config.mjs"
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
  - key: form_entries
    type: array
    description: "forms-config-v1 entries collected from page batches, emitted in the log for finalize/forms-declaration"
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
| `offer_slug` | string | No | Bound offer slug (join mode); scopes form-entry collection to this offer's batches |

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
- Declare indexability with `noIndex={true}` on `BaseLayout`. The layout emits the bare `noindex` robots meta and suppresses the canonical link, `og:url` meta, and `twitter:url` meta. Never emit robots meta through `slot="head"`.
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

### Step 6: Collect Form Declarations

Collect the `forms-config-v1` entries returned by the page batches (pages that
invoked `forms/formspark` during island wiring). When `offer_slug` is bound,
collection is per-offer: gather only this offer's batches and tag the emitted
block with a leading `# offer_slug: <slug>` comment so the run is attributable.
Collection is additive across runs — an offer run emits its own entries and
never rewrites or drops entries another offer's run collected;
`finalize/forms-declaration` merges the blocks into `forms.yaml` keyed by
(`action`, `source`), preserving prior runs' entries. Emit them in the execution log as a fenced yaml block:

```yaml
# offer_slug: [slug]    # present only on offer-bound runs
form_entries:
  - provider: formspark
    form_id: "[id]"
```

When no batch returned entries, emit an empty `form_entries:` block.

This finalize pass only collects; `finalize/forms-declaration` is the single
writer of `forms.yaml`. Never write `forms.yaml` here.

The collected entries also drive Step 8 archetype-page emission: no entries
means no pages are emitted.

### Step 7: Stamp Nonindexable Archetype Pages

After the 404 writer, read `../../kit/nonindexable-archetypes.json`. Its `segments`
array is matched by exact terminal route segment equality only: `/thank-you`,
`/shop/thank-you`, and `/thank-you/` match `thank-you`; `/thank-you-note`,
`/thank-you/archive`, and substring matches do not. The 404 page keeps its dedicated
writer and is not driven by this constant.

For each built page under `src/pages/` whose terminal route segment matches the
constant, declare indexability by setting `noIndex={true}` on the page's
`BaseLayout` invocation. Always use `noIndex={true}`; never emit robots meta
through `slot="head"`. The layout emits the bare `noindex` robots meta and
suppresses the canonical link, `og:url` meta, and `twitter:url` meta, which is the indexability contract
path. If a project-authored page already carries an explicit robots/indexability
declaration, leave it unchanged and treat that project override as authoritative.

### Step 8: Emit Thank-You / Form-Error Archetype Pages

When the Step 6 `form_entries` are non-empty, emit archetype pages from the kit
templates. Project-authored files at any emission target are left unchanged (same
override rule as the 404 writer). When no batch returned entries, emit nothing.

1. Copy `../../kit/form-error.astro` to `[output_path]/src/pages/form-error.astro`,
   byte-identical, unless that file already exists.
2. When at least one entry lacks `thank_you_path`, copy
   `../../kit/thank-you.astro` to `[output_path]/src/pages/thank-you.astro`,
   byte-identical (`const BAKED_FORM_KEY = '';` stays empty; the query param
   carries the form key), unless that file already exists.
3. For each distinct `thank_you_path` across entries, emit one page at
   `[output_path]/src/pages/<path>.astro`, where `<path>` is the
   `thank_you_path` value with leading and trailing slashes stripped: copy
   `../../kit/thank-you.astro` and substitute `const BAKED_FORM_KEY = '';` with
   `const BAKED_FORM_KEY = '<form-key>';`, where `<form-key>` is the entry
   `name` slugified (lowercase, runs of non-`[a-z0-9]` collapsed to `-`,
   leading/trailing `-` trimmed). First collected entry wins when several
   entries share one path. Skip when the target file already exists.

Per-form `thank_you_path` outputs are dynamic and documented here only; the
`outputs_written` contract cannot express them.

All emitted pages declare `noIndex={true}` on `BaseLayout` via the kit
templates; never emit robots meta through `slot="head"`.

### Step 9: Verify JSON-LD Presence

When `schema_recommendations_path` is bound, grep `src/pages/**` for
`application/ld+json` and log per-route presence for every route covered by the
recommendations artifact. Emission stays in page assembly via
`../../libraries/schema-graph-rendering.md`; this step verifies presence only and
the `SCHEMA_SPEC_UNCONSUMED` halt is unchanged. When the input is not bound, skip
this step.

### Step 10: Write Indexability Intent Manifest

Write `[output_path]/.indexability-intent.json` after archetype stamping and
emission. Use this exact schema:

```json
{
  "schemaVersion": 1,
  "routes": [
    { "route": "/thank-you", "reason": "nonindexable-archetype:thank-you" }
  ]
}
```

List the routes stamped through Step 7 plus every route emitted through Step 8,
each with `reason: "nonindexable-archetype:<terminal-segment>"`. Do not include
the 404 route and do not infer intent from routes the project override kept
indexable.

### Step 11: Collect Page Bindings

Gather the `{route, data_file, template, sources}` bindings the page batches
returned (one per assembled page, one per collection entry for dynamic
routes) and append one binding for every finalized kit page: the default 404,
the shared `thank-you`/`form-error` pages, and each per-form `thank_you_path`
page — including project-authored overrides at those targets, for which
`sources` carries the project page file. For kit pages, set `data_file` only
when a same-stem project data file exists (for example
`src/data/pages/thank-you.json` for `/thank-you`); otherwise `data_file` is
null. Write the assembled array to `[output_path]/.page-bindings.json` in
assembly order; the writer sorts by `route` at build end.

### Step 12: Install the Page-Map Writer and Config Hook

1. Copy `../../kit/pattern-page-map-writer.cjs` byte-identical to
   `[output_path]/page-map-writer.cjs` beside `astro.config.mjs`.
2. Ensure `astro.config.mjs` carries the `page-map` integration: the
   `import writePageMap from './page-map-writer.cjs';` import and the
   `astro:build:done` hook calling
   `writePageMap(fileURLToPath(new URL('.', import.meta.url)))`, matching
   `../../kit/pattern-astro-config-template.mjs`. Add the import and hook when
   absent.

At `astro:build:done` the writer reads `.page-bindings.json` and writes
`.page-map.json` sorted by `route`.

### Step 13: Install Section Content Reader

Copy `../../kit/section-content.ts` to `[output_path]/src/utils/section-content.ts`. It is the single reader for all section block access in generated pages and components; page batches consume it as the mandated API but cannot read kit files themselves.

### Step 14: Return

```
DONE
Log: [handoff.outputs.log_path]
Page files: [src/pages/404.astro or unchanged; public/robots.txt or unchanged; archetype pages stamped or unchanged; emitted thank-you/form-error archetype pages or none; .indexability-intent.json; .page-bindings.json; page-map-writer.cjs; src/utils/section-content.ts]
```

## Output

After finalize completes, the Astro project has a real `src/pages/404.astro` and a `public/robots.txt` with the Sitemap line unless project-authored overrides were already present, the shared `src/pages/thank-you.astro` / `src/pages/form-error.astro` (plus one page per distinct `thank_you_path`) when form entries were collected, and `.indexability-intent.json` records the nonindexable archetype routes stamped and emitted by this finalization pass. `.page-bindings.json` holds one `{route, data_file, template, sources}` binding per assembled and kit-written page, `page-map-writer.cjs` is installed beside `astro.config.mjs`, and the config's `page-map` hook turns the bindings into `.page-map.json` at build end.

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
- [ ] `form_entries` are collected before the manifest write, emitted in the execution log as a fenced `form_entries:` block, and `forms.yaml` is never written here.
- [ ] On offer-bound runs the emitted block is tagged with the `# offer_slug:` comment, covers only that offer's batches, and leaves other offers' collected entries untouched.
- [ ] Nonindexable archetype routes are matched by exact terminal segment equality.
- [ ] Archetype pages declare `noIndex={true}` on `BaseLayout`, which emits bare `noindex` and suppresses canonical, `og:url`, and `twitter:url`.
- [ ] Project-authored indexability overrides are left unchanged.
- [ ] Shared `thank-you.astro` / `form-error.astro` and per-form `thank_you_path` pages are emitted only when form entries were collected; project-authored overrides are left unchanged.
- [ ] Per-form pages substitute `BAKED_FORM_KEY` with the slugified entry name; the shared thank-you copy stays byte-identical.
- [ ] JSON-LD presence was verified per route when `schema_recommendations_path` was bound.
- [ ] `.indexability-intent.json` lists the stamped routes plus every emitted archetype route with `nonindexable-archetype:<terminal-segment>` reasons.
- [ ] `.page-bindings.json` was written with one `{route, data_file, template, sources}` binding per assembled page and per collection entry, plus one per finalized kit page (including project-authored overrides at kit targets).
- [ ] Kit-page bindings set `data_file` only when a same-stem project data file exists.
- [ ] `page-map-writer.cjs` was installed byte-identical to `kit/pattern-page-map-writer.cjs` beside `astro.config.mjs`.
- [ ] `astro.config.mjs` carries the `page-map` integration's `astro:build:done` hook.
- [ ] `kit/section-content.ts` was copied to `src/utils/section-content.ts`.
