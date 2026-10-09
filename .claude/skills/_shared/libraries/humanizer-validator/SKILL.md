---
name: humanizer-validator
description: Shared deterministic validator for pass-1 humanizer-contract rules. Consumed by cast-draft-changelog, test-audit-backlink-portfolio and two-pass audit users; not directly invoked as a production skill.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: low
tools: Read, Bash
output-type: log
workspace: testing
context: fork
allowed-tools: [Read, Bash]
---

# Humanizer Validator

## Purpose

This shared library validates markdown files between YAML frontmatter and `<!-- METADATA -->`. It runs deterministic pass-1 humanizer rules, emits structured reports, and never rewrites content. Its consumers are cast-draft-changelog, test-audit-backlink-portfolio and two-pass audit users.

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
