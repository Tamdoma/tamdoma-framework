# Brief: deploy-log-facts

## What

Add one writer beside `parseLogFacts` in `.claude/hooks/infrastructure/log-facts.ts` that renders a log with frontmatter facts: `skill`, `result`, `coverage` and `units`, and the existing text as the body. `scripts/run-network.ts` (its DONE and FAILED writes) and every write to `handoff.outputs.log_path` in `scripts/deploy-core.ts` (today plain `DONE\nLog: ...`) use it. A handoff without `work.items` writes `units: []`. A failed run writes `result: FAILED` with `coverage: complete`, per the contract's contradiction rules.

## Why

#511: network-deploy put five sites live, but the dispatch closed `blocked` with `LOG_FACTS_UNRESOLVED` because `run-network.ts` writes plain `DONE` text (`:254`, `:259`) and the log-facts contract requires frontmatter (`.claude/skills/_shared/log-facts-contract.md`). `deploy-core.ts:390,500,522,581` write the same plain text for per-site and per-pitch. No shared writer exists today, and `verify-network.ts` inlines its own frontmatter, so each script-owned log restates the format.

## Done-criteria

1. The log `run-network.ts` writes for a successful network run resolves through the dispatch-context reader (`readLogFacts` with the context `logFactsContextForLogPath` returns, which is the path skill completion uses) to `result: DONE`, `coverage: complete`, `units: []`. Before the change the same read throws `log-facts unresolved`.
2. The log `run-network.ts` writes for a failed run resolves the same way to `result: FAILED`.
3. Logs written by `deploy-core.ts` for per-site and per-pitch completion resolve the same way to `result: DONE`.
4. Every log the new writer renders parses back through `parseLogFacts` with its dispatch context to the facts it was given, and a contradictory input such as `result: PARTIAL` with `coverage: complete` is refused by the writer, not written.
