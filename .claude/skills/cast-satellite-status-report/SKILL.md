---
name: cast-satellite-status-report
aliases:
  - cast-pbn-status-report
description: |
  Renders one self-contained HTML status report per satellite-network at STATUS.html for direct browser open. Reads ledger plus per-site purchase, deploy, audit, drip and rendered-review artifacts, then composes network header, site table, per-site cards with a per-site review block, maintenance suggestions, and risk-register summary against the shipped data/status.css stylesheet. Atomic write, content-hash no-op, no scripts, no external resources.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: seo
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - phases/per-network
  dry-run:
    - phases/dry-run
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" cast-satellite-status-report "$ARGUMENTS" --page 10`


# satellite network Status HTML Report

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|----|---------|----------|-----------|------------|-------------|
| `phases/per-network` | Run the full status-report pipeline and write STATUS.html. | The operator wants the canonical report refreshed. | ordered-only | network_id, ledger | STATUS.html, log |
| `phases/dry-run` | Render the report string without writing STATUS.html. | Tests or orchestrator preview need HTML only. | ordered-only | network_id, ledger | rendered HTML |
| `prep/gather-network-state` | Normalize ledger, config, and per-site artifacts into typed report state. | Rendering needs current network state. | ordered-only | ledger, config, artifacts | network-state object |
| `mapping/render-network-header` | Render the report header section. | The network summary block is needed. | yes | network-state | HTML fragment |
| `mapping/render-site-table` | Render the sortable-by-source site table. | The operator needs site scanability. | yes | network-state | HTML fragment |
| `mapping/render-per-site-card` | Render per-site details with partial-render boundaries. | Site-level detail cards are needed. | yes | network-state | HTML fragment |
| `mapping/render-maintenance-block` | Render drip and maintenance suggestions. | Maintenance summary is needed. | yes | network-state | HTML fragment |
| `mapping/render-risk-register` | Render static and runtime risk entries. | Risk summary is needed. | yes | network-state | HTML fragment |
| `finalize/assemble-html` | Compose document shell, CSS, icon sprite, metadata, and sections. | Blocks have been rendered. | ordered-only | fragments, state | HTML document |
| `finalize/atomic-write` | Write STATUS.html atomically with content-hash no-op. | Per-network mode produced validated HTML. | ordered-only | HTML, output path | write result |
| `validation/preflight` | Validate inputs, schemas, and output directory. | Every invocation before gather/render. | ordered-only | handoff | preflight evidence |
| `validation/post-render` | Parse rendered HTML and enforce no-JS/no-external-resource rules. | HTML has been assembled. | ordered-only | HTML | validation result |

When the resolved route carries no entries, use `handoff.inputs.mode` or the operator objective to select `phases/per-network` or `phases/dry-run`. A resolved route with entries executes exact targets in order. Never use `Agent` from inside this leaf skill.

## Dispatch

Run startup before dispatch. Read the handoff JSON from `$ARGUMENTS`, validate `$schema: "handoff-v1"`, extract `handoff.inputs.*` and `handoff.outputs.*`, then run the selected subroutine procedure.

## Purpose

This skill is a read-only observability surface for satellite networks. It turns framework-owned ledger and artifact JSON into a deterministic browser-openable HTML report without mutating ledger state.

## Input

Required handoff inputs:
- `network_id`
- `network_root`

Optional handoff inputs:
- `mode`: `per-network` or `dry-run`
- `ledger_path`
- `network_config_path`
- `frozen_time_iso` for deterministic tests

Required outputs for per-network mode:
- `log_path`

Optional outputs:
- `output_path`, defaulting to `seo/satellite-network/<network_id>/STATUS.html`

## Process

1. Run `scripts/preflight.ts`.
2. Run `scripts/gather-network-state.ts`.
3. Render the five section fragments.
4. Run `scripts/assemble-html.ts`.
5. Run `scripts/post-render.ts`.
6. In per-network mode, run `scripts/atomic-write.ts`.
7. Write the execution log and return `DONE`.

## Validation Checklist

- [ ] Handoff JSON was read before work began.
- [ ] Preflight halts on malformed ledger, malformed config, or unwritable output.
- [ ] Rendered HTML contains all five section ids.
- [ ] No `<script>`, inline event handlers, iframe/object/embed, external resource URLs, `javascript:` URLs, or `data:` image URLs are present.
- [ ] Per-site review blocks show result, evidence link, freshness, and the ledger domain name.
- [ ] Partial render emits banner, header count, warning cards, and `partial_render_active`.
- [ ] Content-hash no-op preserves existing mtime.
- [ ] `bun run test:cast-satellite-status-report` passes.
