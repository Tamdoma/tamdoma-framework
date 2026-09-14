---
name: proper-noun-source
parent_skill: test-content-quality
inputs:
  required:
  - key: unit_specs_path
    type: path
    description: Path to unit specs directory.
  - key: proper_noun_evidence_path
    type: path
    description: Active workspace evidence path carrying proper-noun source records.
  optional: []
  variants: []
---

# Subroutine: validation/proper-noun-source

## Purpose

Validate authored writer markdown so qualifying person names, credentials, and affiliations resolve to the supplied proper-noun evidence.

## Inputs

| Field | Required | Description |
|---|---|---|
| `deliverable_dir` | Yes | Directory containing writer markdown page deliverables. |
| `proper_noun_evidence_path` | Conditional | Directory or markdown file containing approved person, credential, alias, and affiliation records. Required only when authored content contains a qualifying proper-noun candidate. |
| `unit_specs_path` | Yes | Directory containing writer unit specs. Top-level `content_origin: authored` includes a matched file in scope and `content_origin: preserved` skips it. Absent legacy `content_origin` is treated as `unknown` and uses directory fallback. |
| `log_path` | Yes | Execution log path from handoff outputs. |

## Procedure

1. Load and validate the handoff.
2. Discover `*.md` files recursively under the resolved content root.
3. Build the required unit-spec index before resolving proper-noun evidence.
4. Determine authored scope from `content_origin`: `authored` checks, `preserved` skips, and `unknown` uses the existing directory fallback.
5. Extract qualifying candidates from authored-scope paragraphs. Honorific candidates require either an honorific plus at least two capitalized name tokens or an honorific plus one capitalized token with a credential suffix; bare `Dr. <Word>` product or brand names are not candidates.
6. Load evidence records from `proper_noun_evidence_path` only when an authored qualifying candidate exists.
7. Derive each source-record key and generated allowed surface forms.
8. Merge `proper-noun-source` findings into the normal per-file `violations[]` array.

## Evidence Formats

Evidence markdown supports the existing heading plus bullet-field record format and these framework-authored containers:

- YAML frontmatter `inputs.business.name` or `inputs.brand.name` for business or brand identity records.
- Markdown team roster tables with `Display Name`, `Name`, `Aliases`, `Credentials`, and `Affiliations` columns.

`Aliases`, `Credentials`, and `Affiliations` values may contain semicolon- or comma-separated lists.

## Halt And Fail Behavior

- No proper-noun violations: PASS, exit 0.
- Candidate not found in the evidence-derived surface forms: FAIL, exit 1.
- Missing `proper_noun_evidence_path` when authored qualifying candidates exist, unreadable evidence, unreadable content root, missing matched unit spec coverage, malformed present `content_origin`, unreadable unit specs, or invalid handoff: HALT, exit 2.

## Fixtures

Fixture coverage lives under `.claude/skills/test-content-quality/test/fixtures/proper-noun-*`.

## Non-Goals

This subroutine does not rewrite content, infer missing identities, or fuzzy-match unsupported names.
