---
name: test-content-quality
description: Runs the deterministic content-quality gate after write-content finishes. It validates markdown page deliverables against pass-1 humanizer-contract rules, paragraph structure, proper-noun evidence, audience-language boundaries, content-depth advisories, and unit-spec SEO metadata, then emits grouped reports and blocks downstream phases until violations are resolved or approved at checkpoint.
version: "1.0.0"
_schema_version: "3.0.1"
model: claude-opus-4-8
effort: medium
tools: Read, Glob, Grep, Bash
output-type: log
workspace: testing
context: fork
allowed-tools: [Read, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: ../_shared/libraries/humanizer-validator/INDEX.md
context_loading:
  mode: conditional
  always:
    libraries:
      - ../_shared/libraries/humanizer-validator/INDEX.md
  targets:
    full:
      libraries: []
    subroutines:
      phases/whole-skill-default:
        libraries: []
      validation/proper-noun-source:
        libraries: []
      validation/run-content-quality:
        libraries: []
routes:
  default:
    - phases/whole-skill-default
  writing:
    - validation/run-content-quality
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-content-quality "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# Content Quality Test

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `validation/run-content-quality` | Validate writer markdown deliverables with the shared humanizer validator, render-ready checks, provenance-aware proper-noun source matching, audience-language checks, meta-description length checks, and content-depth advisories. | A blueprint phase explicitly selects content quality validation. | ordered-only | deliverable_dir, unit_specs_path, proper_noun_evidence_path when authored candidates exist, optional rules, log_path | report.md, report.json, log |
| `validation/proper-noun-source` | Advertise the authored-content proper-noun evidence dependency enforced by the content-quality runner. | Operators need the source-matching input contract for writer pages. | ordered-only | deliverable_dir, unit_specs_path, proper_noun_evidence_path when authored candidates exist, log_path | proper-noun-source violations in report.md and report.json |
| `phases/whole-skill-default` | Run the default whole-skill content-quality route. | Direct Mode or a blueprint handoff omits `subroutines`. | ordered-only | deliverable_dir, unit_specs_path, proper_noun_evidence_path when authored candidates exist, optional rules, log_path | report.md, report.json, log |

When `handoff.subroutines` is omitted or empty, use `validation/run-content-quality` as the local plan. Halt with `NEEDS_CLARIFICATION` if the handoff does not identify a content root.

## Dispatch

Run startup before dispatch. Non-empty `handoff.subroutines` arrays execute exact targets in order; never reorder, skip, substitute, or use a singular target field. Omitted targets use the default local plan above.

## Must Not

- Add imports from `.claude/hooks/infrastructure/paths`; the existing `resolveRepoPathField` import is a bounded legacy exemption pending migration to `_shared/libraries/repo-paths`
- Read hook state or active workspace state from worker scripts
- Reimplement canonical handoff path-field normalization

## Process

### Step 0: Load Handoff

Read the handoff JSON from `$ARGUMENTS`, validate `$schema: handoff-v1`, and resolve:

- `deliverable_dir` from `handoff.inputs.content_root`, `handoff.inputs.output_path`, `handoff.outputs.deliverable_dir`, or `handoff.outputs.content_root`
- `unit_specs_path` from `handoff.inputs.unit_specs_path`
- `proper_noun_evidence_path` from `handoff.inputs.proper_noun_evidence_path` when authored content contains qualifying proper-noun candidates
- `log_path` from `handoff.outputs.log_path`
- report directory at `/.spec/workspaces/[workspace]/deliverables/testing/content-quality/[project]/`

Halt with `INVALID_HANDOFF` when required fields are missing.
Halt with `MISSING_INPUT: unit_specs_path` when the unit-spec directory input is absent.
Halt with `MISSING_INPUT: proper_noun_evidence_path` when authored qualifying candidates exist and no evidence path is supplied.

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
- [ ] Authored qualifying proper nouns resolve to `proper_noun_evidence_path` records or fail with `proper-noun-source`.
- [ ] Matched `content_origin: preserved` unit specs skip proper-noun validation.
- [ ] Matched unit specs provide `inputs.seo.title` and `inputs.seo.description`; descriptions over 160 code points fail with `meta-description-length`.
- [ ] Blocklisted methodology vocabulary in visible body copy, SEO title, or meta description fails with `meta-jargon` unless the exact normalized term appears in `inputs.voice.vocabulary.use`.
- [ ] The skill never rewrites content.
