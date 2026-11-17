---
version: "3.0.0"
skill: arch-create-wireframe
purpose: Wireframe contracts for all scopes
---

# Wireframe Contracts

`E` = `evidence_path` = `<deliverables>/architecture/evidence/<project>/`. `W` = `output_path` = `<deliverables>/architecture/wireframes/<project>/`. The shared reader `.claude/skills/_shared/libraries/wireframe/wireframe.ts` owns the layout and every strict shape below.

## Section List Format

Every public stem list `W/wireframes/<stem>.md` uses this format, section names and order only:

```markdown
---
template-type: [TYPE]
status: [draft|review|final]
---

# [PAGE TYPE] Wireframe

## Sections

1. hero
2. [section-id]
3. [section-id]
...
```

Section identifiers are **kebab-case** (`hero`, `service-intro`, `faq`, `cta-banner`). They are used end to end: by the writer as `<!-- section: {id} -->` markers, by the composition skill for mapping, and by dev-build for content extraction. See `/.claude/skills/_shared/constants/section-markers.json`.

`assemble-wireframes.ts` renders the stem list from the stem brief's `required_sections`, so the two never disagree. Traceability metadata never enters the public file.

The section id vocabulary is the first-column backticked ids of the tables in the three `libraries/*-patterns.md` files.

## What Wireframes Do Not Contain

- **No Required/Optional element lists**: the writer decides the elements of each section
- **No paragraph mandates or minimum lengths**
- **No layout prescriptions**: that is the designer's domain
- **No positions, ranks or competitor names**, and no copied competitor text

## Files

| File | Writer |
|---|---|
| `E/route-facts.yaml` | `plan-units.ts` (prep) |
| `E/units/<read>.yaml` | `plan-units.ts` (prep) |
| `E/cards/<read>.yaml` | batch worker (`patterns/topic-card`) |
| `E/topic-map.yaml` | `pool-cards.ts` (finalize) |
| `E/counts.yaml` | `count-topics.ts` (finalize) |
| `W/_section-source-map/<stem>.yaml` | finalize model (`finalize/pool-stems`) |
| `W/wireframes/<stem>.md` | `assemble-wireframes.ts` |
| `W/wireframes/briefs/<stem>.yaml` | `assemble-wireframes.ts` |
| `W/wireframes/briefs/<stem>/<route-key>.yaml` | `assemble-wireframes.ts` |
| `W/overrides.yaml` | operator only |
| `W/_wireframe-notes.md` | `finalize/wireframe-merge` |

## Stems

One function, `resolveStem` in the shared reader, maps a page to its stem:

- `/` is `home`. Home always gets a stem.
- A CUSTOM page uses its route key with `/` replaced by `-` (`/about` is `about`).
- A `geo_area` page uses the stem of its parent route.
- Every other template type uses `BASE_STEMS` in the shared reader, the type-to-base-stem table for the local, national and e-commerce scopes.

A split stem is `<base>-<suffix>`. Its sidecar declares `base_stem: <base>` and inherits the base stem's override entries.

Route key: the route without its leading and trailing slash, inner slashes kept. `/` is `index`. `/city/buffalo/termite` gives `W/wireframes/briefs/<stem>/city/buffalo/termite.yaml`.

## Route Facts

`E/route-facts.yaml`, one entry per scope page:

```yaml
pages:
  - route: /city/buffalo/wasp
    page_role: city_service
    template_type: SERVICE-LOCATION
    stem: service-location
    services: [<service>]
    locks: [{key: <lock key>, offered: true}]
    disclosures: [<disclosure text>]
    office: <office>          # optional
    area: <area>              # optional
    evidence: <Evidence>      # facts_only reason thin also carries read
```

Route facts are `services`, `locks`, matching disclosures, or a geo office or area. A page with a read or route facts gets a page brief. A page with neither (about, contact, legal) reads only its stem brief.

## Unit Input

`E/units/<read>.yaml`, one per usable read (not thin, status ok):

```yaml
read: {id: <read id>, query: <query>, place: <place>}
routes: [<route>, ...]
services: [<service>, ...]
locks: [{key: <lock key>, offered: true|false}]
card: cards/<read>.yaml       # relative to E
digests: [<usable digests of the read's pages, sorted by id>]
```

Manifest row (`plan-units.ts`): `{unit_id: <read id>, unit_type: read-card, spec_path: E/units/<read>.yaml, path: E/cards/<read>.yaml, output_path: E/cards/<read>.yaml, status: pending}`.

## Card

`E/cards/<read>.yaml`:

```yaml
read: <read id>
topics:
  - topic: <text>
    service: <service>            # optional
    heading_ids: [<heading id>, ...]
    heading_directive: <text>     # optional
    resolution_brief: <first-sentence answer, then what to resolve>
    required_topics: [<text>, ...]
```

One topic per distinct subject in the digest headings. One topic per lock, whose text is the lock key exactly.

## Sidecar

`W/_section-source-map/<stem>.yaml`:

```yaml
stem: <stem>
template_type: <TYPE>
base_stem: <base>               # split stems only
routes: [<route>, ...]
blocks: [<block>, ...]          # libraries/section-patterns.md §Blocks
sections:
  - id: <section id>
    source_tier: consensus | rare | lock | client_fact | default | operator
    source_name: <ref per §Source Tiers>
    topics: [<card topic text or lock key>, ...]
    resolution_brief: <text>
omission_waivers:
  - section_id: <section id>
    source_tier: <tier>
    source_name: <topic text or lock key>
    reason: <specific rationale>
    template: <TYPE>
    read: <read id>             # lock waivers
    counts: {usable_page1: <n>, usable_page2: <n>, winners_with: <n>, page2_with: <n>}  # lock waivers
    ref: <path under business>  # client_fact waivers
```

A section hosts a topic or lock when its `topics` lists the exact text.

## Source Tiers

| Tier | `source_name` / `ref` resolves to |
|---|---|
| `consensus` | `<read>#<topic>`: a card topic held by most winning pages of the read |
| `rare` | `<read>#<topic>`: a card topic held by few winning pages |
| `lock` | a lock key of a page of that stem |
| `client_fact` | `<path under business>[#<top-level key>]`: the file exists and the key is non-empty |
| `default` | a pattern-library section id |
| `operator` | `overrides.yaml#<stem>.<field>[.<section_id>]`: an entry in `W/overrides.yaml` |

## Locks

A lock's topic text is its key exactly. A lock is offered when the key, with category suffixes stripped, holds an offering's record name or alias as a word (`lockOffered`, shared by prep, assembly and the gate). Outcomes, set by `assemble-wireframes.ts`:

| Case | Page brief lock | Sidecar waiver |
|---|---|---|
| Not offered | `{key, dropped: {reason: not_offered}}`, log `LOCK_NOT_OFFERED <route> <key>` | `source_tier: client_fact`, `source_name: <key>`, `ref: <offerings folder>/` (`services/` on local) |
| Punished for the read | `{key, dropped: {reason: punished}}` | `source_tier: lock`, `read`, the four counts from `E/counts.yaml` |
| Host section prohibited by overrides | `{key, dropped: {reason: operator, section_id}}` | none |
| Else | `{key, section_id}` | none |

A facts-only landing page keeps its locks.

## Hero

The hero section is any id matching `^hero(-|$)`. It keeps a `resolution_brief` and never carries a `heading_directive`: SEO planning owns the exact H1. Assembly never copies a directive there, and the gate refuses one (`HERO_DIRECTIVE`).

## Word Ceiling

Per section, the median `words` of the digest headings mapped to its hosted card topics, rounded up to the next 10. `null` when no heading maps (facts-only, `default` and `operator` sections). No minimum.

## Local Area

Pattern `local-area` asks for nearby towns, neighbourhoods, landmarks and local market content. Every stem holding a `city_service` page holds it, source `{kind: client_fact, ref: locations/<office>/geo-areas.md}`, else the gate fails `AREA_SECTION_MISSING`.

## Geo Pages

A geo page resolves to its parent landing page's stem and borrows that page's read. Its brief `evidence` is `{kind: read, read: {id, query, place} of the parent's read, borrowed_from: <parent route>}`. It is never a unit.

## Briefs

Stem brief `W/wireframes/briefs/<stem>.yaml`:

```yaml
stem: <stem>
template_type: <TYPE>
routes: [<route>, ...]
blocks: [<block>, ...]
required_sections: [<SectionEntry>, ...]
prohibited_sections: [{section_id: <id>, reason: operator, source: <ref>}]
```

Page brief `W/wireframes/briefs/<stem>/<route-key>.yaml`:

```yaml
route: <route>
stem: <stem>
evidence: <Evidence>
required_sections: [<SectionEntry>, ...]
prohibited_topics: [<ProhibitedTopic>, ...]
prohibited_sections: [{section_id: <id>, reason: operator, source: <ref>}]
locks: [{key: <key>, section_id: <id>} | {key: <key>, dropped: {reason: punished | not_offered}} | {key: <key>, dropped: {reason: operator, section_id: <id>}}]
```

`SectionEntry`:

```yaml
section_id: <id>
source: {kind: consensus | rare | lock | client_fact | default | operator, ref: <ref>}
required_topics: [{topic: <text>, source: {kind: <tier>, ref: <ref>}}]
heading_directive: <text>       # optional, never on the hero
resolution_brief: <text>
word_ceiling: <n> | null
```

`Evidence`: `{kind: read, read: {id, query, place}, borrowed_from?: <route>}` or `{kind: facts_only, reason: thin | captcha_skipped | unread | no_read}`.

`ProhibitedTopic`:

```yaml
topic: <text>
reason: punished | not_offered | operator
source: <ref>
counts: {usable_page1, usable_page2, winners_with, page2_with} | {banning_pages, read_pages}   # evidence reasons only
reads: [<read id>, ...]         # evidence reasons only
borrowed: true                  # borrowed bans only
```

A section hosting several topics keeps their entries in sidecar order and takes `heading_directive` from the first. A page brief carries exactly the sections of its stem. Assembly prints `CHANGED <route>` for every existing brief whose content changed and `NEW <route>` for a new one.

## Facts-Only Briefs

A page with route facts but no usable read gets a facts-only brief: `evidence: {kind: facts_only, reason}`, with reasons `thin` (own read thin, accepted), `captcha_skipped` (in the report's `skipped_pages`), `unread` (in the report's `unread_pages`) and `no_read`. Its sections carry route-fact topics (services, locks, disclosures) and no card topics.

`captcha_skipped` and `unread` briefs also get borrowed bans: each topic `punished` for more than half of the read pages of the same stem enters `prohibited_topics` as `{topic, reason: punished, source, counts: {banning_pages, read_pages}, borrowed: true}`. Assembly prints `BORROWED_BAN <route> <topic> <n>/<m>`.

## Omission Waivers

Waivers are omission only. They clear a card topic or lock that the stem does not host. They never back an emitted section.

- Card topic: `source_tier` `consensus` or `rare`, `source_name` = the topic text.
- Not-offered lock: `source_tier: client_fact`, `source_name` = the key, `ref`.
- Punished lock: `source_tier: lock`, `source_name` = the key, `read`, the four counts.

`finalize/wireframe-merge` promotes validated waivers into `_wireframe-notes.md`.

## Overrides

`W/overrides.yaml`, written by the operator by hand:

```yaml
<stem>:
  required_sections: [<section id>, ...]
  prohibited_sections: [<section id>, ...]
  required_topics: {<section id>: [<topic>, ...]}
  prohibited_topics: [<topic>, ...]
```

Operator entries win over evidence and land in the brief with source kind `operator` and `ref` `overrides.yaml#<stem>.<field>[.<section_id>]`. A required section absent from the evidence is added with facts-only content. A prohibited topic has `reason: operator` and no evidence fields. A split stem inherits its base stem's entries. Topics are free text and not checked.

The prep gate and `assemble-wireframes.ts` check keys before any entry applies: stem keys against the route-facts stems plus the sidecar stems, section ids against the section id vocabulary. A failed key halts `OVERRIDE_STALE: <file>: <key>`, exit 1, nothing written.

## Strict Keys

Briefs, cards, sidecars, overrides, route facts and unit inputs are read through the shared reader's strict shapes. An unknown key fails with `WIREFRAME_INVALID: <file>: <where>: unknown key; allowed ...; rerun wireframing`. No file carries a version field.
