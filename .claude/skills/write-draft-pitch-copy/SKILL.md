---
name: write-draft-pitch-copy
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Drafts client pitch presentation copy from the approved outline, the source manifest and the pitching agency's business folder. It writes reader-facing section copy and TTS-friendly narration in the agency's voice.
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
    - key: business_data_path
      type: path
      description: "Agency business folder (.spec/shared/business/). In a pitch consumer this is the pitching agency, never the prospect."
    - key: output_path
      type: path
      path_class: write-destination
      description: "Where to write pitch copy."
kit:
  quickref: kit/quickref.md
libraries:
  required: []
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

1. Speaker: the pitch is the agency in `business_data_path` speaking to the prospect. The prospect's material arrives only through `source_manifest_path`. Never read the prospect as `business_data_path` and never write as the prospect ("At <prospect> we...").
2. Voice: read `<business_data_path>/brand/approved-copy.md` first, then `<business_data_path>/brand/voice.md`, each one whole. Honor the approval declaration at the top: passages marked exact wording are used verbatim, tone examples guide tone only. Approved page text counts as a voice example only when the owner declared it so. Voice wins on tone. When neither file exists, HALT with `MISSING_VOICE_SOURCE`. Never fall back to a neutral or invented tone.
3. Customer words: the prospect's own words, such as discovery-call quotes, come only from sourced manifest entries. Use Wiebe's voice-of-customer method: find how the prospect describes the problem, the outcome they want and their hesitation, then build each section on those words rather than on agency language.
4. Job: each section's job comes from its outline entry (headline, clip kind, narration draft).
5. Facts come only from records. Write clear, plain sentences that sound right read aloud. Narration is TTS-friendly.
6. Evidence: before drafting, build `proper_noun_allowlist[]` from two sources. Agency people, credentials, history and work come from records under `business_data_path`, with owner `agency`. Prospect names, people, numbers and quotes come from manifest entries, with owner `prospect`. Every entry is `{name, owner: agency|prospect, source}`, where `source` is the record path or manifest entry. Never attribute an agency fact to the prospect or the reverse. HALT with `MISSING_PITCH_SOURCE_EVIDENCE` when the outline calls for a proper noun absent from its owner's source. Use placeholders only when the source explicitly defers the value.
7. Draft section copy, draft narration per clip, and write the artifact to `output_path`.

## Output Shape

The copy artifact includes `markdownFields: string[]` naming reader-facing prose fields that may contain writer markdown emphasis, links, headings, or inline code. Narration-only script fields are not included unless the assembled Astro pitch page renders them as reader-facing copy. The artifact also records `proper_noun_allowlist`, the `{name, owner, source}` entries from the evidence step.

## Handoff Requirements

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```
