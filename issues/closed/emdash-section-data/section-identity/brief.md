# Brief: section-identity

## What

The EmDash seed finds each section's data under the same id that extraction wrote it under, for the hero and for every block. A section whose data is missing stops conversion unless it is a block section that the composition marks conditional. A block's `_key` is that id, and the entry map that fill-local writes pairs each live block with it. A section fed by a canonical `dataSource` never reads the page's own sections and stops by name in this leaf.

## Why

Tamdoma/tamdoma-framework#1069, and the lookup half of #1068. Extraction writes a section under its consumer id, but the seed looks it up by its mapping and skips a miss in silence. Two sections that share one mapping therefore seed no blocks, or one block with another section's text. fill-local then pairs blocks with section ids by position, so a later edit can reach the wrong block.

## Done-criteria

1. A composition with two sections of the same role that share one mapping and have the ids `cta-top` and `cta-bottom` converts to two blocks, in composition order, each with its own heading. The order of keys in the page data does not change the result.
2. A section whose `content_mapping` is a list of several sources and whose binding names one id converts with the data stored under that id. A one-item list without a binding converts with that item's data.
3. A hero whose binding names an id other than `hero` gives the page its fields and title from that id, also when the page data holds another entry called `hero`.
4. A block section marked conditional with no data is left out. When the page data holds an entry whose key starts with the section's source plus `--`, and no other section of the page resolves to that entry, conversion stops instead.
5. A block section not marked conditional whose entry is missing, a hero section whose entry is missing (conditional or not), a section that names no id, consumer or source and is not conditional, and an entry that is present but is not an object each stop conversion. So does a block section whose id is `hero`. The error names the file, page, role and key.
6. Every block's `_key` equals its section's id. The entry-map records that fill-local writes for page entries and for offer entries pair each live block with that id, also when the live blocks come back in another order and two of them have the same type.
7. A section with a `dataSource` stops conversion and names the role and projection, also when the page data holds an entry under that role's name. The read-only fit check reports the same finding before any write.
8. The pages, template pages and offer in the committed conversion fixtures convert with the same blocks as before in the same order. Only the `_key` values differ.
