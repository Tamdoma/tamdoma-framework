# Destination and evidence gate

## Question
Q1 · How are two models recorded: per-skill `{ model, effort, basis }` in the existing oracle with Opus 5.5 as the default, or a global flip?
Q2 · What is the unit of proof: every skill and every route it runs, or one representative per class?
Q3 · Who judges quality in the paired check: a blind thinking agent plus mechanical gates, or an operator blind read for copy and design?
Q4 · Where do the paired trials run: inside implementation leaves that flip a pin only when its record passes, or inside this chart before handoff?
Q5 · What promotes a skill: quality holds alone, or quality holds and measured cost or time per accepted result is lower?

### Carries
- Operator 2026-09-28 (verbatim): "basically, any part that can be given to Sonnet 5.5 with different efforts (no xhigh or max, only up to high - this is important) without quality loss."
- Operator 2026-09-28 (verbatim): "I also think it can help with design, but not necessarily all design, so look into it."
- W4-A (issues/closed/opus-effort-tiers/chart/forks/effort-table.md:29): "paired side-by-side check (effective effort recorded, repeated trials, fixed criteria, blind judge for design/copy, time and tokens) before any low assignment ships and before any later change."
- Precedent: the operator granted W4-A "ship now, checked along the way" exceptions three times on 2026-09-23 (W3 high list, S-A, W2-A correction 3a).
- Prior destination (issues/closed/opus-effort-tiers/chart/CHART.md:4): "All skills on `claude-opus-5-5`". Reopened by this intake.
- Related forks: skill-table.md, batch-pool.md, runtime-proof.md.

## Findings
- G1 per-skill oracle with Opus default (A,B,C). Global flip rejected: Opus is "clearly stronger at complex, open-ended work requiring sustained judgment" (anthropic.com/claude-sonnet-5-5, read 2026-09-28).
- `contracts-verify.ts:338-345` holds `EFFORT_ORACLE` with effort and basis only, `:340` `EXPECTED_MODEL`. The `paired_check` basis exists, but `:462` only checks the record exists and is non-empty (B).
- G2 unit of proof: per class (A) vs per skill and route (B,C). B addendum D7: "Better averages cannot cancel a worse page family or route."
- Judge: blind thinking judge for copy and design, mechanical gates for contracts (A,B,C). C limits the operator blind read to writing. B wants corpus size and confidence agreed before results.
- Cost: C found first-hand reports where Opus 5.5 low or high beat Sonnet on cost per task (news.ycombinator.com/item?id=49881850). B wanted a minimum saving threshold set by the operator. Cache reads cost the same on both models (platform.claude.com/docs/en/about-claude/pricing).
- Rebuttal B (slots/map-rebuttal-B.md): R-B1 the "under 50%" saving is not a ceiling, since output volume and repairs move it both ways. R-B3 effort labels and defaults do not compare across models, and Claude Code defaults to medium, not the API's high. R-B8 one live dispatch is a smoke test, and promotion needs evidence per changed path and slot pair. R-B9 subscription accounting is unknown.
- Rebuttal C (slots/map-rebuttal-C.md): X3 Anthropic's only Opus-parity claim is Sonnet at max, which is out of scope, so judgment skills have no vendor evidence of parity at any allowed effort. X4 writing workers start at high because low and medium may stop to check in with no operator present. X6, X7, X10 script-gated lifecycle, deploy and arch wrappers go low, shown by identical exit codes and logs on replay. X8, X9, X14, X15 C withdraws earlier tags (workers-deploy, resume-state to medium, design-system and compositions to medium). X11, X12, X13 keep Opus.
- Operator source 2026-09-28 (slots/source-blog-merged.md): "Sonnet 5.5 fits best when the task has a clear spec and a way to check the result." The only cost saving stated is against Sonnet 5. Q1, Q2, Q4, Q5 recommendations unchanged (A,B,C). Q3 split: agent judge plus gates (A), operator blind read for copy and design (B), gates where they exist and operator blind read for copy and mockup rows (C).

## Taken
