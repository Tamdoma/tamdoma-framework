# Evidence gate

## Question
Q1. Does the writing switch to Sonnet 5.5 ship now, only after a paired blind check on this repo's own briefs, or not at all for now?

### Carries
- W4-A (closed/opus-effort-tiers/chart/forks/effort-table.md, 2026-09-23): paired side-by-side check (effective effort recorded, repeated trials, fixed criteria, blind judge for design/copy, time and tokens) before any later pin change. Operator W3/S-A were named exceptions shipped without it.
- X1-A (closed/opus-effort-tiers/chart/forks/slot-execution.md): one slot pool; a worker on another tier needs an explicit pool decision.
- Related forks: writing-scope, batch-routing, sonnet-effort.

## Findings
- Neither consultant found a matched Sonnet 5.5 vs Opus 5.5 test on marketing or web copy. (A,B)
- Anthropic: both Sonnet 5.5 and Opus 5.5 write more clearly than the previous generation; Opus stays stronger on open-ended judgment. General-work benchmark parity does not show copy parity. (A,B)
- r/WritingWithAI blind script benchmark: Sonnet #2 behind Opus; at matched quality Sonnet max costs about twice Opus xhigh. Opened by B, author-reported, small sample, AI judges. (B)
- Operator-placed 2026-09-29, screenshot of Louis-François Bouchard (@Whats_AI, Towards AI) post, same benchmark: writing Elo, board of 2026-09-28, 99 models, 10 script tasks, 5 scripts each, blind scores from three AI judges from three labs. Opus 5.5 max 2815, Sonnet 5.5 max 2620, Fable 5.1 max 2523, Opus 5 max 2336, Sonnet 5 max 2028. "Max writes about 130k output tokens per script and takes 13 minutes. Opus 5.5 on xhigh scores about the same for half the price and a third of the time." "High thinking seems to be the sweet spot for pretty good results for much, much cheaper." No score is posted for Sonnet high or for Opus at this repo's labels. A 195 Elo gap means Opus max wins about 3 of 4 blind pairs against Sonnet max. (operator)
- r/WritingWithAI anecdotes conflict: Sonnet steadier voice in long roleplay vs Opus better dialogue with Sonnet cleaner sentences. (B)
- Noren (Sonnet 5, previous gen): clear prose, least nuanced version of the story. (A)
- Claude Code runs Sonnet 5.5 at medium by default; its levels are recalibrated from Sonnet 5. (A,B)
- No paired-check harness exists in the repo; the oracle only holds a `paired_check` record path (`contracts-verify.ts:336`). (A)
- Option space (A,B): measure in-chart as a time-boxed scratch run whose result is recorded in this fork (usable as the W4-A record); measure as a bounded evaluation leaf recording paired drafts, model/effort, repeated blind judgments, time and tokens, without reusable tooling (B6); switch now as a W3-style exception; stay on Opus.

### Rebuttal B (slots/evidence-gate-rebuttal-B.md)
B1-B7 accepted by A and applied above.

## Taken
Operator 2026-09-29: "1c | Note: we will use Sonnet 5.5 high for this. Nothing below it."

- G1-C: switch now as an operator-named exception to W4-A, checked along the way, like W3/S-A on 2026-09-23. No paired check precedes the switch.
- Reason: operator call.
- Foreclosed: in-chart paired check (1a), evaluation leaf first (1b), staying on Opus (1d).
