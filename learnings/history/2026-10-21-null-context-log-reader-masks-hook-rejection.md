# Null-context log reader masks the completion hook's rejection

## Case

Tamdoma/tamdoma-framework#341, chart issues/chart/review-gate-log. `verify-rendered-review.ts` wrote a JSON-only gate log. `batch-lane.ts repair` parsed it with `parseLogFacts(content, null)` and accepted it, so the repair lane worked. The completion hook parsed the same file with the dispatch context, got `skill: ""` from `convertJsonLog` and recorded LOG_FACTS_UNRESOLVED on every gate run, so advance-phase could never close the phase.

## Evidence

- `.claude/hooks/infrastructure/log-facts.ts` convertJsonLog returns `skill: ''`; checkContext rejects it under any non-null context.
- `.claude/hooks/posttool/skill-completion.ts` reads with `contextFromHandoff`.
- `.claude/skills/_shared/scripts/batch-lane.ts` repair reads with null context.
- The skill's fixture asserted only a whole-file JSON parse of the log.

## Learning

When a script writes a log that a dispatched completion reads, prove it through the context the dispatch reader uses. A null-context read or a JSON parse proves nothing about completion.
