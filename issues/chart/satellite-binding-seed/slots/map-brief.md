# Opening map brief (seats A, B, C)

You are a charting consultant. Map the territory for six imported reports independently. Do not read any other seat's map. Do not edit any repository file. Write only your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections and never line ranges. This brief cites no process text; choose your own evidence under this rule. Product code and the reports below are the subject of the work and may be read in full.

## Intake (read each in full)

Registered repo root: /home/ivan/Work/infra/tamdoma/framework (main at the current HEAD).

- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/381-rendered-review-rubric-fails-any.md (Tamdoma/tamdoma-framework#381)
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/382-satellite-phone-menu-renderer-1-10-3.md (#382)
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/383-satellite-pages-show-doubled-apostrophes.md (#383)
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/384-satellite-audit-halts-identity-binding.md (#384)
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/385-client-photos-far-below-display-size.md (#385)
- /home/ivan/Work/infra/tamdoma/framework/issues/seeds/386-dev-build-astro-sizes-guidance-uses.md (#386)

The reports cite installed consumer copies at older releases. Verify every claim against this repo's main source, not the report's line numbers.

## Live surfaces to start from

- .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md
- .claude/skills/dev-render-satellite/ (templates/styles.ts, scripts/site-dist.ts, scripts/render-sites.ts RENDERER_VERSION, scripts/freeze-renderer.ts, renderers/<v>/, scripts/check-colour-allowlist.ts, test/)
- .claude/skills/write-satellite-content/scripts/content-weaver-contract.ts, assemble-page.ts
- .claude/skills/test-audit-satellite-network/scripts/audit-core.ts (identityBindingFor), test/run-fixtures.ts
- .claude/skills/arch-plan-satellite-network/scripts/init.ts, network-plan.ts
- .claude/skills/_shared/scripts/photo-intake-optimizer.ts, .claude/hooks/validation/validate-photo-intake.ts
- .claude/skills/dev-build-astro/libraries/performance-checklist.md

## Existing locks and in-flight work

- Active leaves (do not re-do their work, do note collisions): issues/open/satellite-homepage-design/homepage-chain-recording (implement), issues/open/satellite-check-latitude/{declared-pair-parse, renderer-pair-release, content-length-caps}. Read their brief.md files.
- renderer-pair-release ships a new frozen renderer version after 1.11.0. Any renderer CSS or renderer-script fix here also needs a new frozen version.
- Operator values for this pass: simplicity, function over form, removing over adding, systems thinking, speed and price. Operator rule from #389: "only fail when something real breaks". Operator relay on G8: "resolved on this branch by removing brittle checks, not by adding rules".
- A model-facing instruction change invalidates recordings of the stages it feeds and forces a paid re-record (standing design, /home/ivan/.claude/skills/chart-issues/assets/standing-design.md).

## Task

For each report, write:

1. Is it real on main today? Cite file and function (no line numbers needed, but name the function). Is it already delivered or about to be delivered by an active leaf?
2. The material forks: the questions whose answer changes the outcome, with 2 to 3 options each, your pick, its reason and cost, and what each option could break or invite later.
3. Practitioner questions an experienced engineer would ask.
4. Pitfalls over the work's lifetime and what removes each (a design choice, a done-criterion, a probe, or an operator step).
5. Any external operation, key, paid model run or human-only step the fix would need.

Then propose the split: which reports share one destination (one chart, possibly several parallel leaves) and which are independent charts, and any real dependency between them (only an actual dependency, never file overlap). Say which chart should go first and why.

Write compact notes. Tag evidence with tier (better-than-training for inspected code, model-knowledge only with the searches that found nothing stronger).

## Return file

Seat B: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/417fa4a5-0911-4d0d-86eb-6894b207e7e1/scratchpad/open2/map-B.md
Seat C: /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/417fa4a5-0911-4d0d-86eb-6894b207e7e1/scratchpad/open2/map-C.md

Write your full map to your seat's path only.
