---
name: regenerate-layout-only
parent_skill: design-pick-from-pool
description: Rebuilds only layout-plan.json from existing chosen-ds.json when site anatomy changed but the selected design system remains valid.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5
effort: low
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: seo
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
---

# Regenerate Layout Only

Read the existing `05-design-system/chosen-ds.json`, validate it against the chosen-DS contract, verify the selected DS snapshot has not drifted, then run `scripts/generate-layout-plan.mjs` with the supplied anatomy, ledger, and network config. Halt if `chosen-ds.json` is absent, corrupt, or drifted. Do not change `chosen-ds.json`.

