---
name: phases/page-assembly
parent_skill: dev-build-astro
version: "1.1.0"
description: |
  Assemble pages from composition maps by reading composition JSON and generating
  Astro page files that import and render the specified components in order.
  Branches on the resolved membership class for different assembly strategies.
inputs:
  required:
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory"
    - key: pages
      type: array
      description: "Batch of pages to assemble (slug, url, pageType); the page at url / is the IA TYPE HOME root page"
    - key: component_map
      type: object
      description: "Parsed _component-map.json"
    - key: data_files_path
      type: path
      description: "Path to src/data/ (derived page data: src/data/<family>/<slug>.json for template members, src/data/pages/<slug>.json for custom, secondary and status pages)"
    - key: design_system_path
      type: path
      description: "Path to design system tokens"
  optional:
    - key: site_url
      type: string
      description: "Site origin passed through to forms/formspark for static _redirect/_error URLs"
    - key: thank_you_path
      type: string
      description: "Per-form thank-you route passed through to forms/formspark"
    - key: offer_slug
      type: string
      description: "Bound offer slug (join mode). Pages write only at src/pages/<slug>/... and every page exports `export const prerender = true`; components, data, tokens and fonts come from src/offers/<slug>/ and public/offers/<slug>/ only. The offer's formspark wiring takes form_key (and file_upload_field when declared) from the unit's form_keys entry and owner from the bound page scope and resolves provider fields from its `form_keys` row in forms/formspark and passes thank_you_path /<slug>/thank-you plus the page's variant. When absent, paths are unchanged."
outputs:
  - key: page_files
    type: array
    description: "Astro page files in src/pages/ organized by URL structure"
---

# Subroutine: phases/page-assembly

## Purpose

Assemble pages from composition maps by reading composition JSON and generating Astro page files that import and render the specified components in the specified order. Branches on the resolved membership class for different assembly strategies.

Parallelizable — one agent per page batch.

## When to Use

Invoke during sub-phase 5.3 of dev-build-astro. Runs after the barrier (both 5.1b content extraction and 5.2 component build must complete).

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `composition_maps_path` | string | Yes | Path to composition maps directory |
| `pages` | array | Yes | Batch of pages to assemble (slug, url, pageType); the page at url `/` is the IA TYPE HOME root page |
| `component_map` | object | Yes | Parsed `_component-map.json` |
| `data_files_path` | string | Yes | Path to `src/data/` (derived page data: `src/data/<family>/<slug>.json` for template members, `src/data/pages/<slug>.json` for custom, secondary and status pages) |
| `design_system_path` | string | Yes | Path to design system tokens |
| `site_url` | string | No | Site origin, forwarded to `forms/formspark` (required there) |
| `thank_you_path` | string | No | Per-form thank-you route, forwarded to `forms/formspark` |
| `offer_slug` | string | No | Bound offer slug (join mode); scopes pages to `src/pages/<slug>/...` and wires the offer's own form per Offer-Scoped Paths below |

## Process

### Offer-Scoped Paths

When `offer_slug` is bound, this phase runs inside the offer run after
`prep/offer-reservation` has reserved the slug. All page writes go under the
offer route namespace and nothing else:

- Landing page: `src/pages/<slug>/index.astro` (the `main` variant)
- Each reserved variant: `src/pages/<slug>/v/<variant>.astro`
- Disclaimer: `src/pages/<slug>/disclaimer.astro`
- Thank-you: `src/pages/<slug>/thank-you.astro` (the offer's `thank_you_path`;
  `finalize/page-assembly-finalize` skips the shared `/thank-you` emission
  because every collected entry declares it)
- Privacy: `src/pages/<slug>/privacy.astro` only when the privacy split below
  resolves to per-offer

Every offer page file declares `export const prerender = true` so offer routes
build identically on a static hub and on an EmDash hub. Components, page data,
tokens and fonts are imported only from `src/offers/<slug>/` (for example
`src/offers/<slug>/data/`, `src/offers/<slug>/components/`,
`src/offers/<slug>/styles/offer.css`) and `public/offers/<slug>/`; an offer run
never imports `src/components/`, `src/data/shared/` for writes, or another
offer's folders.

**Offer form wiring:** each form-bearing offer page takes the
form key and scope from its own unit's `form_keys` entry (the `form-keys.yaml`
row `{key, owner, form_id, botpoison_public_key, file_upload_field?}` that
`prep/compute-batch-assignments` stamped onto the manifest unit). When a
rendered form has no `form_keys` entry, `HALT: FORMSPARK_KEY_MISSING:<route>` —
never fall back to a shared entry or invent an ID. `forms/formspark` resolves the
provider fields `form_id` and `botpoison_public_key` from the unit's
`form_keys` row instead of re-reading
`/.spec/shared/business/integrations/formspark.yaml`, which a batch worker may
not open; an unrestricted caller still verifies the receipt entry it names is
ready for this page scope. Invoke `forms/formspark`
per form-bearing offer page with:

- `form_key`: the entry's `key` (`offer/<slug>/<purpose>`)
- `owner`: `offer/<offer_slug>` from the bound page scope, independently of the map row
- `file_upload_field`: the entry's `file_upload_field`, only when the entry declares it
- `form_name`: the form's human-readable name
- `thank_you_path`: `/<slug>/thank-you`
- `variant`: `main` on `src/pages/<slug>/index.astro`, the variant id on each
  `src/pages/<slug>/v/<variant>.astro`
- `source` in the returned entry: the page's route under `/<slug>`

Do not pass `key_env` — `finalize/forms-declaration` stamps it from
`formsKeyEnvFor(slug)` at merge time. No code reads an env value at build or
request time; the env name is a declared string only.

**Privacy split:** read the vendor and purpose declarations in the offer's
extracted privacy data at `src/offers/<slug>/data/pages/privacy-policy.json`
and in the shared `/privacy` page's derived data at
`src/data/pages/privacy.json`. Neither lane carries a structured vendor list;
each file's `content` markdown is the only vendor and purpose declaration
that exists, so weighing the two declarations is the assembler's judgment,
never a text comparison — revision dates and wording may differ freely. If
both policies declare the same vendor set and the same purposes for each
vendor, offer pages link the shared `/privacy` and use the shared consent
config. If either policy declares a vendor absent from the other, or a
vendor's purposes differ, the offer gets
`src/pages/<slug>/privacy.astro` rendered from the offer's own privacy data,
its pages link `/<slug>/privacy`, and they load the offer's own consent
config at `src/offers/<slug>/consent.json` instead of the shared config.
Record the decision for every offer as one line in `log_path`:

```
PRIVACY-SPLIT <slug> choice=<shared|own> vendors=<list|none> shared_vendors=<list|none> reason=<why the choice follows from the two declarations>
```

Each vendor list is either semicolon-separated `<name>:<comma-separated
purposes>` entries or the literal `none` when that policy names no vendor at
all — a policy without a named vendor is real input, and `none` is its
honest record, never an invented declaration. `reason` is nonblank free
text naming what the two policies declare and why the choice follows,
including the absence of a declaration when that drives the decision. The
choice must be one of `shared` or `own`. The record keeps the judgment
auditable in `log_path`; this assembly's validation checklist requires it.

When `offer_slug` is absent, every path and flow in this document applies
unchanged.

### Page File Strategy Gate (BLOCKING)

> Complete this gate before creating any page files. The file strategy decision is irreversible once files are written.

Choose each page's file — root, dedicated, or dynamic — from its `url` and its resolved membership class. Membership comes from `family-membership.ts check` (`--compositions` = `composition_maps_path`, `--writer-manifest` = the writer `manifest.yaml`, `--secondary` = the planner `secondary_pages.pages` unit-ID list): `custom` set → CUSTOM, `families` entry → template family identified by its key, `secondary` set → SECONDARY. Writer `page_type`, IA `pageType`, folder names, and data files never decide membership.

| Page | File Strategy | File Path Pattern |
|------|---------------|-------------------|
| `url` is `/` (IA TYPE `HOME`) | Dedicated file | `src/pages/index.astro` |
| Resolved `custom` member | Dedicated file per page | `src/pages/<url-path>.astro` |
| Resolved member of a named template family | Dynamic route, one root rest route file per family | `src/pages/[...<param>].astro` with `getStaticPaths` (param per Named Template Types step 2) |
| Resolved `secondary` member | Dedicated file per page | `src/pages/<url-path>.astro` |

**Pre-assembly checklist:**
- [ ] List every page with its url and resolved membership class
- [ ] Map each page to its target file path using the table above
- [ ] Confirm: no CUSTOM page shares a dynamic route file with any other page

> **VIOLATION: CUSTOM pages in dynamic routes.** Using `[slug].astro` or `[...slug].astro` to serve CUSTOM pages collapses unique compositions into a shared template, causing data key mismatches, empty sections, and rendering failures. Each CUSTOM page MUST have its own dedicated `.astro` file — no exceptions.

### BLOCKING — Composition Fidelity Rule

> **When `composition_maps_path` is provided**, every composition section in the resolved composition MUST render through the component specified in its `component` field. This is the non-negotiable contract between the composition and the page.
>
> Each CUSTOM page's dedicated `.astro` file imports exactly the components its resolved composition specifies, in the order specified. The dedicated-file gate (above) ensures each page has its own file; this rule ensures that file renders the right components. Every section entry carries typed props — never raw fallback.
>
> **What is NOT valid:** A dedicated page file that ignores the composition and renders all sections through a single generic component (e.g., iterating sections through a prose component). This violates the composition contract even when the file strategy is correct.
>
> **PROHIBITED:** Iterating section keys and rendering them all through a single prose/markdown component. This pattern ignores the composition entirely. Each section entry's typed props must be rendered through the resolved composition's specified component — spreading typed props directly. Every section is structured (never raw fallback).
>
> When handoff-level `fidelity_sources` contains a `canonical` entry, run the mockup fidelity gate before rendering and treat the resulting resolved composition as the sole render-time authority. When `fidelity_sources` is absent, the original composition is the resolved composition. The canonical page-assembly source is also the authority used to derive built-output-normalized `approved_image_sources` for render image provenance verification.

See `kit/contracts.md` for the canonical data schema and component-to-parser registry.

### BLOCKING — Mockup Fidelity Gate

Run this gate only when handoff-level `fidelity_sources` contains a `canonical` entry.

1. Read the canonical mockup HTML from the `fidelity_sources` entry whose `authority` is `canonical`.
2. Parse the mockup for section inventory:
   - Prefer `data-section` attributes
   - Fall back to top-level `<section>` elements
   - Log which parsing strategy was used
3. Compare the mockup inventory against the composition map and resolve a working composition:
   - **Ordering diverges:** reorder the composition sections to match mockup order. Log `[FIDELITY] Reordered sections to match mockup: [old order] -> [new order]`
   - **Missing section:** if a section exists in the mockup but not in the composition, resolve a component assignment from `component_map` by matching the section identity, then add the section to the composition. Log `[FIDELITY] Added missing section: [id] -> [component]`
   - **Missing section with no component match:** hard fail with `[FIDELITY] HALT: section [id] in mockup but no component match`
   - **Extra section:** if a section exists in the composition but not in the mockup, keep it and log `[FIDELITY] Warning: section [id] in composition but not in mockup (kept)`
4. The output of this gate is the resolved composition, which becomes the sole render-time authority for HOME, CUSTOM, and named-template pages.

### Branch on Resolved Membership

Read `libraries/content-separation-patterns.md#overflow-rendering-pattern` before applying overflow to page sections. Page assembly resolves the strategy — `url` `/` selects the root file, the resolved membership class selects the assembly branch — and preserves source markdown boundaries before rendering.

`src/utils/section-content.ts` `normalizePage` is the mandated read for all section entries in generated pages and components: pass each imported page-data file through `normalizePage` once, then read `page.sections[<consumer-id>]` typed props directly. `finalize/page-assembly-finalize` installs it from `kit/section-content.ts`; batch workers do not read kit files.

#### CUSTOM Pages

For each CUSTOM page:

1. **Read composition JSON** from `composition_maps_path/custom/[slug].json`
2. **Import components** listed in the composition's `sections` array
3. **Import page data** from `src/data/pages/[slug].json`
4. **Generate the Astro page file** at `src/pages/[url-path].astro`:
   - Import layout template
   - Import each component referenced in composition
   - Import page data
   - Render components in the exact order specified by `sections[].order`
   - Pass data to components via props
   - Resolve `background` per section (three states): omitted/`""` inherits the body surface (no class emitted); `"<name>"` applies the `bg-surface-<name>` class (legacy `bg-surface-*` strings resolve by name match); `{"component_owned": {"component": ..., "variant": ...}}` emits nothing (the named component + variant paints the surface)
   - Apply `decorations` from composition
5. **Apply overflow handling** — For each section whose component has `contentArea.maxParagraphs` or whose composition has `overflow: true`: apply the Overflow Implementation Pattern (Principle 6) using the resolved strategy. Strategy resolution: composition `overflowStrategy` > component `overflowStrategies[0]` > `"subsection"`. Then render by strategy:
   - `"subsection"`: Split content, render overflow partition as a separate visual block below the parent section using `contentArea.overflow` classes
   - `"accordion"`: Render overflow items as `<details>`/`<summary>` elements within the parent section (CSS-only, no island)
   - `"readmore"`: Render overflow content in a truncated container with a show/hide toggle within the parent section
6. **Wire Svelte islands** for interactive components (mobile menu, form validation, etc.). When a page section renders a provider-backed form (Formspark), wire it by invoking `forms/formspark` (`.claude/skills/_shared/subroutines/forms/formspark.md`) with `form_key` from the unit's `form_keys` entry and `owner` from the page scope (`site`, or `offer/<offer_slug>` when bound), plus the entry's `file_upload_field` when it declares one, plus pass-through `site_url` and `thank_you_path`. The routine resolves provider fields from the unit's stamped row. Pass its Step 3 `formspark` object to the section that renders the built form component. The section forwards the object unchanged and the form component renders the markup. Finalize mounts the page-scoped scripts. Collect the returned `forms-config-v1` entry into the batch result for `finalize/page-assembly-finalize` — the collected entries trigger finalize's thank-you / form-error archetype-page emission. Never write `forms.yaml` from this batch context.
7. **Record the page binding** — append the page's `{route, data_file, template, sources, unit_id}` binding to the batch result per the Output contract: `route` is the page's IA url, `data_file` is the imported `src/data/pages/[slug].json` (null when absent), `template` is the imported layout `.astro` (or null), `sources` lists the route file plus the data and template files (non-null only, sorted), and `unit_id` is the manifest `unit_id` of the assembled unit.

**Structured data consumption:** `page.sections[key]` is the primary content source for composition-mode CUSTOM pages, where `page` is the imported data file normalized once through `normalizePage` from `src/utils/section-content.ts`. `key` is the section's resolved consumer ID: for a `content_source` with exactly one consumer it is the bare metadata section identifier (e.g., `page.sections.hero`, `page.sections.faq`); for an N:1 writer source shared by multiple CUSTOM consumers it is the derived `<content_source>--<slug>` from `kit/contracts.md` Section C (matched via the section's `props.eyebrow` first and `props.heading` second); an explicit `consumer` field overrides both, and multi-source and props-only sections are always keyed by it. Every resolved-composition section has an entry (never absent). Each entry carries typed props matching its component's Props interface — scalar text props plus collection props such as `items`, `stats`, or `steps` — spread into the component.

**Route projection consumption:** When a composition section declares `dataSource.projection` as `service-family-routes` or `location-family-routes`, import `src/data/shared/<projection>.json` for the default variant or `src/data/shared/<projection>--<variant>.json` for a variant. Pass the imported array as a typed `routes` prop to the resolved component. When the projection is `related-page-routes`, the variant is mandatory: import `src/data/shared/related-page-routes--<page-route-slug>.json` and pass the imported array as the component's typed `items` prop instead — `items` is the dataSource-owned defining prop of `related-links` sections and never comes from composition `props`. Page assembly is the route-prop broker; components consume the supplied hrefs and do not derive sibling-family hrefs. Each section may declare only one projection. Multi-projection mapping is out of scope.

**Render obligations:** All typed props each entry carries MUST be rendered. Markdown content MUST be parsed before rendering via `set:html` or equivalent. Paragraph arrays render with `paragraphs.map(p => <p set:html={mdInline(p)} />)` or an equivalent inline-context helper shape; do not iterate paragraphs as bare `{p}`. See `kit/contracts.md` Section D.

**Section root id:** every section container receives `sectionId` set to the section's consumer id, the entry's own `sectionId` key. Spreading the entry passes it, and a container rendered without a spread passes `sectionId={entry.sectionId}`. The container root renders it as `id={sectionId}` (`kit/pattern-section-container.astro`), so a lock fragment `/<route>/#<consumer id>` lands on that root. This applies to CUSTOM and template pages alike.

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import HeroSplit from '../components/heroes-banners/HeroSplit.astro';
import ContentBlock from '../components/content-blocks/ContentBlock.astro';
import { normalizePage } from '../utils/section-content';
import data from '../data/pages/about.json';

const page = normalizePage(data);
---
<BaseLayout title={page.meta.title} description={page.meta.description}>
  <HeroSplit {...page.sections.hero} />
  <ContentBlock {...page.sections.story} className="bg-surface-linen text-role-body" />
</BaseLayout>
```

**Composition-only rule:** CUSTOM pages MUST use the components in the order specified by the resolved composition. Do not reorder, skip, or add sections outside the resolved composition.

**Parent-child deduplication rule:** If a component internally renders child items (e.g., a services overview that maps over card data inside its own template), do not also render those children as separate sections on the page. Before adding a section, verify that its content is not already rendered by a parent component above it.

**Orphan key violation rule:** Data keys in `data.sections` that are not referenced by any resolved-composition section MUST be reported as violations (in strict mode) or warnings (in non-strict mode). They must never be silently rendered or ignored. The resolved composition is the sole authority for what renders on a CUSTOM page.

#### Named Template Types (SERVICE, LOCATION, PRODUCT, etc.)

For each key in the resolver's `families` map:

**No residual-key fallback:** Render only sections declared in `contentArea.sections` (plus valid conditional handling). Any additional render-eligible data key not referenced by the resolved composition is an orphan-key violation and must be reported, not auto-rendered.

1. **Read template composition JSON** from `composition_maps_path/templates/<family-key>.json` using the key exactly as printed. Its `pages[]` array is the resolved member list for this family.
2. **Create a root rest route file** at `src/pages/[...<param>].astro`, one family per route file, whose `getStaticPaths` emits exactly the resolved members at their own routes:
   - `<param>` is the family key `family-membership.ts check` prints (the template composition file's basename without `.json`; `templateType` is a label, never the key) with every character outside `[A-Za-z0-9]` replaced by `_`. Example: `service-location` gives `[...service_location].astro`. Astro refuses a hyphen in a param name, which is why hyphens become `_`.
   - Assign params over the family keys in sorted order. A param already taken gets the first free numeric suffix from 2 (`service_location2`).
   - `getStaticPaths` inlines the family's resolved members (template composition `pages[]`) as `{ unit_id, route }` pairs. `route` is that unit's writer-manifest `route` (`loadWriterManifest`). Each entry returns `params: { <param>: <route without leading and trailing slashes> }`, so `/bed-bugs/amherst-ny` gives `bed-bugs/amherst-ny`.
   - Page data loads by `unit_id` from the derived page data at `src/data/<family>/<slug>.json`.
3. **Use Content Collections** for the data layer (defined in 5.1a), scoped to the resolved members — a data file for a unit absent from `pages[]` never produces a route. Collections load from the derived page data (`src/data/<family>/`). Collection names and `src/data/<family>/` folder names are data names and say nothing about routes.
4. **Mount site-wide chrome once** -- the layout mounts every `_component-map.json` `mount: "layout"` component once; no composition chrome object exists
5. **Render content area sections** from template composition's `contentArea.sections`:
   - **Legacy mode** (when `content_atoms` is absent): render the section `component` as a full-section renderer, passing the full section entry (`page.sections[consumerId]` typed props) as props. This is the existing behavior.
   - **Atom mode** (when `content_atoms` is present): render the section `component` once as a wrapper shell that owns spacing, background, decorations, and insertion point, passing `sectionId={page.sections[consumerId].sectionId}` for its root id. Then render each atom inside it in composition array order:
     1. For each entry in `content_atoms`, filter the section entry's items to those whose shape matches the atom `role`
     2. If `condition` is `"when_present"` and no matching items exist, skip this atom
     3. If `condition` is `"always"`, render the atom even when it receives no matching items
     4. Render the atom component with the matched items as props
   - The wrapper does **not** consume the section entry's items directly in atom mode; it provides the section container only
   - The resolved consumer ID (the `content_mapping` source ID, or the section's `consumer` field for multi-source and props-only entries) remains the authoritative section data key
   - **Repeated-role matching:** when multiple `content_atoms` entries share the same `role`, they consume matching items in encounter order. The first atom gets the first matching item, the second gets the next. Composition array order governs.
   - **Interaction with Steps 6-7:** atom rendering happens inside Step 5. Step 6 `conditional` checks gate the section as a whole (`page.sections[consumerId]` exists). Step 7 overflow applies to the wrapper section as a whole, not to individual atoms.
6. **Handle conditional sections** — check if content exists before rendering
7. **Apply overflow handling** — For content area sections with overflow triggers, apply the Overflow Implementation Pattern from Principle 6 using the resolved strategy.
8. **Record one binding per collection entry** — for every entry `getStaticPaths` emits, append a `{route, data_file, template, sources, unit_id}` binding to the batch result: `route` the member's writer-manifest route verbatim (never derived from a collection prefix), `data_file` the entry's data file, `template` the imported layout `.astro` or null, `sources` the root rest route file plus the entry's data file and the template (non-null only, sorted), and `unit_id` the collection entry's member unit id. The writer-manifest route reaches the worker through the member's data file — derive-page-data writes the writer census route there, normalized with the trailing slash stripped — so the binding's route is the route value in the member's own data file; the writer manifest itself is never an assembly input.

**Vocabulary Contract (MANDATORY for TypeScript composition systems):**

When building dynamic-route template pages with a TypeScript composition system (`_compositions.ts`), agents must create a **section-data map** — a single module that maps each composition section type to its data accessor function. This replaces ad-hoc per-case switch/case lookups.

Create `src/data/<family>/_section-map.ts`:
```typescript
import type { ServicePageSections } from './_types';

// Canonical section-to-data-key mapping (single source of truth)
// Keys derived from composition content_source/content_mapping headings via camelCase
const SECTION_KEYS = ['hero', 'services', 'whyChooseUs', 'faq', 'cta'] as const;
type SectionKey = typeof SECTION_KEYS[number];

export function getSectionData(data: ServicePageSections, key: SectionKey) {
  return data[key] ?? null;
}

export function validateSections(data: ServicePageSections, slug: string): string[] {
  const missing: string[] = [];
  for (const key of SECTION_KEYS) {
    if (data[key] == null) missing.push(`${slug}: section "${key}" resolved to null`);
  }
  return missing;
}
```

Use in the template (one lookup call, no switch/case):
```astro
---
import { getSectionData, validateSections } from '../data/services/_section-map';

const missing = validateSections(data, slug);
if (missing.length > 0) {
  console.warn('[COMPOSITION] Null sections detected:\n' + missing.join('\n'));
}

const heroData = getSectionData(data, 'hero');
---
{heroData && <HeroService {...heroData} />}
```

**Build-time completeness audit:** After assembling all template pages, iterate all pages × all composition sections and report any that resolve to null. A non-conditional section resolving to null is a vocabulary mismatch — the data file key does not match the composition's expected key.

**Structured data consumption:** `page.sections[key]` (e.g., `page.sections.hero`, `page.sections.faq`) is the primary content source for composition-mode template pages, where `page` is the member's derived data file normalized once through `normalizePage` from `src/utils/section-content.ts`. Keys are resolved consumer IDs: the metadata section identifier for 1:1 bindings, or the composition section's `consumer` field for multi-source and props-only entries. Respect the `conditional` flag: skip rendering when content is absent. Every non-conditional resolved-composition section has an entry (never absent). Each entry carries typed props matching its component's Props interface, spread into the component.

**Route projection consumption:** When a template composition section declares `dataSource.projection` as `service-family-routes` or `location-family-routes`, import the matching shared projection file and pass it as a typed `routes` prop. Use `src/data/shared/<projection>--<variant>.json` when the route's current service or location selects a variant. When the projection is `related-page-routes`, the variant is mandatory: import `src/data/shared/related-page-routes--<page-route-slug>.json` for the consuming route and pass it as the component's typed `items` prop instead — `items` is the dataSource-owned defining prop of `related-links` sections and never comes from composition `props`. Components consume the supplied hrefs; they never synthesize sibling-family URLs from slugs.

**Render obligations:** All typed props each entry carries MUST be rendered. Markdown content MUST be parsed before rendering via `set:html` or equivalent. See `kit/contracts.md` Section D.

```astro
---
// src/pages/[...service].astro — family key `service`
import { getEntry } from 'astro:content';
import ServiceLayout from '../layouts/ServiceLayout.astro';
import { normalizePage } from '../utils/section-content';
// ... component imports from template composition, e.g. '../components/sections/HeroService.astro'

export function getStaticPaths() {
  // Resolved members from the template composition's pages[], each with its
  // writer-manifest route. Folder and data-file scans never add routes.
  const members = [
    { unit_id: 'plumbing', route: '/plumbing' },
    { unit_id: 'electrical', route: '/electrical' },
    { unit_id: 'hvac', route: '/hvac' },
  ];
  return members.map(({ unit_id, route }) => ({
    params: { service: route.replace(/^\/+|\/+$/g, '') },
    props: { unit_id },
  }));
}

const { unit_id } = Astro.props;
const entry = await getEntry('services', unit_id);
const page = normalizePage(entry.data);
---
<ServiceLayout>
  <HeroService {...page.sections.hero} />
  <ContentBlock {...page.sections.description} />
  {page.sections.faq && <FaqAccordion sectionId={page.sections.faq.sectionId} items={page.sections.faq.items} />}
</ServiceLayout>
```

```astro
---
import SectionSpecialtyBody from '../components/sections/SectionSpecialtyBody.astro';
import SectionLabel from '../components/blocks/SectionLabel.astro';
import SectionHeading from '../components/blocks/SectionHeading.astro';
import ContentBody from '../components/sections/ContentBody.astro';
import CalloutBox from '../components/blocks/CalloutBox.astro';
import { normalizePage } from '../utils/section-content';

const page = normalizePage(data);
const specialty = page.sections['specialty-body'];
const introItems = specialty.items.filter((item) => item.shape === 'section-intro');
const bodyItems = specialty.items.filter((item) => item.shape === 'body-prose');
const calloutItems = specialty.items.filter((item) => item.shape === 'callout');
---
<SectionSpecialtyBody sectionId={specialty.sectionId} background="base" foregroundRole="text-role-body">
  {introItems[0] && <SectionLabel {...introItems[0]} />}
  {introItems[1] && <SectionHeading {...introItems[1]} />}
  <ContentBody items={bodyItems} />
  {calloutItems[0] && <CalloutBox {...calloutItems[0]} />}
</SectionSpecialtyBody>
```

#### SECONDARY Pages

For SECONDARY pages (privacy, terms):

1. **No composition JSON** — these use a simple prose wrapper
2. **Create a simple page** that renders markdown content in a minimal layout
3. **Chrome:** Standard header + footer mounted once by the layout
4. **Content:** Rendered markdown from the writer deliverables

```astro
---
import ProseLayout from '../layouts/ProseLayout.astro';
import { md } from '../utils/markdown';
import data from '../data/pages/privacy.json';
---
<ProseLayout title={data.meta.title}>
  <article class="prose prose-lg mx-auto">
    <Fragment set:html={md(data.content)} />
  </article>
</ProseLayout>
```

> **Note:** SECONDARY pages MUST render content through `md()` — never raw `set:html` on writer content.

## Post-Composition Mockup Verification

Run this section only for HOME, CUSTOM, and named-template pages when handoff-level `fidelity_sources` contains a `canonical` entry.

After assembling the page, compare content-level values against the canonical mockup:

1. Compare headings, descriptions, CTA labels, item counts, and grid parameters.
2. When extracted data diverges from the mockup and the correction follows deterministically from the resolved composition or explicit data mappings, correct the data binding and log `[FIDELITY] Corrected [field] in [section]: [old] -> [mockup value]`.
3. When content exists in the mockup but no data source exists for it at all, hard fail with `[FIDELITY] HALT: [field] in [section] has no data source`.
4. Corrections must remain deterministic. This verification step corrects data bindings, not page structure.

## Output

Astro page files in `src/pages/` organized by URL structure.

The batch result also carries one binding per assembled page for `finalize/page-assembly-finalize`, mirroring the `forms-config-v1` collection pattern: `{route, data_file, template, sources, unit_id}`. `route` is the page's IA url, `data_file` the page data JSON or null, `template` the imported layout `.astro` or null, `sources` the route file plus the data and template files (non-null only, sorted), and `unit_id` the page's unit id (the collection entry's for dynamic routes). Dynamic routes record one binding per collection entry instead of one per page file. The batch log carries them in the body under a `## Bindings` heading, one line per binding, each line a YAML flow mapping — `- {route: <route>, data_file: <file-or-null>, template: <file-or-null>, sources: [<sorted sources>], unit_id: <unit id>}` — the log is the result finalize reads, and a batch whose assembled pages bind no entry there is incomplete however clean its page files.

## Validation

- [ ] Every CUSTOM page has a corresponding `.astro` file matching its URL
- [ ] CUSTOM pages render components in the exact order from the resolved composition
- [ ] Template families use Content Collections with `getStaticPaths`
- [ ] SECONDARY pages use prose wrapper layout
- [ ] All component imports match the composition's `component` references
- [ ] Page data imports match the content extraction output
- [ ] Section backgrounds resolved per the three-state contract (inherit, `bg-surface-<name>`, or component-owned)
- [ ] Conditional sections check for content presence before rendering
- [ ] Svelte islands used only for interactive components
- [ ] No hardcoded content in page files (all from data imports)
- [ ] Sections with overflow triggers render overflow content using the resolved strategy (subsection as a separate visual block, accordion as `<details>`/`<summary>`, or readmore as a truncated toggle)
- [ ] Overflow partitioning uses source markdown split, not post-render HTML surgery
- [ ] Composition-mode CUSTOM pages consume `page.sections[key]` typed props (all sections are structured)
- [ ] Composition-mode template pages consume `page.sections[key]` typed props (all sections are structured)
- [ ] Template sections with `content_atoms` render the wrapper once and atoms as children
- [ ] Template sections without `content_atoms` keep the legacy full-section render path
- [ ] Atom rendering follows composition array order rather than raw data item order
- [ ] Template pages respect `conditional` flag — skip rendering when content absent
- [ ] Every render-eligible key in the data file is rendered or explicitly classified (metadata/conditional) — no orphan keys
- [ ] When handoff-level `fidelity_sources` is present, the mockup fidelity gate ran and all corrections are logged
- [ ] When handoff-level `fidelity_sources` is present, post-composition verification ran and all discrepancies are logged or halted
- [ ] When handoff-level `fidelity_sources` is present, render verification receives built-output-normalized `approved_image_sources` derived from the canonical source
- [ ] Every collection prop (`items`, `stats`, `steps`, `groups`) is iterated fully
- [ ] Markdown content is parsed before rendering via `set:html` or equivalent
- [ ] When `offer_slug` is bound, pages exist only at `src/pages/<slug>/index.astro`, `src/pages/<slug>/v/<variant>.astro`, `src/pages/<slug>/disclaimer.astro`, `src/pages/<slug>/thank-you.astro` (and `src/pages/<slug>/privacy.astro` when the privacy split resolves per-offer), each with `export const prerender = true`
- [ ] Every provider-backed form invocation carried `form_key`, page-scope `owner`, and `file_upload_field` when the unit's `form_keys` entry declares it; forms/formspark resolved provider fields from the unit's `form_keys` row and the rendered form component received one `formspark` object
- [ ] When `offer_slug` is bound, every `forms/formspark` invocation carried the offer's own `form_key` and page-scope `owner`, `thank_you_path: /<slug>/thank-you`, and `variant` (`main` on the index page)
- [ ] When `offer_slug` is bound, the privacy split was evaluated and its `PRIVACY-SPLIT` line recorded in `log_path` with vendor declarations or `none` on both sides and a nonblank reason: shared `/privacy` and shared consent only when both policies declare the same vendor set and the same purposes for each vendor, otherwise a per-offer `src/pages/<slug>/privacy.astro` plus a consent config under `src/offers/<slug>/`
