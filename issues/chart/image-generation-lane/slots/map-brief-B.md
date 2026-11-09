# Opening map brief: image-generation-lane (slot B)

You are slot B, a consultant to the chart door (slot A, hc terminal t3k). Build your own territory map for this chart, blind: do not read any other file under /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/ except this brief.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when reading process text. You still choose your own evidence and may locate other needed sections under the same rule. Source code under study is the subject of the work and may be read in full.

## Intake

- /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/INTAKE.md (sections "Source: Tamdoma/tamdoma-framework#576" and "Source: operator door pane t3k 2026-11-09"). Destination repo: framework (/home/ivan/Work/infra/tamdoma/framework).

## What is already delivered

- The photo relevance check from #576 landed as leaf photo-relevance-review: /home/ivan/Work/infra/tamdoma/framework/issues/closed/photo-relevance-review/photo-relevance-review/brief.md (rendered review judges every placed photos.json entry against its built page; off-topic halts PHOTO_REPAIR_REQUIRED naming the re-place route). This chart owns only the remaining part: the image generation (or sourcing) producer.
- The earlier chart's decision not to build the producer then, and its open question (is GPT Image 2.5 required, or is the ChatGPT-login Codex route with built-in gpt-image-2 acceptable): /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/forks/generation-lane.md (sections "Findings" and "Taken") and that CHART.md section "Off route".

## Live surface

- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/scripts/photo-gate.ts, photo-image.ts, photo-targets.ts
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md
- /home/ivan/Work/infra/tamdoma/framework/.claude/skills/dev-render-satellite/SKILL.md and its test/ folder (photo gate tests)
- The satellite-network-v2 blueprint's network-photo-gate phase definition (locate it) and how per-site direction / page kind data reaches the gate (persona seeds, sitemap rows, site design).
- The relevance rule definition and reviewer from photo-relevance-review (locate via `git log --oneline --grep photo-relevance-review`).
- Local CLIs: `codex` (codex-cli 0.167.0, feature image_generation stable true). Check whether any OpenAI API key or other image-model credential is declared in this repo's or a consumer repo's .env conventions (names only, never values).

## Existing locks

- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/forks/signposts.md (section "Taken", including the 2026-11-09 correction: charting proofs may be paid under the operator's standing approval, each recorded as a scoped grant with bounds; normal runs add no recurring paid spend unless the operator opts in per run; each consumer repo stays runnable on its own, no shared cross-repo state or machine-wide credential).
- The operator's preferred model is GPT Image 2.5 through a CLI (INTAKE.md, #576 Request).

## Task

Write a territory map, proportional to the work, covering:

1. The material forks that change the outcome (for example: where the lane sits relative to the gate; which backend and model, ChatGPT-login Codex vs OpenAI API key with gpt-image-2.5; how the operator opts in per run; how prompts are built from page kind and site direction; uniqueness across sites; alt text; provenance record; output conversion; how generated files enter the existing placements path; what the relevance review does with generated photos), each with its options, what each option could break or invite later and not only now, and your pick with reason and cost.
2. Questions a practitioner would ask (image model CLIs in batch pipelines, prompt-per-page generation at 100-300 images per network, cost and rate limits, determinism, identifiable people). Name outside sources with URL and date read, or the searches that found nothing stronger.
3. Pitfalls over the work's lifetime with what removes each (a part of the option, a probe before handoff, a done-criterion, or an operator step), including the two gotchas in the intake (codex exec reads stdin; placement value hero-image).
4. Which external operations a leaf would call, and the smallest real observation that proves each (free first; a paid call is allowed under the standing approval but name its bound). Do not run any paid or mutating call yourself; free read-only probes (help, version, feature list, docs) are fine, recorded with command, result and limits.
5. Proposed leaf split and done-criteria sketch.

Cite file and function (not line numbers where a function name suffices) for repository claims, with tier per claim (operator, practitioner, better-than-training, model-knowledge).

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/image-generation-lane/slots/map-B.md"
