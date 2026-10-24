# Implementation report: refused-handback-terminal

Serial-solo run (one unit, implemented by A). Base `5ccdda904`, head `323c31c14`.

## Changed files

- `.claude/hooks/infrastructure/effort-evidence.ts` — `offerSignal` takes `priorHandbackCallIds: Set<string>`; its `user` branch now returns `not-offered` when the entry's `toolUseResult.success === false` and its `tool_use_id` names a prior own `SubagentHandback` call (structured field only, never message wording). `resolveHandbackOffer` collects own `SubagentHandback` tool_use ids under the attribution guard and passes the set. Latest-signal-wins loop unchanged, so a later advert or call re-offers.
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — three refusal criterion tests + `refusalPair`/`refusalVariant` helpers (committed first, red-first, `Test-Change` trailer).
- `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-refusal.jsonl` — new: lines 151-152 copied verbatim from `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b689b695-5ee7-422b-bbeb-ff7594f7056d/subagents/agent-a73419208ec8e4b07.jsonl` (Claude Code session b689b695, 2026-10-06). No hand edits.

## Commits

- `5433359fa` test(refused-handback-terminal): failing criterion tests (red first)
- `323c31c14` fix(refused-handback-terminal): a refused SubagentHandback resolves not-offered

## Refresh

`origin/main` == `AKROGON_BASE` (`5ccdda904`); branch already current, no rebase needed.

## Commands run and proof results

| Command | Head | Result | Log |
|---|---|---|---|
| `bun run hooks:typecheck` | 323c31c14 | clean (exit 0) | stdout |
| `bun test -t "recorded refused SubagentHandback" ./.claude/hooks/tests/fork-terminal-stop.test.ts` (criterion 1) | base `5433359fa` | **red**: `the refused call resolves not-offered: the stop is terminal` expected `"terminal"` received `"suspended"` | `check c1-refusal-terminal: 1 implementation/check-c1-refusal-terminal-1792570597391-2269098.log` |
| same (criterion 1) | 323c31c14 | green (1 pass) | `check c1-refusal-terminal: 0 implementation/check-c1-refusal-terminal-1792570901121-2290870.log` |
| `bun test -t "later advert or call re-offers" ...` (criterion 2) | base `5433359fa` | **red**: `the recorded refusal resolves not-offered` expected `"not-offered"` received `"offered"` | `check c2-reoffer: 1 implementation/check-c2-reoffer-1792570633939-2270940.log` |
| same (criterion 2) | 323c31c14 | green (1 pass, delta + call variants) | `check c2-reoffer: 0 implementation/check-c2-reoffer-1792570901126-2290872.log` |
| `bun test -t "unrelated refused\|offer signal alone" ...` (criterion 3) | 323c31c14 | green (2 pass: existing `tool_use:` case + new unrelated-refusal boundary) | `check c3-still-held: 0 implementation/check-c3-still-held-1792570908768-2291046.log` |
| `bun test --isolate` effort-evidence + recheck consumers (5 files) | 323c31c14 | 116 pass 0 fail | stdout |
| `bun test --isolate` lifecycle consumers: subagent-stop-handler, subagent-stop-completion, checkpoint-skip, foundation-split-acceptance, phase-advance-replays, promotion-recheck | 323c31c14 | 104 pass 0 fail | stdout |
| `akrogon verify` (configured `cheap` on fresh checkout) | 323c31c14 | green | `verify cheap: 0 implementation/check-cheap-1792570939823-2292341.log` |

## Criterion mapping

1. **Recorded refusal resolves `not-offered`, stop terminal through real stop handling** — new test drives `handleSubagentStop` on the verbatim fixture; asserts `pending_skill_stops[...].rule_outcome === 'terminal'` and the ledger's frozen `offer.state === 'not-offered'`. Red at base (suspended/missing-handback), green at head.
2. **Later own advert or call re-offers** — verbatim pair + appended `deferred_tools_delta` and + appended `SubagentHandback` tool_use both resolve `offered` and hold `suspended`/`missing-handback`; pair-only `resolveHandbackOffer` assertion is the red-at-base check.
3. **Offered, no refusal, no handback still held** — existing `tool_use:` case in `each offer signal alone...` plus new unrelated-refusal boundary case (refused `Bash` result never withdraws the offer).

## Notes

- One earlier red appeared running five hook test files in one process without `--isolate`; all files green under `--isolate` (the repo's selftest flag) and individually, on base and head alike. Judged unrelated to the diff (cross-file state pollution).
- Limitation (recorded in plan): only structured `toolUseResult.success` withdraws the offer; a refusal encoded solely in text content would still resolve `offered`.
- No `merge_checks` run (merge-phase only); no docs affected per plan D8.
