# Chart: sonnet-skill-pins

## Destination
Each framework skill runs on `claude-sonnet-5-5` at medium or high wherever a recorded paired check shows no quality loss against its current `claude-opus-5-5` pin. Every other skill stays on Opus 5.5 at its current effort. The pin is effective on every executed path, including pooled batch slots, and contracts-verify enforces the per-skill model and effort.

## Forks taken
- [destination-and-gate](forks/destination-and-gate.md): per-skill `{ model, effort, basis }` with Opus default, own paired check per skill and route, Sonnet medium or high only, blind Opus 5.5 high judge, trials in leaves, move only when quality holds and cost or time drops
- [batch-pool](forks/batch-pool.md): one static slot group per exact model and effort pair, numbered 6-10 and 11-15 after the Opus 1-5, created only when a worker passes, up to 5 per group, no total cap
- [skill-table](forks/skill-table.md): Sonnet medium trials for website copy, non-mockup design, 5 batch workers, page schema, pitch copy and two checkers with seeded defects; every other skill stays on its Opus pin
- [runtime-proof](forks/runtime-proof.md): headless `claude -p` runner in a scratch consumer under auto mode, six-case pre-handoff probe, wrong model fails the run, floor 2.1.284 after the probe passes

## Open forks
- [templates-scope](forks/templates-scope.md): default pin for the skill template and meta-create-skill scaffolds, and whether the stale agent template is in scope

## Fog
- Frozen trial corpus contents per skill (pages, brands, seeded defects, repair cases). Unit of proof and judge are now set, and the candidate list comes from skill-table.

## Off route
- Sonnet 5.5 at low. Operator 2026-09-28: "there should be NO Sonnet low. Only medium and high are an option".
- xhigh and max on Sonnet 5.5. Operator 2026-09-28: "no xhigh or max, only up to high - this is important".
- Anthropic API Batch pricing. The framework's `batch:` workers are Claude Code forks, not the Batch API.
- Opus 5.5 fast mode. Not part of the request.
- Re-deriving efforts for skills that stay on Opus. The 2026-09-23 table stands for them.

## Territory findings
Merged peer map with attribution: [slots/map-merged.md](slots/map-merged.md). Independent maps: slots/map-A.md, slots/map-B.md, slots/map-B-addendum.md, slots/map-C.md. Rebuttals: slots/map-rebuttal-B.md, slots/map-rebuttal-C.md. Operator source (claude.dev blog, 2026-09-28): slots/source-blog-merged.md.

Held 2026-09-29
