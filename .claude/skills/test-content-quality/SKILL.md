---
name: test-content-quality
description: Runs the deterministic content-quality gate after write-content finishes. It validates markdown page deliverables against pass-1 humanizer-contract rules and paragraph-structure rules, emits grouped reports, and blocks downstream phases until violations are resolved or approved at checkpoint.
version: "1.0.0"
_schema_version: "3.0.0"
model: opus
tools: Read, Glob, Grep, Bash
output-type: log
workspace: testing
context: fork
allowed-tools: [Read, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: ../_shared/libraries/humanizer-validator/INDEX.md
      default_load: true
context_loading:
  mode: legacy_full
---

# Content Quality Test

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `validation/run-content-quality` | Validate writer markdown deliverables with the shared humanizer validator. | A blueprint phase explicitly selects content quality validation. | ordered-only | deliverable_dir, optional rules, log_path | report.md, report.json, log |
| `phases/whole-skill-default` | Run the default whole-skill content-quality route. | Direct Mode or a blueprint handoff omits `subroutines`. | ordered-only | deliverable_dir, optional rules, log_path | report.md, report.json, log |

When `handoff.subroutines` is omitted or empty, use `validation/run-content-quality` as the local plan. Halt with `NEEDS_CLARIFICATION` if the handoff does not identify a content root.

## Dispatch

Run startup before dispatch. Non-empty `handoff.subroutines` arrays execute exact targets in order; never reorder, skip, substitute, or use a singular target field. Omitted targets use the default local plan above.

## Process

### Step 0: Load Handoff

Read the handoff JSON from `$ARGUMENTS`, validate `$schema: handoff-v1`, and resolve:

- `deliverable_dir` from `handoff.inputs.content_root`, `handoff.inputs.output_path`, `handoff.outputs.deliverable_dir`, or `handoff.outputs.content_root`
- `log_path` from `handoff.outputs.log_path`
- report directory at `/.spec/workspaces/[workspace]/deliverables/testing/content-quality/[project]/`

Halt with `INVALID_HANDOFF` when required fields are missing.

### Step 1: Run Preflight

```bash
bun .claude/skills/test-content-quality/scripts/preflight.ts "$ARGUMENTS"
```

### Step 2: Run Validation

```bash
bun .claude/skills/test-content-quality/scripts/run-test-content-quality.ts "$ARGUMENTS"
```

### Final Step: Return

Return exactly:

```text
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] Handoff JSON was read before validation.
- [ ] Report groups violations per file with line numbers and excerpts.
- [ ] Inline `<!-- pv-skip: <reason> -->` markers suppress only the next paragraph.
- [ ] Empty skip reasons halt with `EMPTY_SKIP_REASON`.
- [ ] Orphan skip markers fail with `skip-marker-no-target`.
- [ ] The skill never rewrites content.
