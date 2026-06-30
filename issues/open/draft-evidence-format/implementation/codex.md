# Position

Codex recommends a narrow implementation that edits the existing deterministic parser and fixture harness only. The root cause is already isolated in the synthesized planning brief: `markdownField` rejects cosmetic markdown wrappers around bullet-field keys, and `recordsFromMarkdown` fabricates a heading-only record when every real extraction path produced zero records. Both problems live in `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; no preflight change, consumer evidence rewrite, docs rewrite, or new module is needed. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

The implementation should preserve the existing evidence grammar and make only two behavior changes. First, allow a complete balanced cosmetic wrapper around the bullet-field key before normalizing it. Second, remove the final fabricated-record fallback so the existing `loadEvidenceRecords` zero-record halt can do its job, with a clearer message. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

This is a parser-contract repair, not a content-quality policy change. Candidate extraction, allowed surface generation, table evidence, frontmatter evidence, provenance scope, report grouping, and proper-noun violation semantics should remain untouched. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

# Recommended Direction

Implement the field-label tolerance inside `markdownField`, not inside `normalizeFieldKey`. `markdownField` is used by `fieldMap` and `fieldBlocks`, which are the bullet-field readers; `normalizeFieldKey` is also used by `tableFieldBlocks` for roster-table headers, so moving wrapper stripping into the shared normalizer would expand table-header behavior outside this issue's scope. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

Use one small private parser helper or a single clear regex in `markdownField` to accept these key forms: `Name`, `**Name**`, `*Name*`, `__Name__`, and `_Name_`, including harmless whitespace inside the wrapper. The inner key should stay strict at the current alphabetic/underscore/space/hyphen class, and the separator should stay exactly `:`. Asymmetric wrappers such as `**Name*` should remain non-fields instead of being repaired. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

The lowest-risk shape is:

```ts
const match = /^[-*]\s+(?:(\*\*|\*|__|_)\s*([A-Za-z_ -]+?)\s*\1|([A-Za-z_ -]+)):\s*(.+)$/.exec(line.trim());
```

Then normalize `match[2] ?? match[3]` and pass the value from `match[4]` into `fieldValues`. This keeps the existing value-side behavior, including list splitting for aliases, credentials, and affiliations. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

For the loud halt, replace only the final fallback branch in `recordsFromMarkdown` with `return []`. Leave the section-level `isEvidenceHeading(section.heading)` branch intact, because it is an existing supported way to build a record from evidence-like headings. The fallback branch runs only after frontmatter, field blocks, table blocks, and evidence-heading sections all failed to produce records, so retaining any `fieldMap(body)` salvage would keep the junk allowlist path alive. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

Enrich the existing `MISSING_INPUT` message in `loadEvidenceRecords` rather than adding a second halt site. The message should still name `evidencePath`, keep code `MISSING_INPUT`, and mention the accepted shapes at a substring level: heading plus bullet fields, frontmatter `inputs.business.name` / `inputs.brand.name`, and roster tables with name columns. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/test-content-quality/subroutines/validation/proper-noun-source.md`

Add fixtures through the current content-quality fixture harness. A PASS fixture should live under `.claude/skills/test-content-quality/test/fixtures/proper-noun-*`, use the standard `content/` plus `business-data/` layout, and be registered with `expectRun(..., 'pass', [])`. A HALT fixture can be a named helper in `run-fixtures.ts` so it can assert more than the existing generic `expectHalt` helper exposes. `.claude/skills/test-content-quality/test/run-fixtures.ts`

For the PASS fixture, use a non-evidence heading such as `# Team` and bullet fields that cover the supported balanced wrappers, for example `- **Name**: Dr. Jane Smith`, `- *Aliases*: Dr. Smith; Jane Smith`, `- __Credentials__: MD`, and `- _Affiliations_: Northstar Clinic`. The content page should mention the corresponding approved surface forms. This proves wrapper stripping and list-field splitting together without touching table or frontmatter parsing. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/test-content-quality/test/run-fixtures.ts`

For the HALT fixture, use a non-empty evidence file whose heading fails `isEvidenceHeading`, such as `# Team`, and whose body has no parseable records. Invoke `runContentQuality` with that fixture's evidence path and assert a `ValidatorHalt` with code `MISSING_INPUT`; also assert the message contains the fixture evidence path and expected-format substrings. Do not assert exact full prose, because the implementation contract is the code, path, and operator-helpful format hints. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/test-content-quality/test/run-fixtures.ts`

# Risks

The main regression risk is accidentally broadening table-header parsing by changing `normalizeFieldKey`. That would let this issue leak into roster-table behavior even though roster tables already have their own supported path. Keeping wrapper stripping local to `markdownField` avoids that. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

The second risk is writing the HALT fixture with an evidence-like heading, for example `# Dr. Jane Smith` or a heading with `, MD`. That would exercise the existing `isEvidenceHeading` branch and produce a record, so the test would fail for the wrong reason or drift into a different contract. The fixture heading must be plain. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

The third risk is overfitting the diagnostic test to exact prose. The useful contract is exit 2 through `MISSING_INPUT`, the path, and expected-format hints. Exact punctuation and sentence wording should remain implementation detail so future copy edits do not break the fixture suite. `.claude/skills/test-content-quality/test/run-fixtures.ts`

The fourth risk is preserving a "helpful" salvage path after deleting the final fallback. Any salvage that builds a record when all real extraction paths found no records would recreate the incident's false allowlist. The fallback should return exactly `[]`. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

# Simpler Alternative

The simplest acceptable implementation is a direct `markdownField` regex replacement, a direct `return []` replacement in `recordsFromMarkdown`, and a direct string expansion in the existing `loadEvidenceRecords` halt. That is likely enough; introduce a helper only if the regex becomes less readable than the helper. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

Do not add a new evidence parser abstraction, do not move evidence validation into `preflight.ts`, and do not add a separate zero-record scanner. `preflight.ts` only resolves handoff/content-root inputs; the record-count halt already exists where evidence is loaded. `.claude/skills/test-content-quality/scripts/preflight.ts`; `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

# Checklist

- [ ] In `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`, update `markdownField` so plain keys and balanced wrapper keys parse through the same return shape.
- [ ] Keep the inner key class strict and keep `:` as the only separator.
- [ ] Normalize only the stripped bullet-field key; do not change `normalizeFieldKey`.
- [ ] Confirm `fieldMap` and `fieldBlocks` inherit the new bullet-field behavior because both call `markdownField`.
- [ ] Confirm `tableFieldBlocks`, frontmatter parsing, candidate extraction, source-record-key derivation, and allowed surface generation remain untouched.
- [ ] Replace the final no-record fallback in `recordsFromMarkdown` with exactly `return []`.
- [ ] Leave the section-level `isEvidenceHeading` branch unchanged.
- [ ] Update the existing `loadEvidenceRecords` `MISSING_INPUT` message to include `evidencePath` and expected evidence shapes.
- [ ] Add a PASS fixture covering `**`, `*`, `__`, `_`, surrounding whitespace, and at least one list-like field.
- [ ] Add a HALT fixture with a non-evidence heading and no usable records; assert `MISSING_INPUT`, evidence path, and expected-format substrings.
- [ ] Register both fixture cases in `.claude/skills/test-content-quality/test/run-fixtures.ts`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run test:content-quality`.
- [ ] Inspect `git --no-pager diff` to confirm only the parser, fixture files, and fixture registration changed.

## Rebuttal Addendum

Claude's independent implementation position is mostly right, and it sharpens three execution details that should be carried into synthesis. First, a backreference regex is the cleanest primary implementation as long as the double-token alternatives are listed before single-token alternatives, because that makes `**Name**` and `__Name__` close against the same wrapper they opened with while asymmetric wrappers remain non-fields. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

Second, Claude is correct that replacing the final fallback with `return []` makes `fieldMap` dead code. `fieldMap` is only used by the fallback path, while `fieldBlocks` remains the section bullet-field reader and `firstHeading` remains needed by frontmatter record labeling, so deleting `fieldMap` in the same patch is not extra refactor; it is the smallest non-redundant implementation after the fallback removal. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

Third, Claude is correct that the HALT fixture should use the CLI-spawn pattern rather than the generic in-process `expectHalt` helper. The existing helper only proves `ValidatorHalt.code`; the implementation plan requires exit 2 plus message substrings for `MISSING_INPUT`, the evidence path, and expected-format guidance, which needs the same stderr-aware pattern already present in the fixture harness. `.claude/skills/test-content-quality/test/run-fixtures.ts`

The one correction I would make to Claude's fixture sketch is the PASS evidence block. Putting `- **Name**: ...` followed by `- *Display Name*: ...` in one continuous field block can trigger the existing `startsRecord` plus `hasRecordStart` split, because both `name` and `display_name` are record-start keys. That would still be valid parser behavior, but it would make a cosmetic-wrapper PASS fixture accidentally exercise a multi-record boundary. Keep the focused fixture to one record-start key, for example wrapped `Name`, then use wrapped `Aliases`, `Credentials`, and `Affiliations` to cover the remaining wrapper forms and list splitting. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`

So my rebuttal position is convergence with that fixture adjustment: adopt Claude's backreference-regex detail, delete orphaned `fieldMap`, use CLI stderr assertions for the HALT case, and keep the PASS fixture single-record unless the synthesis explicitly adds a separate multi-record regression. This stays within the planning decision and the existing fixture harness without widening table parsing, frontmatter parsing, candidate extraction, or evidence-heading behavior. `.claude/skills/test-content-quality/scripts/proper-noun-core.ts`; `.claude/skills/test-content-quality/test/run-fixtures.ts`

## Addendum Log

- 2026-06-30 - Placeholder scaffold created during seed import.
- 2026-06-30 - Codex wrote the independent implementation position from `implementation/plan.md`, inherited `planning/plan.md`, configured grounding, and live parser/fixture surfaces without reading `implementation/claude.md`.
- 2026-06-30 - Codex wrote the implementation rebuttal against Claude's independent implementation position, preserving the no-rebuttal-of-rebuttal boundary.
