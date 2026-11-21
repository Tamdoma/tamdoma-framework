---
version: "1.0.0"
skill: dev-build-astro
purpose: Canonical data file output schema, component-to-parser registry, and key derivation rules for composition-driven extraction
---

# Composition Data Contracts

## A. `composition-data-v1` Schema

The **one** output shape for data file entries when composition-driven extraction (Mode A) is active.

Every composition section produces a data entry with these required fields:

| Field | Type | Description |
|-------|------|-------------|
| `sectionId` | string | The resolved consumer ID — the exact storage key for this entry. For N=1 CUSTOM and TEMPLATE writer bindings this is the metadata section identifier; for N>1 CUSTOM writer-source slices it is the derived `<content_source>--<slug>` key; a section's `consumer` field overrides both. A multi-source section (ordered `content_source`/`content_mapping` list) produces one entry whose blocks concatenate the listed sources' content units in declared order. A props-only section (`content_source`/`content_mapping`: `"props"`) produces a normal entry whose `blocks[]` may be empty; its content lives entirely in resolved composition props. Multi-source and props-only sections must declare `consumer`. |
| `parseStatus` | `"structured"` | All entries are structured with `blocks[]` — unrecognized shapes produce canonical `shape: "body-prose"` blocks |
| `component` | string | The `comp-*` ID from the composition section (e.g., `"comp-section-faq"`) |

**Structured entries** (`parseStatus: "structured"`) additionally contain typed props matching the target component's Props interface.

Every section entry contains a `blocks[]` array of content units. If no typed parser matches, blocks are stored with `shape: "body-prose"` — content is never dropped.

### Storage by page type

| Page Type | Storage Path | Example |
|-----------|-------------|---------|
| CUSTOM | `data.sections[sectionId]` (nested under `sections` wrapper) | `data.sections.hero`, `data.sections["hub-content--intake"]` |
| TEMPLATE | `data[sectionId]` (flat, no wrapper) | `data.hero`, `data.faq` |

Section entries are keyed by their `sectionId`; `entry.sectionId` must equal the containing key exactly.

---

## B. Component-to-Parser Registry

When applying Mode A extraction, the agent inspects the target component's Props interface and selects the matching parser from this registry. Parsers are listed in priority order — the first match wins.

| Priority | Target Component Pattern | Parser | Output Shape |
|----------|------------------------|--------|-------------|
| 1 | Props with `items: Array<{question, answer}>` (FAQ) | `parseFaqs()` | `{ heading, items: Array<{question: string, answer: string}> }` |
| 2 | Props with `steps: Array<{step, title, description}>` | `parseNumberedSteps()` | `{ steps: Array<{step: number, title: string, description: string}> }` |
| 3 | Props with `features[]` or `items[]` with `{title, description}` | `parseBoldLeadList()` | `{ items: Array<{title: string, description: string}> }` |
| 4 | Props with `stats[]` or stat/metric arrays | `parseStats()` | `{ stats: Array<{value: string, label: string}> }` |
| 5 | Props with `headline` + `ctaText` + `ctaHref` | CTA parser | `{ headline: string, body: string, ctaText: string, ctaHref: string }` |
| 6 | Props with `body` (prose) or `heading` + prose content | Heading + body parser | `{ heading: string, body: string }` |
| 7 | No pattern match (plain prose) | Prose block | `{ blocks: [{ heading, content, shape: "body-prose" }] }` (structured, never raw fallback) |

**Extensibility:** When a project introduces a component with a novel Props shape (e.g., timeline, pricing table, comparison grid), the agent should:
1. Inspect the component's Props interface from the component library
2. Create a project-local parser that produces output matching those Props
3. Use `parseStatus: "structured"` for the result

If no pattern matches, store as a structured `body-prose` block — never silently drop or flatten the content.

---

## C. Key Derivation Precedence

### Primary (deterministic): Vocabulary Manifest

When `_vocabulary-manifest.json` exists in `composition_maps_path`, use its `canonicalDataKey` values as the authoritative key names for N=1 CUSTOM sources and TEMPLATE sources.

For N>1 CUSTOM writer-source groups, the manifest's source-keyed shadow row is cardinality metadata only. It must not provide one overriding `canonicalDataKey` for that shared source because the verifier derives one render key per consumer from the live composition section props; each consumer still has its own consumer-keyed row.

### Section Key Derivation

For TEMPLATE sections and CUSTOM `content_source` values with exactly one consumer on the page, the data key is the metadata section identifier directly. The `content_source`/`content_mapping` value in composition JSON is already a kebab-case section ID from the wireframe (e.g., `"hero"`, `"service-intro"`, `"faq"`).

### Consumer ID resolution

Every composition section resolves to one consumer ID that is the entry's data key (`sectionId`). An explicit `consumer` field (kebab-case) wins when present and is required for multi-source and props-only sections. Otherwise the consumer ID is the bare writer section ID for a single listed source, the derived `<content_source>--<slug>` key for an unlabeled N:1 slice, or the canonical dataset stem for a `dataSource` section. Two sections resolving to the same consumer ID on one page are a collision — HALT `CONSUMER_ID_COLLISION`.

For CUSTOM pages where one `content_source` is consumed by multiple composition sections, each consumer's data key is derived as:

```text
<content_source>--<slug>
```

`<slug>` is computed from the matched H3 content-unit heading:

1. Match candidate selection: use `props.eyebrow` first, then `props.heading`.
2. Match normalization: lowercase, trim, and collapse internal whitespace runs to one space. Do not strip trailing punctuation, and do not use punctuation-insensitive matching.
3. Slugification: lowercase, trim, collapse whitespace, remove combining marks, replace every run of non-`[a-z0-9]` characters with one hyphen, collapse repeated hyphens, and trim leading/trailing hyphens. The result must be a kebab-case metadata-style key segment.

Two consumers that derive the same key are ambiguous. HALT with `N1_SOURCE_UNRESOLVED`; never choose by position and never overwrite a prior slice. The derivation applies within a single listed source: a multi-source consumer listing a shared source still needs a resolved slice binding for that source, even though its entry stores under its `consumer` ID.

**Examples:**

| Content Source (Section ID) | Data Key |
|-----------------------------|----------|
| `"hero"` | `hero` |
| `"faq"` | `faq` |
| `"service-intro"` | `service-intro` |
| `"pricing-tiers"` | `pricing-tiers` |
| `"cta-banner"` | `cta-banner` |
| `"hub-content"` with consumer heading `"Intake & Planning"` | `hub-content--intake-planning` |

**HALT** on duplicate keys within a single page — collision indicates ambiguous section naming.

---

## D. Render Obligations

These obligations apply at the page-assembly boundary for every structured section entry.

1. **Iterate all blocks.** Page-assembly and downstream components MUST render all entries in a section's `blocks[]` array.

2. **Parse markdown before rendering.** When a section's content contains markdown and the target component renders via `set:html` or equivalent, page-assembly MUST parse the markdown before passing it to the component. Rendering raw markdown syntax as visible text is a contract violation.

3. **Surface ambiguous format.** When content format is ambiguous and cannot be determined from explicit section metadata or the component-to-parser registry above, log a warning with section details: `[CONTRACT] Ambiguous content format in section [id] - verify render path`. Do not silently guess a render mode.

Data extraction SHOULD declare content format per section in extraction output metadata when the format is not plaintext. This remains a SHOULD, not a MUST.

---

## E. Worked Example: Full Extraction Chain

**Input:** A CUSTOM page `about.md` with a composition JSON:

```json
{
  "$schema": "composition-v1",
  "page": "/about/",
  "pageType": "CUSTOM",
  "sections": [
    {
      "order": 1,
      "component": "comp-hero-about",
      "content_source": "hero",
      "background": "base"
    },
    {
      "order": 2,
      "component": "comp-section-faq",
      "content_source": "faq",
      "background": "linen"
    }
  ]
}
```

**Step 1 — Content source resolution:**
- `"hero"` → section ID → `sections["hero"]` (parsed from `<!-- section: hero -->` marker in about.md)
- `"faq"` → section ID → `sections["faq"]` (parsed from `<!-- section: faq -->` marker in about.md)

**Step 2 — Data key:**
- Each source has one consumer on this page, so the section ID is the data key directly: `hero`, `faq`
- No N>1 derived key is needed

**Step 3 — Parser application:**
- `comp-hero-about` Props has `heading` + `body` → parse `sections["hero"].blocks` → `parseStatus: "structured"`
- `comp-section-faq` Props has `items: Array<{question, answer}>` → parse `sections["faq"].blocks` (each content unit = one Q&A) → `parseStatus: "structured"`

**Step 4 — Data file output** (`src/data/pages/about.json`):

```json
{
  "meta": { "title": "About Us", "description": "..." },
  "sections": {
    "hero": {
      "sectionId": "hero",
      "parseStatus": "structured",
      "component": "comp-hero-about",
      "blocks": [
        { "heading": "About Our Practice", "content": "We've been serving...", "shape": "body-prose" }
      ]
    },
    "faq": {
      "sectionId": "faq",
      "parseStatus": "structured",
      "component": "comp-section-faq",
      "blocks": [
        { "heading": "Frequently Asked Questions", "content": "", "shape": "faq-list" }
      ],
      "items": [
        { "question": "What insurance do you accept?", "answer": "We accept most..." }
      ]
    }
  }
}
```

**Step 5 — Page assembly** (`src/pages/about.astro`):

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import HeroAbout from '../components/heroes-banners/HeroAbout.astro';
import SectionFaq from '../components/faq/SectionFaq.astro';
import data from '../data/pages/about.json';
---
<BaseLayout title={data.meta.title}>
  <HeroAbout {...data.sections.hero} className="bg-surface-base text-role-body" />
  <SectionFaq {...data.sections.faq} className="bg-surface-linen text-role-body" />
</BaseLayout>
```

Each composition section renders through its specified component — not through a generic prose fallback.

---

## F. Enriched Composition: Override Merge Example

When a composition section carries `props` and/or `images`, content extraction merges those values into the structured section entry before writing the data file.

### Props merge

**Input:** Composition JSON with `props`:

```json
{
  "order": 1,
  "component": "comp-hero-home-image",
  "content_source": "hero",
  "props": {
    "headingLine1": "Aesthetic",
    "headingLine2": "Medicine",
    "locationLabel": "Harrison, NY"
  }
}
```

**Content-parsed entry** (before merge):

```json
{
  "sectionId": "hero",
  "parseStatus": "structured",
  "component": "comp-hero-home-image",
  "blocks": [
    { "heading": "Aesthetic Medicine", "content": "Dr. Epstein's practice...", "shape": "body-prose" }
  ]
}
```

**After composition-override merge:**

```json
{
  "sectionId": "hero",
  "parseStatus": "structured",
  "component": "comp-hero-home-image",
  "blocks": [
    { "heading": "Aesthetic Medicine", "content": "Dr. Epstein's practice...", "shape": "body-prose" }
  ],
  "headingLine1": "Aesthetic",
  "headingLine2": "Medicine",
  "locationLabel": "Harrison, NY"
}
```

The `headingLine1`, `headingLine2`, and `locationLabel` values came from composition `props`, not from content parsing. Page assembly spreads the entire entry into the component, so the component receives both content-parsed and composition-override values.

### Images preservation

**Input:** Composition JSON with `images`:

```json
{
  "order": 2,
  "component": "comp-section-trust-grid",
  "content_source": "trust",
  "images": [
    { "slot": "card-1", "media_path": "/.spec/shared/business/media/photos/trust-1.jpg" },
    { "slot": "card-2", "media_path": "/.spec/shared/business/media/photos/trust-2.jpg" },
    { "slot": "card-3", "media_path": "/.spec/shared/business/media/photos/trust-3.jpg" },
    { "slot": "card-4", "media_path": "/.spec/shared/business/media/photos/trust-4.jpg" }
  ]
}
```

**After composition-override merge:**

```json
{
  "sectionId": "trust",
  "parseStatus": "structured",
  "component": "comp-section-trust-grid",
  "blocks": [
    { "heading": "Why patients stay with us", "content": "...", "shape": "body-prose" }
  ],
  "images": [
    { "slot": "card-1", "media_path": "/.spec/shared/business/media/photos/trust-1.jpg" },
    { "slot": "card-2", "media_path": "/.spec/shared/business/media/photos/trust-2.jpg" },
    { "slot": "card-3", "media_path": "/.spec/shared/business/media/photos/trust-3.jpg" },
    { "slot": "card-4", "media_path": "/.spec/shared/business/media/photos/trust-4.jpg" }
  ]
}
```

The `images` array is preserved as a stable structured field on the section entry, not flattened into synthetic top-level keys. The component reads per-slot image assignments from the `images` array by slot name.

### SectionImage normalization

After `phases/media-asset-integration` and before `phases/page-assembly`, `phases/image-prop-wiring` normalizes every image-bearing section entry to this canonical storage shape:

```ts
type SectionImage = {
  slot: string;
  /** Publisher-mapped URL: the site-media-map.json url the source identity
   *  resolved to (a /media/ planned destination, /offers/<slug>/media/ when
   *  offer-scoped). Satellite image-manifest-v1 sources keep their staged
   *  public/images/ path instead. */
  src: string;
  alt: string;
  source: "composition" | "media-manifest-v1" | "image-manifest-v1" | "site-media-map";
  /** Rendered width in px, copied verbatim from the site-media-map.json entry
   *  when src resolved through the map; absent on satellite /images/ sources. */
  width?: number;
  /** Rendered height in px, copied verbatim from the map entry. */
  height?: number;
  /** Publisher responsive list ({url, width}[]): derived renditions then
   *  the published file itself, largest last; copied verbatim from the
   *  map entry. The OptimizedImage /media form emits them as srcset. */
  candidates?: { url: string; width: number }[];
  treatment?: {
    objectFit?: string;
    aspectRatio?: string;
    overlay?: string;
    filter?: string;
    objectPosition?: string;
    cropGravity?: string;
  };
};
```

`alt` MUST be a non-empty string. Decorative-image semantics require a future explicit contract field before empty alt text is allowed; the current verifier rejects empty strings to keep the data shape deterministic.

The `width`, `height` and `candidates` copy rule is the one in `phases/image-prop-wiring.md` Step 5: present only when the resolved `site-media-map.json` entry carries them; satellite `image-manifest-v1` images staged under `/images/` keep their current shape.

`entry.images` is always the canonical multi-slot field. When `entry.images.length === 1`, `entry.image` is derived from and byte-equivalent to `entry.images[0]` for components whose Props contract expects a singular `image` prop, so the alias carries the same fields including `width`/`height`/`candidates`. When more than one image is present, no singular alias is derived.

Source precedence is:

1. Composition-explicit `images[]` preserved by content extraction.
2. Manifest-derived assignment already written by `phases/media-asset-integration` (`heroImage`, `backgroundImage`, `galleryImages`). Manifest `src`/`hero`/`gallery` values are `source_identity` strings (pool `source_path`, bundle `delivered_path`, or composition `media_path`), resolved to map `url`s by `phases/site-media-publish` — never literal `/images/` or `/media/` paths in the manifest itself.
3. Component fallback from the resolved component variant only when the variant does not require an image.

Treatment precedence remains owned by `phases/media-asset-integration` Step 3C. The image-prop wiring phase consumes the resolved treatment output verbatim for manifest-derived sources. For composition-explicit `images[]` that did not pass through Step 3C, it may fall back to the resolved component variant's `imageTreatment`.

The canonical HALT predicate is: if the resolved component variant carries `requiresImage: true` and no source resolves for its required slot, halt with `IMAGE_PROP_SOURCE_MISSING`. If `_component-map.json` lookup misses, halt `IMAGE_PROP_COMPONENT_NOT_FOUND`.

Satellite image manifests use `_schema_version: "1.0.0"` while this data contract uses the framework source literal `"image-manifest-v1"`. The adapter coerces schema major version `1.x.x` to `"image-manifest-v1"` and halts `IMAGE_PROP_SCHEMA_MAJOR_MISMATCH` on any future major version until the adapter is updated.

`IMAGE_PROP_ASSET_MISSING` and `IMAGE_PROP_UNSAFE_PATH` cover post-translation paths introduced by `phases/image-prop-wiring`. `phases/media-asset-integration` Step 3 owns manifest identity safety; destination existence is owned by `phases/site-media-publish` (`SITE_MEDIA_DERIVATIVE_MISSING`).

When `assignment-manifest.json` exists under the composition maps directory, `phases/image-prop-wiring` rechecks every manifest-declared slot against the wired data after normalization by invoking the shared `image-slot-assignment` checker. This verification is independent of `requiresImage`: `requiresImage` absent remains a skip only for slots the manifest never declared. A manifest-declared slot with no wired bytes halts `IMAGE_SLOT_UNASSIGNED`; one `source_identity` bound to the same slot across two pages halts `IMAGE_SLOT_SHARED_IDENTITY`. Without the manifest the recheck is skipped and pre-assignment runs stay legal.

**Precedence rule:** `composition props > parsed content > component fallback`; for image sources, `composition images[] > media-manifest-v1 > image-manifest-v1 > component fallback`. Documented here and in `content-extraction.md` Mode A step 3b.

---

## G. Required Section Fields

Required fields come from each composition section's `binding.shown` — the prop names the approved design renders, learned before output and recorded in the composition — when the section carries a binding; a `binding.outside`-declared prop may stay empty. If a required shown prop resolves blank, `blankShownCovered` must pass or extraction halts with `SECTION_FIELD_EMPTY`. The predicate exempts a blank ref-bound non-heading prop only when another prop of the same section renders non-heading body text from the same writer source. To qualify for the exemption when writer evidence is available, the source's H1/H2 text must also appear in an entry prop outside `blocks`. Blank shown headings and blank shown literals still halt. A section without a binding keeps the role's `required_fields` contract: shape-defining collections (`stats`, related-links `links`, child-listing `items`) stay required by role via the section-shape vocabulary. The same split holds for props-only sections — bound ones check `shown` only — while an unbound props-only section keeps the stats-item contract (each `stats[]` item's `value` and `label`).

Hero presence is still required where the composition declares a hero section. Unreadable hero data or a hero entry that fails the required-field rule halts extraction. Consumed by `subroutines/finalize/coverage.md` Step 4.1.
