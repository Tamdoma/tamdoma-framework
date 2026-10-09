---
name: write-research-voc
description: Researches voice-of-customer quotes for a client business before any copy is written. Gathers verbatim customer words from client reviews, competitor reviews, forums and communities, Q&A and People-Also-Ask, and market listings, tags each quote client, competitor, or market, and sorts it into pains, desired outcomes, tried before, triggers, and objections. Saves the checked quotes with their scope snapshot to the business folder as voc/research.md, reusing a current file and refreshing a stale one.
version: "0.1.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash, WebSearch, WebFetch
output-type: artifact
workspace: writing
context: fork
allowed-tools: [Read, Write, Bash, WebSearch, WebFetch]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: business_data_path
      type: path
      description: "Client business folder (.spec/shared/business/) with the offer, audience, and market facts"
  optional:
    - key: refresh
      type: boolean
      default: false
      description: "Operator asked for a refresh: rebuild voc/research.md even when its scope still matches"
produces:
  - key: voc_research_path
    output_path_pattern: "/.spec/shared/business/voc/research.md"
    format: markdown
    description: "Sourced customer quotes with scope snapshot"
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: ../_shared/libraries/r0-intel-method/voc-mining.md
      purpose: VOC method and the one definition of the voc/research.md format.
context_loading:
  mode: conditional
  always:
    libraries:
      - ../_shared/libraries/r0-intel-method/voc-mining.md
  targets:
    subroutines:
      discovery/gather-quotes:
        libraries: []
      finalize/save-research:
        libraries: []
routes:
  default:
    - discovery/gather-quotes
    - finalize/save-research
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-research-voc "$ARGUMENTS" --page 10`


# Research Customer Words

## Purpose

Find what real customers say about this kind of offer, in their own words, and save it to `<business_data_path>/voc/research.md` so writers quote people instead of guessing. The file format is defined once in the voc-mining library section "Research file format". This skill gathers and saves quotes. It writes no copy.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `discovery/gather-quotes` | Gather verbatim quotes by source type and write the draft under `outputs.deliverable_dir`. | Every build or refresh run; runs first. | ordered-only | business_data_path, scope | draft research file |
| `finalize/save-research` | Check the draft, fix it until the check passes, and save it to the business folder with one Write. | Every build or refresh run; runs after gathering. | ordered-only | draft path, business_data_path | `<business_data_path>/voc/research.md` |

When the resolved route carries no entries, use `handoff.objective` plus resolved `handoff.inputs.*` to run the whole-skill path: `discovery/gather-quotes`, then `finalize/save-research`. Halt with `NEEDS_CLARIFICATION` when the handoff does not identify `business_data_path`.

## Dispatch

Read the handoff JSON from `$ARGUMENTS` before any other operation. Validate `$schema: handoff-v1` and resolve `handoff.inputs.business_data_path`, `handoff.inputs.refresh` (default false), `handoff.outputs.log_path` and `handoff.outputs.deliverable_dir` (the draft folder). The handoff declares `outputs.business_paths: ["/.spec/shared/business/voc/research.md"]`. A resolved route with entries executes exactly in array order.

## Input Rules

`business_data_path` is required. `refresh` is optional and true only when the operator asked for a refresh. Never invent offer, audience or market facts. They come from the business folder.

## Process

1. Read the handoff. Read the offer, audience and market facts under `<business_data_path>`: `business/info.md`, `goals/audience.md`, `services/`, `solutions/` and `business/competitors.md` when present. Read `customers/testimonials.md` as context only. It is the owner's own record, not research.
2. Build the current scope: `offer`, `audience`, `market` (a place, or `national` / `online`) and the source types this run will search. When `<business_data_path>/voc/research.md` exists, compare its `scope` with the current scope and decide:
   - `build`: no file exists.
   - `reuse`: same offer, audience and market, and `refresh` is not true.
   - `refresh`: the offer, audience or market changed, or `refresh` is true.
3. Reuse: write nothing under the business folder. Log the decision and stop.
4. Build or refresh: run `discovery/gather-quotes`, then `finalize/save-research`. The old file stays in place until the single Write in `finalize/save-research`.
5. Write the execution log at `outputs.log_path` with frontmatter facts `research_decision: build|reuse|refresh` and `reason`, then list the sources tried and the check result (`usable` or `empty`) in the body. When the result is `empty`, the log says writing will stop for the operator because no customer words were found.

## Sourcing Rules

- Source types: client reviews, competitor reviews, forums, Reddit and niche communities, Q&A and People-Also-Ask, market listings.
- Local-only sources (local business listings and their reviews, neighborhood and city communities) apply only when the business is local, meaning its market is a place.
- For outside reads, follow the orchestrator Browser Access rules (`.claude/workflow/orchestrator.md` Browser Access) and `_shared/subroutines/connectors/browser-automation.md` for pages that need a browser.
- Close every browser page this run opened before finishing.
- Save only verbatim quotes. Inferred or paraphrased phrasing is never an entry.
- A competitor or market quote keeps its `source_tag` and never stands for the client's own outcomes.
- When nothing usable is found, save the file with empty `entries` and every source tried with its reason.

## Output

`<business_data_path>/voc/research.md` in the voc-mining "Research file format", written once per build or refresh run. On reuse nothing is written under the business folder.

## Validation Checklist

Before completing, verify:

- The handoff was read before any other read or write.
- The decision is one of `build`, `reuse`, `refresh` and matches the scope comparison and `refresh` input.
- On reuse, nothing under the business folder changed.
- On build or refresh, the check script printed `usable` or `empty` on the draft before the save.
- `research.md` was written with exactly one Write call, never Bash or Edit.
- Every entry is a verbatim quote with an https `source_url`. No entry was inferred.
- The execution log exists with `research_decision`, `reason`, the sources tried and the check result.
