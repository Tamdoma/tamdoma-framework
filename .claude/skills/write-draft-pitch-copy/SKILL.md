---
name: write-draft-pitch-copy
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Drafts client pitch presentation copy from approved outline, source evidence, and shared Copyhackers methodology. It writes reader-facing section copy and TTS-friendly narration scripts for the pitch workspace, applying Voice of Customer language, Rule of One discipline, PAS framing, and the Seven Sweeps editing pass.
model: claude-sonnet-5-5
effort: high
output-type: artifact
workspace: writing
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: pitch_outline_path
      type: path
      description: "Approved pitch outline JSON."
    - key: source_manifest_path
      type: path
      description: "Pitch source manifest."
    - key: output_path
      type: path
      description: "Where to write pitch copy."
  optional:
    - key: brand_voice
      type: string
      description: "Brand voice guidance."
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: ../_shared/libraries/copywriting/joanna-wiebe-methodology.md
      purpose: Shared Copyhackers conversion copywriting methodology
context_loading:
  mode: conditional
  always:
    libraries:
      - ../_shared/libraries/copywriting/joanna-wiebe-methodology.md
  targets:
    full:
      libraries: []
    subroutines: {}
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-draft-pitch-copy "$ARGUMENTS" --page 10`


# write-draft-pitch-copy

## Purpose

Write pitch-specific copy as a sibling skill. The blueprint dispatches this phase between outline and narration synthesis; `dev-create-pitch` consumes the resulting copy but does not spawn this skill.

## Process

1. Read the handoff, approved outline, source manifest, and shared Wiebe methodology.
1.5. Treat `source_manifest_path` as the native proper-noun evidence surface. For pitch sections that can name people, credentials, companies, customers, or affiliations, build a `proper_noun_allowlist[]` from approved source entries before drafting. HALT with `MISSING_PITCH_SOURCE_EVIDENCE` when the outline calls for a named proper noun that is absent from the manifest; use placeholders only when the source explicitly defers the value.
2. Draft section copy with one clear conversion objective.
3. Draft TTS-friendly narration scripts for each clip.
4. Apply PAS, Rule of One, and Seven Sweeps checks as defined in the bound shared methodology at `../_shared/libraries/copywriting/joanna-wiebe-methodology.md`.
5. Write the copy artifact to `output_path`.

## Output Shape

The copy artifact includes `markdownFields: string[]` naming reader-facing prose fields that may contain writer markdown emphasis, links, headings, or inline code. Narration-only script fields are not included unless the assembled Astro pitch page renders them as reader-facing copy.

## Handoff Requirements

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```
