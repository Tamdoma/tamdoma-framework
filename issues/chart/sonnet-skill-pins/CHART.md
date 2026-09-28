# Chart: sonnet-skill-pins

## Destination
Each framework skill runs on `claude-sonnet-5-5` at low, medium or high wherever a recorded paired check shows no quality loss against its current `claude-opus-5-5` pin. Every other skill stays on Opus 5.5 at its current effort. The pin is effective on every executed path, including pooled batch slots, and contracts-verify enforces the per-skill model and effort.

## Forks taken
None.

## Open forks
- [destination-and-gate](forks/destination-and-gate.md): how pins are recorded and what proves "no quality loss" before a skill moves
- [batch-pool](forks/batch-pool.md): keep the batch slot pool on Opus, or add a Sonnet pool keyed by model and effort (reopens X1-A)
- [skill-table](forks/skill-table.md): which skills are Sonnet candidates and at which starting effort, including the design split
- [runtime-proof](forks/runtime-proof.md): does Claude Code run a forked skill and a batch slot on `claude-sonnet-5-5` at its pinned effort in auto mode
- [templates-scope](forks/templates-scope.md): default pin for the skill template and meta-create-skill scaffolds, and whether the stale agent template is in scope

## Fog
- Frozen trial corpus contents per class (pages, brands, seeded defects, repair cases). Sharp once destination-and-gate settles the unit of proof and the judge.

## Off route
- xhigh and max on Sonnet 5.5. Operator 2026-09-28: "no xhigh or max, only up to high - this is important".
- Anthropic API Batch pricing. The framework's `batch:` workers are Claude Code forks, not the Batch API.
- Opus 5.5 fast mode. Not part of the request.
- Re-deriving efforts for skills that stay on Opus. The 2026-09-23 table stands for them.

## Territory findings
Merged peer map with attribution: [slots/map-merged.md](slots/map-merged.md). Independent maps: slots/map-A.md, slots/map-B.md, slots/map-B-addendum.md, slots/map-C.md. Rebuttals: slots/map-rebuttal-B.md, slots/map-rebuttal-C.md. Operator source (claude.dev blog, 2026-09-28): slots/source-blog-merged.md.
