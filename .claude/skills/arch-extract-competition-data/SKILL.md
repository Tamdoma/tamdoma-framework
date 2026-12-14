---
name: arch-extract-competition-data
description: Reads Google result pages 1 and 2 for every page's head term from phrases.yaml in the operator's Chrome through claude-in-chrome, one search at a time. City pages are read at their office place, one office at a time, with the office home read plus up to read_services_per_office services per office. National and e-commerce pages are read with no place. Saves the host, path and title of every result, checks the footer place by script, stops at the first CAPTCHA, and writes report.yaml with the competitor hosts and paths and the skipped reads per page. Reads results only and does not judge competitors.
version: "1.0.0"
_schema_version: "3.0.2"
model: claude-haiku-5-5
effort: medium
tools: Read, Bash, ToolSearch, mcp__claude-in-chrome__tabs_context_mcp, mcp__claude-in-chrome__tabs_create_mcp, mcp__claude-in-chrome__browser_batch, mcp__claude-in-chrome__navigate, mcp__claude-in-chrome__javascript_tool, mcp__claude-in-chrome__tabs_close_mcp
output-type: artifact
workspace: architecture
context: fork
agent: arch-competition-reader
allowed-tools: [Read, Bash, ToolSearch, mcp__claude-in-chrome__tabs_context_mcp, mcp__claude-in-chrome__tabs_create_mcp, mcp__claude-in-chrome__browser_batch, mcp__claude-in-chrome__navigate, mcp__claude-in-chrome__javascript_tool, mcp__claude-in-chrome__tabs_close_mcp]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: phrases_path
      type: path
      default: "/.spec/workspaces/[workspace]/deliverables/architecture/keywords/phrases.yaml"
      description: "Head terms per page from arch-research-keywords"
outputs:
  - key: deliverable_dir
    type: path
    description: "Run folder holding reads-plan.yaml, reads/, pending/ and report.yaml"
  - key: log_path
    type: path
    description: "Execution log"
produces:
  - key: competition_report_path
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/architecture/competition/report.yaml"
    format: yaml
    description: "Google result hosts and paths per page head term, and the skipped reads per page"
routes:
  default:
    - prep/city-reads
    - search/read-google
    - output/write-report
  national-brand:
    - prep/area-reads
    - search/read-google
    - output/write-report
  ecommerce:
    - prep/area-reads
    - search/read-google
    - output/write-report
  targeted:
    - targeted/resume-reads
    - search/read-google
    - output/write-report
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-extract-competition-data "$ARGUMENTS" --page 10`


# Extract Competition Data

## Purpose

Read Google result pages 1 and 2 for the head term of every page in `phrases.yaml` and save who ranks there, as `report.yaml` for information architecture. Scripts plan the reads, give every step, check each saved page and build the report. This session only copies: it runs the step a script prints in the operator's Chrome and pastes the page output back unchanged. It reads results. It does not judge competitors.

## Subroutines

| id | purpose | use when | multi-fit |
|---|---|---|---|
| `output/write-report` | Build `report.yaml` and write the execution log. | Every route; runs last. | ordered-only |
| `prep/area-reads` | Plan one read per page head term with no place. | National brand and e-commerce projects. | ordered-only |
| `prep/city-reads` | Plan one read per page head term at its office place. | Local business projects. | ordered-only |
| `search/read-google` | Run every planned read in one Chrome tab, step by step as the scripts print them. | Every route; runs after the plan step. | ordered-only |
| `targeted/resume-reads` | Clear the CAPTCHA stop and plan the unread reads again. | Rerun started by the operator after a CAPTCHA stop. | ordered-only |

## Dispatch and Local Planning

Read the handoff JSON from `$ARGUMENTS` before any other operation. Every path that starts with `/.spec/` or `/.claude/`, including `$ARGUMENTS`, is relative to the repo root printed by `git rev-parse --show-toplevel`, never to the filesystem root. Validate `$schema: handoff-v1` and resolve `handoff.inputs.phrases_path` (default from the frontmatter), plus `handoff.outputs.deliverable_dir` and `handoff.outputs.log_path`. An empty `$ARGUMENTS` is `HALT: MISSING_INPUT: handoff_path`.

When the resolved route carries entries, run each listed subroutine inline in array order. Do not reorder, skip or substitute entries.

When the resolved route carries no entries, plan once from `handoff.objective` plus the resolved inputs, before any subroutine runs. Use the `targeted` entries when the objective resumes reads after a CAPTCHA stop. Otherwise use the `default` entries for a local business, `national-brand` for a national brand and `ecommerce` for a store, as the objective states. Halt with `NEEDS_CLARIFICATION` when the objective does not say which. Record the chosen subroutine ids in the log `local_plans` fact and the reason in the log body.

## Run Rules

- `<run>` is `outputs.deliverable_dir`. Every subroutine reads and writes there.
- Run every script as `bun "$(git rev-parse --show-toplevel)/.claude/skills/arch-extract-competition-data/scripts/<script>.ts"` with the handoff path values as given.
- A script exit 1 prints `<script>: <CODE>: <detail>` on stderr. Unless the subroutine says how to repair it, return `HALT: <CODE>: <detail>` in the common-boilerplate HALT format (`/.claude/skills/_shared/common-boilerplate.md#halt-protocol`).
- Reads run in iPhone 16 emulation on the reader tab: `search/read-google` runs `emulate-mobile.ts` before the first read and returns `HALT` with its message on a failure, never retrying. That helper is the one allowed change to browser settings, and `DevToolsActivePort` is the one profile file it reads.
- Scripts decide the order, the next step, retries and stops. Never edit, reorder, skip or retry a step, and never search Google on your own.
- At a CAPTCHA stop, stop searching at once. Never solve, retry or bypass a CAPTCHA.
- Never edit `reads-plan.yaml`, `reads/`, `pending/` or `report.yaml` by hand. Scripts write them. This session writes only the log.
- Nothing here dispatches another skill.

## Output

`<run>/report.yaml`. The execution log at `outputs.log_path` has frontmatter facts `skill: arch-extract-competition-data`, `result` and `coverage`, and a body with the plan line, the report counts, the skipped-page lines and the stop line copied whole.

## Validation Checklist

- The handoff was read before any other read or write.
- Every Chrome step came from a script's printed output, one `browser_batch` call per step.
- `report-reads.ts` exited 0, and its stdout lines are in the log unchanged.
- At a stop, the log names the `targeted` route as the operator's rerun.

## Return Format

```
DONE
competition_report_path: <run>/report.yaml
Log: <handoff.outputs.log_path>
```
