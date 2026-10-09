---
version: "0.1.0"
skill: write-research-voc
---

# Research Customer Words Quick Reference

## Invocation

One handoff JSON path as `$ARGUMENTS`. Required input: `business_data_path`. Optional: `refresh` (boolean, default false, true only when the operator asked). The handoff declares `outputs.log_path`, `outputs.deliverable_dir` (the workspace folder that holds the drafts) and the route's `outputs.business_paths`:

| Route | `outputs.business_paths` |
|---|---|
| `default` | `["/.spec/shared/business/voc/research.md"]` |
| `local` | `["/.spec/shared/business/voc/research.md", "/.spec/shared/business/facts/local.md"]` |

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

## Local route

Route `local` runs the VOC flow above, then a separate facts pass: `discovery/gather-local-facts` builds the current places (SAB `service_areas`, PLB `locations/<city>/geo-areas.md` rows), decides, and writes the draft; `finalize/save-local-facts` checks it and copies it to `<business_data_path>/facts/local.md` with one Write. A VOC `reuse` skips only the VOC pass. Method and format: `libraries/local-facts.md`.

| Facts decision | When | Writes `facts/local.md` |
|---|---|---|
| `build` | no `facts/local.md` | yes, every place researched |
| `reuse` | same places (place and location), `refresh` not true | nothing |
| `gap` | places added or removed | yes, added places researched, unchanged places kept byte-for-byte, removed places dropped |
| `refresh` | `refresh: true` | yes, every place rebuilt |

```bash
bun "$(git rev-parse --show-toplevel)/.claude/skills/write-research-voc/scripts/check-local-facts.ts" <path>
```

| Exit | stdout / stderr | Meaning |
|---|---|---|
| 0 | `usable`, then `NO_AREA_FACTS <place>` lines | valid file; one line per scope place with no entry |
| 1 | `check-local-facts: <CODE>: <detail>` | invalid file; fix the draft and rerun |

Codes: `FILE_MISSING`, `NO_FRONTMATTER`, `FRONTMATTER_INVALID`, `FIELD_MISSING`, `PLACE_UNKNOWN`, `UNKNOWN_TYPE`, `DUPLICATE_ID`, `URL_NOT_HTTPS`, `ENTRY_FIELD_MISSING`, `CONFLICT_FIELD_MISSING`, `NO_PLACES`, `INVISIBLE_CHARACTER` (a no-break, thin or zero-width space: write a plain space).

Reply lines: `NO_AREA_FACTS <place>`, `OWNER_CONFLICT <place> <subject>`, or `AREA_FACTS_FAILED <reason>` when the facts pass fails (both saved files stay untouched).

## Quick checks

| Check | Pass condition |
|---|---|
| Verbatim | every `quote` is copied word for word from its `source_url` |
| Tags | `source_tag` is `client`, `competitor` or `market`; competitor and market quotes never describe the client's outcomes |
| Buckets | `pains`, `desired_outcomes`, `tried_before`, `triggers` or `objections` |
| Local | local-only sources searched only when the market is a place |
| Log | `research_decision`, `reason`, sources tried and check result recorded; route `local` adds `facts_decision`, `facts_reason`, `facts_calls`, `facts_started`, `facts_finished` |
| Owner claims | an outside source that disagrees with the folder is a `conflicts` row, never an entry; the folder is never edited |
