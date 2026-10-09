---
version: "0.1.0"
skill: write-research-voc
---

# Research Customer Words Quick Reference

## Invocation

One handoff JSON path as `$ARGUMENTS`. Required input: `business_data_path`. Optional: `refresh` (boolean, default false, true only when the operator asked). The handoff declares `outputs.business_paths: ["/.spec/shared/business/voc/research.md"]` plus `outputs.log_path` and `outputs.deliverable_dir` (the workspace folder that holds the draft).

## Decision

| Decision | When | Writes under the business folder |
|---|---|---|
| `build` | `voc/research.md` does not exist | one Write of `voc/research.md` |
| `reuse` | same offer, audience and market, `refresh` not true | nothing |
| `refresh` | offer, audience or market changed, or `refresh: true` | one Write of `voc/research.md` |

## Flow

Build or refresh: `discovery/gather-quotes` writes the draft under `outputs.deliverable_dir`, then `finalize/save-research` checks it, fixes it until the check passes, and copies it to `<business_data_path>/voc/research.md` with one Write.

## Check

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-voc-research.ts" <path>
```

| Exit | stdout / stderr | Meaning |
|---|---|---|
| 0 | `usable` | at least one valid entry |
| 0 | `empty` | no entries, every source tried has a reason; writing stops for the operator |
| 1 | `check-voc-research: <CODE>: <detail>` | invalid file; fix the draft and rerun |

Codes: `FILE_MISSING`, `NO_FRONTMATTER`, `FRONTMATTER_INVALID`, `FIELD_MISSING`, `SCOPE_FIELD_MISSING`, `SOURCE_ROW_INVALID`, `SOURCE_REASON_MISSING`, `ENTRY_FIELD_MISSING`, `UNKNOWN_SOURCE_TAG`, `UNKNOWN_BUCKET`, `SOURCE_URL_NOT_HTTPS`, `NO_SOURCES_TRIED`.

## Quick checks

| Check | Pass condition |
|---|---|
| Verbatim | every `quote` is copied word for word from its `source_url` |
| Tags | `source_tag` is `client`, `competitor` or `market`; competitor and market quotes never describe the client's outcomes |
| Buckets | `pains`, `desired_outcomes`, `tried_before`, `triggers` or `objections` |
| Local | local-only sources searched only when the market is a place |
| Log | `research_decision`, `reason`, sources tried and check result recorded |
