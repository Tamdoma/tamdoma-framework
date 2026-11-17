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

A `read-card` unit covers one competition read. The unit input at `spec_path` holds `read` (`{id, query, place}`), `routes` (the pages sharing the read), `services`, `locks` (`[{key, offered}]`), `card` (the card path) and `digests` (the usable page digests of the read, sorted by id). Each digest holds an opaque page id, ordered headings `{id, text, level, words}`, a capped excerpt and the flags `question`, `steps`, `table`, `price`. Read nothing else.

## Process

1. Read every digest heading. Group headings by the subject a searcher wants answered, across pages.
2. Write one topic per distinct subject. Cite its headings by their ids in `heading_ids`. Name the topic in a short plain phrase of your own. When the subject belongs to one of the unit's `services`, set `service` to that service.
3. Write one topic per lock in `locks`, offered or not. The topic text is the lock key exactly. Set `service` when the lock key names one of the unit's `services`. `heading_ids` lists the headings that cover it, or `[]`.
4. For each topic write:
   - `resolution_brief`: what the section must resolve for the searcher. It opens with the first-sentence answer the page should give.
   - `required_topics`: the sub-points the section must cover, as short text items.
   - `heading_directive` (optional): how the section heading should read. Omit it when the headings give no clear direction.
5. Write the card to `output_path` and nothing else.

## Card Shape

```yaml
read: <read id>
topics:
  - topic: <topic text>
    service: <service>            # optional
    heading_ids: [<heading id>, ...]
    heading_directive: <text>     # optional
    resolution_brief: <first-sentence answer, then what to resolve>
    required_topics: [<text>, ...]
```

Keys are strict. An unknown key fails assembly with `WIREFRAME_INVALID: <file>: <where>: unknown key; allowed ...; rerun wireframing`.

## Rules

- One topic per subject. A read never names the same topic twice, because `count-topics.ts` refuses it.
- No position, rank or competitor name anywhere in the card.
- No copied competitor text. Write every field in your own words. The finalize gate refuses any brief field sharing a run of `excerpt_match_chars` characters (50) with a digest excerpt or heading (`EXCERPT_COPIED`).
- No section ids. Finalize places topics in sections.

## Validation

- [ ] Every distinct heading subject has one topic citing its heading ids
- [ ] Every lock has one topic whose text is the lock key exactly
- [ ] Every `resolution_brief` opens with the first-sentence answer
- [ ] No rank, competitor name, copied text or unknown key
