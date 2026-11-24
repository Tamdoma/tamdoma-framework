---
name: patterns/topic-card
parent_skill: arch-create-wireframe
version: "1.0.0"
description: |
  Batch unit: reads one unit input and writes one topic card for its read.
inputs:
  required:
    - key: spec_path
      type: path
      description: "Unit input E/units/<read>.yaml"
    - key: output_path
      type: path
      description: "Card E/cards/<read>.yaml"
outputs:
  - key: card
    type: path
    description: "Topic card at output_path"
---

# Unit: topic-card

A `read-card` unit covers one competition read. The unit input at `spec_path` holds `read` (`{id, query, place}`), `routes` (the pages sharing the read), `services`, `locks` (`[{key, offered}]`), `card` (the card path), `usable_page1` (the read's usable page-1 count) and `digests` (the usable page digests of the read, sorted by id). Each digest holds an opaque page id, ordered headings `{id, text, level, words}`, a capped excerpt and the flags `question`, `steps`, `table`, `price`. Read nothing else.

## Process

1. Read every digest heading. Group headings by the subject a searcher wants answered, across pages.
2. Make the evidence call. Weigh the digests and `usable_page1`, set `call.use` and write `call.rationale`, why in your own words:
   - `sections`: the digests show what the read's pages should hold.
   - `facts_only`: they do not, so the read's pages get facts-only briefs.
3. With `call.use: facts_only`, skip to step 4 and write lock topics only. Otherwise write one topic per distinct subject. Cite its headings by their ids in `heading_ids`. Name the topic in a short plain phrase of your own. When the subject belongs to one of the unit's `services`, set `service` to that service. A subject that asserts a fact about this business (ownership, years, staff, pricing policy, discounts, guarantee terms, follow-up or repeat visits, response times or hours, the property types it serves, a treatment or service it does) is its own topic, never a sub-point or brief sentence of another topic. A process, FAQ or property topic keeps its sub-points general, never this business's own practice.
4. Write one topic per lock in `locks`, offered or not. The topic text is the lock key exactly. Set `service` when the lock key names one of the unit's `services`. `heading_ids` lists the headings that cover it, or `[]`.
5. For each topic write:
   - `resolution_brief`: what the searcher needs resolved. It never asserts what this business does or offers.
   - `required_topics`: the sub-points the section must cover, as short text items.
   - `heading_directive` (optional): how the section heading should read. Omit it when the headings give no clear direction.
6. Write the card to `output_path` and nothing else.

## Card Shape

```yaml
read: <read id>
call:
  use: sections | facts_only
  rationale: <why, in your own words>
topics:
  - topic: <topic text>
    service: <service>            # optional
    heading_ids: [<heading id>, ...]
    heading_directive: <text>     # optional
    resolution_brief: <what to resolve>
    required_topics: [<text>, ...]
```

Keys are strict. An unknown key fails assembly with `WIREFRAME_INVALID: <file>: <where>: unknown key; allowed ...; rerun wireframing`.

## Rules

- One topic per subject. A read never names the same topic twice, because `count-topics.ts` refuses it.
- No position, rank or competitor name anywhere in the card.
- SEO planning owns the page H1.
- Competitor text is evidence, not copy.
- No section ids. Finalize places topics in sections.

## Validation

- [ ] `call` has a `use` of `sections` or `facts_only` and a rationale
- [ ] With `sections`, every distinct heading subject has one topic citing its heading ids. With `facts_only`, only lock topics
- [ ] Every lock has one topic whose text is the lock key exactly
- [ ] Every subject that asserts a fact about this business is its own topic, and no `resolution_brief` asserts what this business does or offers
- [ ] No rank, competitor name or unknown key
