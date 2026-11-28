# Repair brief F3 — id comparison before validation in parseSidecarFacts

## Goal
`.claude/hooks/infrastructure/log-facts.ts` `parseSidecarFacts` runs `validateFactsMapping` BEFORE the handoff-id comparison. When a retry happens under a different gate (different skill AND different handoff id — e.g. content-verify-gate-1 log retried by network-review-verify-gate-2), the skill contradiction inside validation preempts the id comparison, and the refusal names only the two skills, never either handoff id. The brief criterion requires every wrong-handoff read to refuse naming both ids. Reproduction red test already exists and fails: `.claude/hooks/tests/log-facts.test.ts` "a mismatched sidecar names both ids even when the dispatch skill differs".

## Scope
- Edit ONLY `.claude/hooks/infrastructure/log-facts.ts` `parseSidecarFacts` (around lines 239-244): perform the handoff-id comparison right after the schema error check (after `errors.length` throw) and BEFORE `validateFactsMapping`. When `facts[FACT_KEY_HANDOFF_ID]` is a non-empty string, the context is non-null, and it differs from `context.handoff_id`, throw the existing id-mismatch UnresolvedLogFacts (`handoff_id is "<sidecar>" but the dispatch is "<context>"` — the exact message already used below). The existing comparison inside the `validation.ok` branch then becomes redundant — remove it or leave it unreachable, whichever is cleaner; the ordering is the fix. Edge: the comparison must fire even when other facts contradict the dispatch (that is the whole point). When both ids are the same string but the skill differs, the skill refusal must still fire from validation, unchanged.
- No other file. Do not edit the test.

## Red proof
`timeout 100 bun test --isolate ./.claude/hooks/tests/log-facts.test.ts -t "even when the dispatch skill differs"` fails: the refusal is `skill is "dev-cf-pages-deploy" but the dispatched skill is "test-audit-satellite-network"` with neither id. Evidence: implementation/check-checkfix-repro-red-1795656394770-2676310.log

## Green bar
1. The reproduction test passes.
2. Full file green: `timeout 100 bun test --isolate ./.claude/hooks/tests/log-facts.test.ts` — 49 pass, including the pre-existing tests "mismatched id refusal names both ids", skill-contradiction cases, malformed sidecar cases.
3. `bun run hooks:typecheck` green.

## Rules
- Workers never edit tests. No `git stash`. One commit at the end.
- If the test is wrong, return mismatch instead.

## Report
Write `implementation/worker-f3-report.md` under the leaf folder `/home/ivan/Work/infra/tamdoma/framework/issues/open/script-outcome-home/script-outcome-sidecar/` with: what changed, exact diff hunks, test results, commit hash.
