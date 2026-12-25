# Render Paragraph Coverage

This shared verifier censuses every paragraph extracted from the data files `.page-map.json` `data_file` claims name, against each claim's route's built HTML under `dist/`.

## Contract

The executable entrypoint is:

```bash
bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff-path>
```

The handoff path is the `test-verify` handoff, not the producer handoff. The runner reads `inputs.phase_handoff_path` to locate the producer handoff, resolves `project_path` from verifier-then-producer handoff fields, and requires the verifier's `inputs.dist_root` to identify the published build. It resolves `composition_maps_path` from the verifier's inputs, then the producer's inputs or outputs, taking the first existing path. Missing composition input halts `MISSING_INPUT`; the runner never searches for composition maps. It writes the JSON coverage report to `<log_path>.render-coverage.json` next to the verifier handoff's `outputs.log_path`. The runner never writes `outputs.log_path` itself; the skill run owns the log.

## Algorithm

1. Resolve `project_path`, `dist_path` and `composition_maps_path`. Missing dist is a halt, not a rebuild; there is no build fallback.
2. Enumerate every `.html` file under `dist_path` and derive its route.
3. Read `.page-map.json` and resolve each non-null `data_file` claim verbatim: the map records the file each page imports. Claims spelled `.ts`, `_*`, or `shared/` go to `skipped_files` without an existence check; `data_file: null` claims contribute nothing. Each remaining claim's resolved file is extracted; a resolved file that does not exist halts `PAIRING_UNMATCHED_FILE`. Files no claim names are never read.
4. Classify data leaves using the section vocabulary's `field_roles`, composition bindings and secondary-page prose keys (see Copy Projection). Collect copy-role `content` as prose and other copy leaves as typed payloads. Keep unclassified paths as findings.
5. Strip HTML comments. For prose, strip inline markdown (`[t](u)` to `t`, `![alt](u)` to `alt`, `**`/`__`/`~~`, paired `*`/`_` emphasis, backticks), split into paragraphs, then run each paragraph through `extractHtmlText` (the rendered side's parse/text/decode path exported from the mockup extractor) and normalize; paragraphs empty after conversion drop. For typed values, split at blank lines, then strip markdown, run each part through `extractHtmlText` and normalize. Match each typed part atomically, except table rows, which follow the row rule in step 8 (see Table Rows).
6. Pair each data file to one built route (see Pairing).
7. PASS only when every paragraph left after the prose floor applies matches its paired route and no field is unclassified. Typed payloads and table rows containing a letter or digit have no minimum length.
8. Table rows never take the fallback below: see Table Rows. After a miss on any other paragraph, compare word streams for values with at least two whitespace-separated tokens containing a letter or digit and at least 12 letters and digits (`MIN_PROSE_CHARS`). In both normalized texts, keep letters, digits, and any `.` or `,` flanked by digits. The value's stream must appear contiguously in its paired route's stream. This handles punctuation redrawn as markup and text split across elements, while keeping `25,5` distinct from `255`. The mockup gate does not take this fallback.

## Copy Projection

`_shared/schemas/section-shape-contract.ts` is the field-role authority: `copy`, `link`, `asset` or `structure`. For each data-file stem, read `custom/<stem>.json` first, otherwise a `templates/*.json` map listing the stem in `pages`. Section entries bind by `binding.consumer_id` or `consumer`. Vocabulary lookup checks the declared section roles before the remaining vocabulary roles. Bound entry leaves not otherwise classified are copy. Shown `binding.props` literals use the same classification walk, preserving their field paths. `binding.settings` lists field paths in vocabulary form whose composed values are not visitor text: a bound leaf is structure only when its path is listed and its value equals a composed value at that path, collected from `binding.props` literals and `section.props`. A different value at a listed path keeps the class it has today, and a path the vocabulary classes as copy stays copy because the vocabulary lookup runs first.

Page and section envelopes, block shape markers and a typed table's `blocks[].headers[]` / `blocks[].columns[]` header row are structure (a renderer may draw the rows without a header; in markdown text the header row is skipped only when a separator sits directly under it — see Table Rows). Canonical SectionImage `slot`, `src`, `alt`, `source`, `width`, `height`, `candidates[].*` and `treatment.*` are assets. A string the vocabulary does not classify whose whole value is one link target (`#`, `/`, `tel:`, `mailto:`, `http(s):` with no whitespace) is a link: it renders as an href, not text. A bound entry's `action` or `…Action` field whose value is a lowercase separator id is structure: it identifies the control, it does not render as copy. A root `content` string is copy (the secondary `{meta, content}` body). Link, asset and structure leaves are not visible copy. Archetype files also collect `eyebrow`, `title`, `lead`, `heading`, `body` and `home` as secondary prose. A `content` value naming a sibling object is a reference, so its target subtree is walked instead of matching the reference name. Remaining leaves are reported by path in `unclassified` and fail the route.

## Typed Payloads

Copy strings and finite numbers outside the `content` prose path become typed paragraphs: item, row, cell, caption, heading and shown scalar-prop values. Typed values split at blank lines after comment stripping, and each part is matched atomically by substring against the route corpus with no prose-floor skip, so short values such as `$50` still verify. Table rows inside a part are matched by the Table Rows rule instead of atomically. A kept markdown heading or ordered-list marker (`1.`, `1)`) at a value's line head is stripped. Empty-after-normalization values are dropped. A typed value or prose paragraph that is not a table row, with one `Label: body` separator can match split elements when both normalized parts appear; deleting either part still fails.

## Table Rows

In prose and typed values, the first row of a table block is a header only when the row directly under it contains only pipes, dashes, colons and blanks, with at least one dash. The check omits that header and separator. Every other pipe row is a separate data row. Text before and after the table forms separate blocks.

A row containing a letter or digit is checked at any length. Its `wordStream` must occur in order without intervening words or digits, even when elements split the row or redraw its punctuation. Neither end may fall inside a number. Whitespace separates numbers, including the line breaks between block elements. Punctuation alone leaves digits joined, so `$5` cannot match inside `$50`, `5.50` or `5:30`. A row with no letters or digits follows the ordinary sentence rules for its field.

## Pairing

Pairing is map-only. `pairDataFilesToRoutes` reads `.page-map.json` at the project root through the shared `page-map` library and pairs each claim's resolved file with the route of its claiming entry. Each paired data file verifies against the built HTML page at that `route`.

- Absent or unreadable `.page-map.json` halts `MISSING_PAGE_MAP`; a malformed map halts `MANIFEST_SHAPE_MISMATCH`.
- A resolved claim file that does not exist halts `PAIRING_UNMATCHED_FILE` (the missing-file halt of step 3); a claim whose route has no built HTML page also halts `PAIRING_UNMATCHED_FILE`.
- Two claims resolving to the same file halt `PAIRING_AMBIGUOUS_ROUTE`.

## Exit Codes

- `0`: PASS
- `1`: FAIL (at least one route misses paragraphs or has unclassified fields)
- `2`: HALT

HALT codes are `MISSING_INPUT`, `MISSING_DIST`, `MISSING_PAGE_MAP`, `PAIRING_UNMATCHED_FILE`, `PAIRING_AMBIGUOUS_ROUTE`, and `MANIFEST_SHAPE_MISMATCH`.

## Report Shape

`{status, checked_routes, failed_routes, skipped_files, skipped, unclassified, reports: [{route, data_file, status, missing_count, paragraphs, unclassified}]}`

Each route's `unclassified` array names its data field paths. The report-level array aggregates those paths. `missing_count` counts missing paragraphs only, so an unclassified-only route fails with `missing_count: 0`.

## Prose Floor

The mockup and render checks share `MIN_PROSE_CHARS = 12`. The render check reports shorter normalized prose as `SKIPPED:BELOW_MIN_PROSE_CHARS` unless it is a table row containing a letter or digit. Typed values never use this floor.
