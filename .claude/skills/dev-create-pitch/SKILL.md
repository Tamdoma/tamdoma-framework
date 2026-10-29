---
name: dev-create-pitch
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Creates client-facing pitch presentation artifacts for the pitch workspace. It plans mode and sources, estimates narration cost, drafts outline and Hyperframes clip compositions, synthesizes narration, renders clips through the pinned Hyperframes CLI, assembles the Astro pitch page, atomically publishes staging, and emits a deploy handoff for the blueprint deploy phase.
model: claude-opus-5-5
effort: medium
output-type: artifact
workspace: pitch
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: pitch_id
      type: string
      description: "Stable pitch id."
    - key: client_slug
      type: string
      description: "Client slug."
    - key: genre
      type: enum
      values: [audit]
      description: "Pitch genre."
    - key: output_root
      type: path
      path_class: workspace-artifact-root
      description: "Pitch workspace output root."
    - key: business_data_path
      type: path
      description: "Agency business folder (.spec/shared/business/). In a pitch consumer this is the pitching agency, never the prospect."
    - key: project_path
      type: path
      description: "Path to the built pitch project root; bound by the assemble-phase gates."
  optional: []
kit:
  quickref: kit/quickref.md
libraries:
  required: []
routes:
  default:
    - prep/select-mode
    - prep/resolve-voice-engine
    - prep/discover-pitch-sources
    - composition/draft-pitch-outline
    - prep/estimate-narration-cost
    - media/synthesize-narration
    - composition/emit-tailwind-token-block
    - composition/clip-hook-intro
    - composition/clip-data-viz
    - composition/clip-site-walkthrough
    - composition/clip-talking-points-reveal
    - composition/clip-before-after-comparison
    - composition/clip-cta-outro
    - composition/author-bespoke-clip
    - media/render-clip
    - finalize/assemble-pitch-page
    - finalize/atomic-publish
    - finalize/build-deploy-handoff
  setup:
    - prep/select-mode
    - prep/resolve-voice-engine
    - prep/discover-pitch-sources
  outline:
    - composition/draft-pitch-outline
  narration-synthesis:
    - prep/estimate-narration-cost
    - media/synthesize-narration
  composition:
    - composition/emit-tailwind-token-block
    - composition/clip-hook-intro
    - composition/clip-data-viz
    - composition/clip-site-walkthrough
    - composition/clip-talking-points-reveal
    - composition/clip-before-after-comparison
    - composition/clip-cta-outro
    - composition/author-bespoke-clip
  render:
    - media/render-clip
  assemble:
    - finalize/assemble-pitch-page
  publish:
    - finalize/atomic-publish
    - finalize/build-deploy-handoff
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-pitch "$ARGUMENTS" --page 10`


# dev-create-pitch

## Purpose

Create pitch presentation artifacts inside the `pitch` workspace. This skill owns preparation, outline, composition, narration, render, assembly, atomic publish, and deploy-handoff construction. It does not dispatch `write-draft-pitch-copy` or `dev-cf-pages-deploy`; blueprint phases own those sibling skills.

## Markdown Piping

Pitch copy fields listed in the pitch copy artifact's `markdownFields` array are markdown-typed. Block copy renders through `md()` and inline copy renders through `mdInline()`; generated Astro must not render markdown-typed values as bare `{prop}`.

## Local Planning

When the resolved route carries no entries, choose an ordered local plan from the advertised catalog using `handoff.objective` and resolved inputs. Record the selected plan and rationale in the execution log. Whole-pitch execution maps to `phases/per-pitch`, which halts with `NEEDS_BLUEPRINT_DISPATCH` because the blueprint owns sibling-skill dispatch. Halt with `NEEDS_CLARIFICATION` when the objective cannot be mapped safely.

A resolved route with entries is a mandatory exact target list. Execute each listed subroutine inline in order. Never reorder, skip, substitute, or spawn another skill.

## Subroutines

| id | purpose | use when | key inputs/outputs | multi-subroutine fit |
|---|---|---|---|---|
| `phases/per-pitch` | Halt and redirect whole-pitch execution to the `client-pitch-presentation` blueprint. | Direct Mode asks for a whole pitch build. | pitch handoff / `NEEDS_BLUEPRINT_DISPATCH` | ordered-only |
| `prep/select-mode` | Pick subfolder or subdomain mode and co-brand defaults. | Setup needs hosting mode. | config / mode decision | yes |
| `prep/resolve-voice-engine` | Resolve ElevenLabs or Kokoro voice. | Before narration. | voice config / voice decision | yes |
| `prep/discover-pitch-sources` | Find cross-workspace inputs. | Before outline. | client slug / source manifest | yes |
| `prep/estimate-narration-cost` | Estimate cost and gate paid synthesis. | Before ElevenLabs calls. | scripts / operator approval | yes |
| `composition/draft-pitch-outline` | Draft section outline and clip plan. | Outline phase. | sources / pitch outline | yes |
| `composition/emit-tailwind-token-block` | Emit Tailwind v4 token bridge. | Composition phase. | design tokens / CSS block | yes |
| `composition/clip-hook-intro` | Author hook intro clip. | Intro section needs motion. | outline / clip composition | yes |
| `composition/clip-cta-outro` | Author CTA outro clip. | Final section. | copy / clip composition | yes |
| `composition/clip-data-viz` | Author data visualization clip. | Audit data needs motion. | findings / clip composition | yes |
| `composition/clip-site-walkthrough` | Author site walkthrough clip. | Page evidence needs walkthrough. | screenshots / clip composition | yes |
| `composition/clip-talking-points-reveal` | Author reveal clip. | Key points need staged reveal. | outline / clip composition | yes |
| `composition/clip-before-after-comparison` | Author comparison clip. | Before/after evidence exists. | before-after assets / clip composition | yes |
| `composition/author-bespoke-clip` | Author one-off clip with mandatory review. | Fixed clip types do not fit. | prompt / reviewed composition | yes |
| `media/synthesize-narration` | Generate narration audio. | Cost gate approved. | scripts / audio files | yes |
| `media/render-clip` | Render Hyperframes clips. | Clip compositions are ready. | compositions / videos | yes |
| `finalize/assemble-pitch-page` | Assemble Astro pitch page. | Rendered clips are approved. | videos + copy / page | yes |
| `finalize/atomic-publish` | Swap staging to live or quarantine failure. | Full assembly passes. | staging / live root | yes |
| `finalize/build-deploy-handoff` | Build deploy handoff JSON. | Deploy phase needs inputs. | pitch artifacts / handoff | yes |

## Startup

1. Read handoff JSON from `$ARGUMENTS`.
2. Require `$schema: handoff-v1`.
3. Resolve `pitch_id`, `client_slug`, `genre`, `output_root`, and `business_data_path`.
4. For the `setup` and `outline` routes only, find the voice source: `<business_data_path>/brand/approved-copy.md` first, then `<business_data_path>/brand/voice.md`. When neither file exists, HALT with `MISSING_VOICE_SOURCE` before writing any file. The halt names the two ways to unblock: add `brand/voice.md` (with its approval declaration) or `brand/approved-copy.md` to the agency folder. Other routes skip this check.
5. Resolve `handoff.outputs.log_path`.
6. Halt before writing if required inputs are missing.

## Handoff Requirements

Return only:

```text
DONE
Log: [handoff.outputs.log_path]
```

Last step, run gates: `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; repeat until it reports the complete set.
