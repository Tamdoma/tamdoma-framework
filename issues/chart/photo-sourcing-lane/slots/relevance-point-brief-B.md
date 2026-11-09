# Fork-notes brief: relevance-point (slot B)

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane
Repo: /home/ivan/Work/infra/tamdoma/framework (registered key `framework`)

## Task

Write independent blind notes for the fork question below. This is your own position, not a review of anyone else's.

Note definition: /home/ivan/.claude/skills/chart-issues/assets/questions.md, section `## Blind peer exchange`, the paragraph beginning "For the opening map" (five parts per question: pick with reason and cost; each rejected option with reason; evidence with tier, source and date; pitfalls with what removes each; any question you would ask that the fork does not ask). Research tiers: same file, section `## Research`.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable, and the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges. You still choose your own evidence and may locate other needed sections under the same rule. Repository source code under study is the subject of the work and may be read in full.

## Permitted context

- Intake (verbatim #576 and operator note): /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/INTAKE.md
- Fork question and carries: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/forks/relevance-point.md
- Related fork (not yet taken, answered after this one): /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/forks/generation-lane.md
- Session signposts (locks; A's picks under full autopilot): /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/forks/signposts.md. Binding here: 1a the named owner enforces the rule; 2a smallest change that removes the reported failure, the relevance check goes before and separate from any producer; 3a charting proofs free only, no recurring paid spend in normal runs unless opted in per run, no shared cross-repo state; 5a remove the failure class at its source; 6a a check whose failure ships silent wrong output halts with a named fix, no waiver flags.
- Opening map, sections `## photo-sourcing-lane (#576)` and `## Systemic classes (A,B)`: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ended-child-launches/slots/map-merged.md
- Live surfaces: `.claude/skills/dev-render-satellite/` (scripts/photo-gate.ts, subroutines/phases/photo-gate.md, test/photo-gate.test.ts), `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `.claude/skills/_shared/libraries/satellite-site-capture.ts`, `.claude/skills/test-rendered-satellite-batch/`, and the satellite-network-v2 blueprint phases around `network-photo-gate`.

## Question

Where and how is each placed photo judged against its page topic, and how does that judgment stay fresh?

Consider at least: (a) the judging point: at placement (photo-gate lane, before `done` is accepted), in rendered review, or both, and which covers every placed photo rather than a sample; (b) who judges (a model reading the image bytes; no deterministic check can judge semantic fit) and how its verdict is recorded so a script can require it (per file, bound to a content hash of the image bytes and to the page inputs that define the topic); (c) how canned `--placements` and `keep` stop bypassing the judgment; (d) what "on topic" means per page kind (treatment pages vs home/location/landmark pages), so legitimate setting photos pass; (e) how an off-topic verdict routes through the existing photo finding and `PHOTO_REPAIR_REQUIRED` path instead of a new repair machine; (f) freshness: what invalidates a recorded verdict (image bytes changed, page topic inputs changed, rule version changed) and what the script checks; (g) what a deterministic test can prove (coverage, binding, invalidation, routing) and what stays unproven (the model's catch rate), and the known-acceptable / known-unacceptable case pair at real size. Free local probes are allowed; no paid model call.

## Return

Write your notes to: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/slots/relevance-point-B.md

When the file is written, run: hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/photo-sourcing-lane/slots/relevance-point-B.md"
