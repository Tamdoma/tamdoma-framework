# Map brief: rewrite-inputs-stamp (for slots B and C)

You are a consultant to the chart door (slot A, hc terminal t1xr). Build your own territory map for this chart independently. Do not read any other seat's map (`slots/map-*.md` other than your own return) and do not edit any repository file except your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges, when reading process text. Code and fixture files that are the subject of this chart may be read in full.

## Intake

- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-inputs-stamp/INTAKE.md` (GitHub Tamdoma/tamdoma-framework#761 verbatim, operator decisions).
- Lesson: `/home/ivan/Work/infra/tamdoma/framework/learnings/history/2026-11-20-capture-inputs-stranded-by-stamped-page-plan.md`.
- Blocked consumer leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/review-cost-runs/repeats-move-to-verify/` (brief.md, design.md, readiness.yaml, implementation/report.md `## Blocker`).

## Locks (do not reopen)

- Operator decision (relayed 2026-11-20): chart the inputs leaf that brings `website/inputs` (shared page-plan.yaml, rewrite/ia, rewrite/meta-mapping.md) to the stamped page-plan contract from `5a5b8299f`, and hand off the inputs leaf.
- Operator-approved grant N8 for the consumer leaf repeats-move-to-verify: at most 2 more `capture-website.ts --case rewrite` invocations, effective once the inputs leaf merges. The inputs leaf itself has no paid grant.
- Session signposts (A's picks under full autopilot), `/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-inputs-stamp/forks/signposts.md` `## Taken`: fix at the point the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer; recordings, never hand-patched; paid model runs only inside an approved leaf grant; one leaf per independently checkable outcome.
- Issue #760 stays uncharted (operator).
- Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

## Live surfaces

Repo root `/home/ivan/Work/infra/tamdoma/framework`.

- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts` (`prepHandoff`, `runRewrite`, other cases' handoffs)
- `.claude/hooks/tests/fixtures/client-voice-spine/website/inputs/` (`page-plan.yaml`, `meta-mapping.md`, `ia/`, `rewrite/`, `refine/`, `repair/`, `wireframes/`)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (Step 4, Step 5c)
- `.claude/skills/write-content/scripts/map-unit-types.ts`, `unit-type-rules.ts`
- `.claude/skills/arch-create-ia/scripts/stamp-page-plan.ts`
- commits `5a5b8299f`, `f5be30184`, `4c9c6669d`, `4f23bc1f4`
- `.claude/hooks/tests/website-rewrite.test.ts`, `client-voice-spine.test.ts`

## Task

Write a territory map, proportional to the work: the material forks the inputs leaf must settle (state each as a question with options and your pick), practitioner questions, pitfalls over the work's lifetime and what each option could break or invite later. Ground every claim in an inspected file and line or command output. Answer at least these with evidence:

1. Do the happy, refine and repair cases, which share `website/inputs/page-plan.yaml`, halt today at the same Step 4? Which of B1–B4 are real when checked against the current scripts (run `map-unit-types.ts` / `stamp-page-plan.ts` against the committed inputs if they run free and offline)?
2. What is the smallest change that makes rewrite prep pass the stamped contract without a paid session, and how can the leaf prove it with no paid call (a free script run on the committed inputs, the replay tests)?
3. Should the shared page plan change, or should the rewrite case get its own page plan (as it already has its own ia and meta-mapping)? What does each option do to the recorded happy/refine/repair recordings and their replay tests?
4. The lesson asks for a check that every capture case's committed inputs pass the prep validators without a paid session. Is that a done-criterion of this leaf, a separate leaf, or out of route under the signposts, and why?

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-inputs-stamp/slots/map-<X>.md`, where `<X>` is your slot letter from the prompt (B or C). Then run `hc send t1xr "done <X>: <return path>"`.
