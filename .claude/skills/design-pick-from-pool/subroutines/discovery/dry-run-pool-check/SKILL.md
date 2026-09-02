---
name: dry-run-pool-check
parent_skill: design-pick-from-pool
description: Reports design-system pool capacity and exhaustion risk without writing artifacts.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5
effort: low
tools: Read, Glob, Grep, Bash
output-type: log
workspace: seo
context: fork
allowed-tools: [Read, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
---

# Dry Run Pool Check

Read the industry pool and current ledger, compute prior picked slugs, and return `{pool_size, available_size, would_exhaust}`. The subroutine is side-effect-free. `would_exhaust` is true when `pool_exhaustion_strategy` is `block_at_network_planning` and the remaining available DS count is below the requested site count.

