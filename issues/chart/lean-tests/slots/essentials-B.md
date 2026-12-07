# essentials-B (blind)

## Picks

- Q1: (a), as one table-driven walk, not 12 scripts. The driver reads each blueprint's own phase list. Each blueprint adds only a data folder: sample input and tiny recorded outputs. The precedent is 808 lines for one blueprint (`.claude/workflow/scripts/test-satellite-network-blueprint.ts`), so copies add about 10,000 lines. (b) rests on a wrong fact (F1).
- Q2: (a), with one budget: all walks under 10 s together. The scope gate is log-only for 50 lands (`issues/chart/lean-tests/forks/scoped-verify.md:58`), so (b) cannot run yet.
- Q3: (a). Scoped-verify rejected a static scan as the lock (`scoped-verify.md:60`).
- Q4: two leaves. The driver with website and satellite rows, then the other rows as data. Both are blocked by `verify-scoped-collapse` (lane lines, K3), not by `verify-scope-gate`.

## What the walk must reach

- Every blueprint: each phase resolves a skill and route, the handoff passes its schema, advance refuses a missing declared output, each checkpoint stops.
- website and landing-pages: route-bound gates run on a tiny recorded dist. Offer-slug collision is refused.
- satellite: approve, reject, per-site halt, partial deploy recovery (precedent `:729-735`). No purchase call.
- seo audits and data-led PR: missing credentials refuse, the spend gate stops, the report is written from a recorded pull.
- pitch and strategy: the walk ends with the recorded deliverable accepted.

## Facts

- F1 `recording-replay.ts` replays recorded Wrangler answers only (`.claude/skills/_shared/scripts/recording-replay.ts:1-6`). It replays no walk.
- F2 The precedent is on the on-demand list (`.claude/hooks/tests/verify-on-demand.txt:103`), so no merge runs it and O1 would delete it.
- F3 K1 does not block a new heavy test today: `verify-scoped-collapse` is in plan.synthesis (`issues/open/lean-tests/test-trim/verify-scoped-collapse/state.yaml:2`).
- F4 Recordings to reuse exist under `.claude/hooks/tests/fixtures/`: `client-voice-spine`, `ia-spine`, `backlink-audit-spine`, `technical-seo-crawl`, `csp-spine`, `schema-spine`.
- F5 Five tests already check blueprint structure (`.claude/hooks/tests/blueprint-resolution.test.ts` and four siblings).
