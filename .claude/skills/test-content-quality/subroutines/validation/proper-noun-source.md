# Subroutine: validation/proper-noun-source

## Purpose

Validate in-scope writer markdown so person names, credentials, and affiliations resolve to the supplied proper-noun evidence.

## Inputs

| Field | Required | Description |
|---|---|---|
| `deliverable_dir` | Yes | Directory containing writer markdown page deliverables. |
| `proper_noun_evidence_path` | Conditional | Directory or markdown file containing approved person, credential, alias, and affiliation records. Required when `deliverable_dir` contains in-scope writer page types. |
| `log_path` | Yes | Execution log path from handoff outputs. |

## Procedure

1. Load and validate the handoff.
2. Discover `*.md` files recursively under the resolved content root.
3. Load evidence records from `proper_noun_evidence_path`.
4. Derive each source-record key and generated allowed surface forms.
5. Extract person, credential, and affiliation candidates from each paragraph.
6. Merge `proper-noun-source` findings into the normal per-file `violations[]` array.

## Halt And Fail Behavior

- No proper-noun violations: PASS, exit 0.
- Candidate not found in the evidence-derived surface forms: FAIL, exit 1.
- Missing `proper_noun_evidence_path` for in-scope content, unreadable evidence, unreadable content root, or invalid handoff: HALT, exit 2.

## Fixtures

Fixture coverage lives under `.claude/skills/test-content-quality/test/fixtures/proper-noun-*`.

## Non-Goals

This subroutine does not rewrite content, infer missing identities, or fuzzy-match unsupported names.
