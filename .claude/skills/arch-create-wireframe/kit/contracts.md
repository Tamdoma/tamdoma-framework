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

Section ids come from two vocabularies. The library ids are the first-column backticked ids of the tables in the three `libraries/*-patterns.md` files, and they are needed only for a section the operator adds through `required_sections`. A stem's sidecar section ids are the ids in its sidecar `sections`, and in the sidecar of every split stem whose `base_stem` it is.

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
- Every other template type uses `BASE_STEMS` in the shared reader, the type-to-base-stem table for the local, national and e-commerce scopes (`SERVICE-AREA` is `service-area`, `SERVICE-AREA-COMBO` is `service-area-combo`).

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
    office: <office>          # local pages
    area: <area>              # optional
    evidence: <Evidence>      # kind read is {kind: read, read} here; the call comes from the card
```

On the local route `office` is the page's own office, else the first office of the `gbp_landing_page` entry holding `city/<city>` when the page carries a `city/<city>/<service>` key, else its own `offices[0]`, else its parent's office. A page none of these reach (home, service hubs) has no office. Route facts are `services`, `locks`, matching disclosures, an office or an area. A page with a read or route facts gets a page brief. A page with neither (about, contact, legal) reads only its stem brief.

## Unit Input

`E/units/<read>.yaml`, one per saved read used by a scope page, whatever its usable page-1 count:

```yaml
read: {id: <read id>, query: <query>, place: <place>}
routes: [<route>, ...]
services: [<service>, ...]
locks: [{key: <lock key>, offered: true|false}]
card: cards/<read>.yaml       # relative to E
usable_page1: <n>
digests: [<usable digests of the read's pages, sorted by id>]
```

Manifest row (`plan-units.ts`): `{unit_id: <read id>, unit_type: read-card, spec_path: E/units/<read>.yaml, path: E/cards/<read>.yaml, output_path: E/cards/<read>.yaml, status: pending}`.

## Card

`E/cards/<read>.yaml`:

```yaml
read: <read id>
call:
  use: sections | facts_only
  rationale: <text>
topics:
  - topic: <text>
    service: <service>            # optional
    heading_ids: [<heading id>, ...]
    heading_directive: <text>     # optional
    resolution_brief: <what to resolve>
    required_topics: [<text>, ...]
```

`call` is required. The unit model writes it after weighing the digests and `usable_page1`. With `use: sections`, the card holds one topic per distinct subject in the digest headings. With `use: facts_only`, it holds lock topics only. Either way it holds one topic per lock, whose text is the lock key exactly.

A subject that asserts a fact about the business is its own topic, and no card `resolution_brief` asserts what the business does or offers. Finalize hosts such a topic only when a business record states it (`finalize/pool-stems`). A card that holds a claim as another topic's sub-point loses that whole topic at finalize, so a project reruns that read's topic-card unit to regain the topic's neutral points.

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
borrowed_bans:                  # [] when none
  - route: <captcha_skipped or unread route of the stem>
    topic: <topic of a BORROW_CANDIDATE line for that route>
    rationale: <text>
punished_bans:                  # optional, own-read pages only
  - route: <own-read route of the stem>
    topic: <topic of an E/counts.yaml row of the page's read>
    rationale: <text>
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
| `default` | a pattern-library section id, or in a page brief the section's own id |
| `operator` | `overrides.yaml#<stem>.<field>[.<section_id>]`: an entry in `W/overrides.yaml` |

## Locks

A lock's topic text is its key exactly. A lock is offered when the key, with category suffixes stripped, holds an offering's record name or alias as a word (`lockOffered`, shared by prep, assembly and the gate). The punished drop is a finalize decision the sidecar records; `assemble-wireframes.ts` writes the other outcomes:

| Case | Page brief lock | Sidecar waiver |
|---|---|---|
| Not offered | `{key, dropped: {reason: not_offered}}`, log `LOCK_NOT_OFFERED <route> <key>` | `source_tier: client_fact`, `source_name: <key>`, `ref: <offerings folder>/` (`services/` on local) |
| Punished for the read | `{key, dropped: {reason: punished}}`, written when a `lock`-tier `omission_waivers` entry names the key, the page's read and the four counts | `source_tier: lock`, `source_name: <key>`, `read` = the page's read, the four counts from `E/counts.yaml`; this waiver IS the drop |
| Host section prohibited by overrides | `{key, dropped: {reason: operator, section_id}}` | none |
| Else | `{key, section_id}` | none |

A facts-only landing page keeps its locks.

## Hero

The hero section is any id matching `^hero(-|$)`.

## Word Ceiling

Per section, the median `words` of the digest headings mapped to its hosted card topics, rounded up to the next 10. `null` when no heading maps (facts-only, `default` and `operator` sections). No minimum.

## Local Area

Pattern `local-area` asks for nearby towns, neighbourhoods, landmarks and local market content. Every stem holding a `city_service` page or a page whose route facts hold `area` holds it, source `{kind: client_fact, ref: locations/<office>/geo-areas.md}`, else the gate fails `AREA_SECTION_MISSING`. The sidecar writes `locations/<office>/geo-areas.md` literally. The gate resolves the stem brief ref once per distinct office of the stem's pages, and a stem with no office page fails `SOURCE_UNRESOLVED`. Each page brief cites its own office's file.

On a page whose route facts hold `area`, assembly appends one topic, `Local facts about <area>, this page's own area`, at the end of that page brief's `local-area` `required_topics`. Its source is the section's own page source. Pages without `area` and the stem brief get no such topic.

## Services Grid

Every stem holding a `gbp_landing_page` or `home` page on the local route holds `services-grid`, else the gate fails `SERVICES_SECTION_MISSING`. National and e-commerce stems are unchanged.

## Geo Pages

A geo page (`SERVICE-AREA`) or geo service page (`SERVICE-AREA-COMBO`) resolves to its `BASE_STEMS` stem, `service-area` or `service-area-combo`. It is facts-only: its `evidence` is `{kind: facts_only, reason: no_read}`, it is never a unit, and its page brief carries no card `call`.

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
office: <office>          # local pages
page_role: <page_role>
services: [<service>, ...]
area: <area>          # pages whose route facts hold one
evidence: <Evidence>
required_sections: [<SectionEntry>, ...]
prohibited_topics: [<ProhibitedTopic>, ...]
prohibited_sections: [{section_id: <id>, reason: operator, source: <ref>}]
locks: [{key: <key>, section_id: <id>} | {key: <key>, dropped: {reason: punished | not_offered}} | {key: <key>, dropped: {reason: operator, section_id: <id>}}]
```

Assembly copies `office`, `page_role`, `services` and `area` from the page's route facts. A page brief `SectionEntry.source` comes from that page. `consensus`, `rare` and `lock` take the source of the section's first required topic on that page, else `{kind: default, ref: <section id>}`. `client_fact` takes the sidecar ref, with a leading `locations/<segment>/` replaced by the page's own office. `default` keeps the sidecar ref. The stem brief keeps the sidecar's tier and ref. A `locations/` client_fact ref on a page with no office stops assembly `EVIDENCE_STALE`, naming the page and `plan-units.ts`, and nothing is written.

`SectionEntry`:

```yaml
section_id: <id>
source: {kind: consensus | rare | lock | client_fact | default | operator, ref: <ref>}
required_topics: [{topic: <text>, source: {kind: <tier>, ref: <ref>}}]
heading_directive: <text>       # optional
resolution_brief: <text>
word_ceiling: <n> | null
```

`Evidence`: `{kind: read, read: {id, query, place}, call: {use, rationale}}` or `{kind: facts_only, reason: captcha_skipped | unread | no_read}`. A `kind: read` brief carries its read's card `call`.

`ProhibitedTopic`:

```yaml
topic: <text>
reason: punished | not_offered | operator
source: <ref>
counts: {usable_page1, usable_page2, winners_with, page2_with} | {banning_pages, read_pages}   # evidence reasons only
reads: [<read id>, ...]         # evidence reasons only
borrowed: true                  # borrowed bans only
rationale: <text>               # borrowed bans and punished_bans picks only
```

A section hosting several topics keeps their entries in sidecar order and takes `heading_directive` from the first. A page brief carries exactly the sections of its stem. Assembly prints `CHANGED <route>` for every existing brief whose content changed and `NEW <route>` for a new one.

## Facts-Only Briefs

A page with route facts but no own saved read gets a facts-only brief: `evidence: {kind: facts_only, reason}`, with reasons `captcha_skipped` (in the report's `skipped_pages`), `unread` (in the report's `unread_pages`) and `no_read`. Its sections carry route-fact topics (services, locks, disclosures) and no card topics.

A read page whose card `call.use` is `facts_only` keeps `evidence: {kind: read, read, call}` and gets facts-only sections: locks and client facts only, `word_ceiling: null`.

Borrowed bans come from sidecar `borrowed_bans`. `borrow-candidates.ts --evidence E` prints `BORROW_CANDIDATE <route> <topic> <banning_pages>/<read_pages> <reads>`, reads sorted and joined by `,`, for each `captcha_skipped` or `unread` page and each topic `E/counts.yaml` marks `punished` for at least one own-read page of the same stem. The finalize model picks the topics a page should not cover from its candidate lines and records a rationale for each. No share threshold applies. Assembly writes each pick into that page's `prohibited_topics` as `{topic, reason: punished, source: counts.yaml#<reads>, counts: {banning_pages, read_pages}, reads, borrowed: true, rationale}` and prints `BORROWED_BAN <route> <topic> <n>/<m>`. A pick that is not a candidate stops assembly, and the gate fails it as `SOURCE_UNRESOLVED` on `borrowed_bans[i]`.

Punished bans come from sidecar `punished_bans`, which lists the topics a stem's own-read pages should not cover as `{route, topic, rationale}`, picked from `E/counts.yaml` rows of the page's read, skipping lock keys and topics `W/overrides.yaml` bans or requires on the stem. Assembly writes each pick into that page's `prohibited_topics` as `{topic, reason: punished, source: counts.yaml#<read>, counts: {usable_page1, usable_page2, winners_with, page2_with}, reads: [<read>], rationale}` and prints `PUNISHED_BAN <route> <topic>`. A pick naming no counts row of the page's read, a lock key, an operator-banned or -required topic, a route the stem does not hold or a blank rationale stops assembly, and the gate fails it as `SOURCE_UNRESOLVED` on `punished_bans[i]`; a `prohibited_topics` punished entry naming no `<read>#<topic>` counts row or a blank `rationale` fails the same way.

## Omission Waivers

Waivers are omission only. They clear a card topic or lock that the stem does not host. They never back an emitted section.

- Card topic: `source_tier` `consensus` or `rare`, `source_name` = the topic text.
- Not-offered lock: `source_tier: client_fact`, `source_name` = the key, `ref`.
- Punished lock: `source_tier: lock`, `source_name` = the key, `read` = the page's read, the four counts, non-blank `reason`.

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

The prep gate (`check-prep.ts`), `assemble-wireframes.ts` and `verify-section-traceability.ts` make the same key check before any entry applies. Stem keys are checked against the route-facts stems plus the sidecar stems. `required_sections` ids must be library ids. `prohibited_sections` and `required_topics` keys may name a library id or any section id of the stem's sidecars. An unknown stem key is reported alone, without its section ids. A failed key halts `OVERRIDE_STALE: <file>: <key>`, exit 1, nothing written.

## Strict Keys

Briefs, cards, sidecars, overrides, route facts and unit inputs are read through the shared reader's strict shapes. An unknown key fails with `WIREFRAME_INVALID: <file>: <where>: unknown key; allowed ...; rerun wireframing`. No file carries a version field.
