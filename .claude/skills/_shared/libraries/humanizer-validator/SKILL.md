---
name: humanizer-validator
description: Shared deterministic validator for pass-1 humanizer-contract rules plus paragraph-structure rules. Consumed by content-quality testing skills; not directly invoked as a production skill.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-5
effort: low
tools: Read, Bash
output-type: log
workspace: testing
context: fork
allowed-tools: [Read, Bash]
disable-model-invocation: true
---

# Humanizer + Paragraph Structure Validator

## Purpose

This shared library validates website-copy markdown files between YAML frontmatter and `<!-- METADATA -->`. It runs deterministic pass-1 humanizer rules and paragraph-structure checks, emits structured reports, and never rewrites content.

## Runtime

Run one file at a time:

```bash
bun .claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts path/to/page.md --format json
```

Exit codes:

- `0`: pass
- `1`: blocking violations found
- `2`: usage, parse, or configuration halt

## Safe Skip

Use `<!-- pv-skip: <reason> -->` on the standalone line immediately before a paragraph. Empty reasons halt with `EMPTY_SKIP_REASON`. A skip marker without a following paragraph emits `skip-marker-no-target` as a blocking violation.
