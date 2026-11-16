---
name: arch-research-keywords
description: Researches the search phrases a website should target before information architecture. Reads offerings and places from business records, pulls Google Ads keyword ideas and search volumes from DataForSEO per office area, groups the candidate terms by the offering a searcher wants, and on the local route marks the terms a searcher types to hire a provider. Picks a provider-seeking head term per offering and place, and orders services and offices by grouped volume. Writes phrases.yaml with the homepage term, office home, city and service pages or national offering pages, and geo areas listed per office from the geo-area records with no volume, and logs unfit terms and refused regions.
version: "1.0.0"
_schema_version: "3.0.2"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: architecture
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  optional:
    - key: business_data_path
      type: path
      default: "/.spec/shared/business/"
      description: "Client business folder with offerings, offices, market and geo-area records"
    - key: serp_list
      type: path
      default: "/.spec/shared/dataforseo/locations-us.json"
      description: "DataForSEO SERP location list, used for place names and uule values"
    - key: ads_list
      type: path
      default: "/.spec/shared/dataforseo/locations-ads-us.json"
      description: "DataForSEO Google Ads location list, used for location codes"
    - key: office
      type: string
      description: "Office to re-research (route targeted only)"
    - key: head_terms
      type: object
      description: "Service to accepted head term, pinned for that office in overrides.yaml (route targeted only, valid only with office)"
outputs:
  - key: deliverable_dir
    type: path
    description: "Run folder holding plan.yaml, answers/, candidates.yaml, groups.yaml and phrases.yaml"
  - key: log_path
    type: path
    description: "Execution log"
produces:
  - key: phrases_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml"
    format: yaml
    description: "Head terms per offering and place, grouped volume order, the homepage term, office home read pages, geo areas per office and page queries"
routes:
  default:
    - prep/local-offerings
    - discovery/keyword-volume
    - mapping/group-terms
    - output/write-phrases
  national-brand:
    - prep/national-offerings
    - discovery/keyword-volume
    - mapping/group-terms
    - output/write-phrases
  ecommerce:
    - prep/ecommerce-offerings
    - discovery/keyword-volume
    - mapping/group-terms
    - output/write-phrases
  targeted:
    - targeted/select-office
    - discovery/keyword-volume
    - mapping/group-terms
    - output/write-phrases
    - targeted/apply-change
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-research-keywords "$ARGUMENTS" --page 10`


# Research Keywords

## Purpose

Find the search phrases each page of the site should target, from real search data, and save them as `phrases.yaml` for information architecture. Scripts plan the run, call DataForSEO, check the grouping and build the file. This session does one judgment step itself: it groups candidate terms by the offering a searcher wants. It finds search terms. It does not design site structure.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `discovery/keyword-volume` | Pull keyword ideas, cut them to candidates, and read missing volumes. | Every route; runs after the plan step. | ordered-only | `<run>/ideas-tasks.json` | `<run>/answers/`, `<run>/candidates.yaml` |
| `mapping/group-terms` | Assign every candidate term to one offering or to unfit, and check the grouping. | Every route; runs after discovery. | ordered-only | `<run>/plan.yaml`, `<run>/candidates.yaml` | `<run>/groups.yaml` |
| `output/write-phrases` | Build `phrases.yaml` and write the execution log. | Every route; runs after grouping. | ordered-only | plan, candidates, groups, answers | `<run>/phrases.yaml`, log |
| `prep/ecommerce-offerings` | Plan the run for an e-commerce store: departments and categories, one area. | E-commerce website projects. | ordered-only | business_data_path, serp_list, ads_list | `<run>/plan.yaml`, `<run>/ideas-tasks.json` |
| `prep/local-offerings` | Plan the run for a local business: services, one area per office, geo areas and regions. | Local business website projects. | ordered-only | business_data_path, serp_list, ads_list | `<run>/plan.yaml`, `<run>/ideas-tasks.json` |
| `prep/national-offerings` | Plan the run for a national brand: services, solutions and industries, one area. | National brand website projects. | ordered-only | business_data_path, serp_list, ads_list | `<run>/plan.yaml`, `<run>/ideas-tasks.json` |
| `targeted/apply-change` | Merge one office's new entries into the existing `phrases.yaml`. | Route `targeted`; runs last. | ordered-only | `<deliverable_dir>/phrases.yaml`, office | updated `phrases.yaml` |
| `targeted/select-office` | Plan a local run limited to one office in its own run folder. | Re-researching one office of a local project. | ordered-only | office, business_data_path, serp_list, ads_list | `<run>/plan.yaml`, `<run>/ideas-tasks.json` |

## Dispatch and Local Planning

Read the handoff JSON from `$ARGUMENTS` before any other operation. Validate `$schema: handoff-v1` and resolve `handoff.inputs.business_data_path`, `serp_list`, `ads_list`, `office` and `head_terms` (defaults from the frontmatter), plus `handoff.outputs.deliverable_dir` and `handoff.outputs.log_path`. An empty `$ARGUMENTS` is `HALT: MISSING_INPUT: handoff_path`. `head_terms` without `office` is `HALT: MISSING_INPUT: office`.

When the resolved route carries entries, run each listed subroutine inline in array order. Do not reorder, skip or substitute entries.

When the resolved route carries no entries, plan once from `handoff.objective` plus the resolved inputs, before any subroutine runs. Use the `targeted` entries when `inputs.office` is set. Otherwise use the `default` entries for a local business, `national-brand` for a national brand and `ecommerce` for a store, as the objective states. Halt with `NEEDS_CLARIFICATION` when the objective does not say which. Record the chosen subroutine ids in the log `local_plans` fact and the reason in the log body.

## Run Rules

- `<run>` is the run folder the first subroutine sets. Every later subroutine reads and writes there. Saved DataForSEO answers go to `<run>/answers/`.
- Run every script as `bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-research-keywords/scripts/<script>.ts"` with the handoff path values as given.
- Settings live in `.claude/skills/arch-research-keywords/data/settings.yaml`. Every key is `{value, source}`. `--max-cost` for every DataForSEO command is `max_cost_usd_per_call.value`.
- A script exit 1 prints `<script>: <CODE>: <detail>` on stderr. Unless the subroutine says how to repair it, return `HALT: <CODE>: <detail>` in the common-boilerplate HALT format (`/.claude/skills/_shared/common-boilerplate.md#halt-protocol`).
- Never edit `plan.yaml`, `candidates.yaml`, `phrases.yaml` or saved answers by hand. Scripts write them. The one exception is `<deliverable_dir>/overrides.yaml`: the operator may edit it to pin or unpin a head term, and scripts also write it. This session writes only `groups.yaml`, `head-terms.yaml` and the log.
- A rerun reuses saved answers at $0. Never delete `<run>/answers/`.
- Nothing here dispatches another skill.

## Output

`<run>/phrases.yaml`, and on route `targeted` the merged `<deliverable_dir>/phrases.yaml`. The execution log at `outputs.log_path` has frontmatter facts `skill: arch-research-keywords`, `result` and `coverage`, and a body with the area, the DataForSEO cost, and the script stdout blocks copied whole.

## Validation Checklist

- The handoff was read before any other read or write.
- The area line was logged before the first paid call.
- `check-groups.ts` printed `ok` on the final `groups.yaml`.
- `build-phrases.ts` exited 0, and its stdout blocks are in the log unchanged.
- Route `targeted`: `merge-office.ts` exited 0, and its `office total` and `hub not recomputed` lines are in the log.

## Return Format

```
DONE
phrases_path: <path>
Log: <handoff.outputs.log_path>
```
