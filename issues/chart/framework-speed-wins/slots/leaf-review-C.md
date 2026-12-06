# Leaf review: framework-speed-wins (slot C)

## `forks/speed-set.md` (`## Taken`)
- `forks/speed-set.md:35-36`: misstates C's rebuttal (`slots/speed-set-rebuttal-C.md`). C deferred C2, switched to Q4(b) K2 only, and narrowed C6 to render-only — no remaining C dissent on those three.

## `deploy-settle-flake`
- `brief.md:9`: wrong line — `deploy-trim-area/implementation/report.md:785` is the initial `DUP` deletion; restoration without fix is `report.md:13` (`review-B.md:402`).
- `brief.md:14`: running `framework:verify:core` beside 20 retries spikes host load (35–45+ workers across active leaves). Use `systemd-run --user --scope -p CPUQuota=15%` (`verify-load-flakes` pattern).

## `cheap-nested-release`
- `design.md:21` & `brief.md:5,16`: splitting `release-drop.test.ts` inside `.claude/scoreboard/` breaks two invariants: (a) `test:stop-census` runs `./.claude/scoreboard/`, putting a sibling file in two lanes (`verify-area-collapse` criterion 1); (b) `release-build.ts:72-78` (`dropScoreboardRefs`) strips only `test:stop-census` from `verify:cheap`, leaving a new `verify:core` scoreboard member dangling in consumer releases. Move the split test outside `.claude/scoreboard/` or extend `dropScoreboardRefs` (and verify consumer `verify:core` in criterion 4).
- Missing blocker: `verify-lane-ledger` (`issues/open/verify-input-cache/verify-lane-ledger`) — an unmapped core member gets caveat `unmapped` and V3 never skips it.

## `heavy-rejects-timing`
- `design.md:21`: `bun test <file> -t <title>` lacks `./` (`LESSONS.md:53,130` — hidden `.claude/` paths pass 0 tests); require `./<file>` + nonzero pass count (`LESSONS.md:5`).
- `design.md:22`: `try { await p; throw new Error(...) } catch (e)` catches its own sentinel; capture `e` and assert outside `try/catch`.
- Missing `blocked-by`: `emdash-shared-setup` (owns `dev-build-emdash/test/`), `verify-area-lanes`, `emdash-trim-area`, `satellite-chain-trim-area`, `satellite-render-trim-area`, `satellite-plan-trim-area`.

## `satellite-render-pool`
- `brief.md:15` vs `design.md:23`: contradictory halt semantics — `brief.md:15` forbids post-halt ledger writes (`render-sites.ts:976` `break`), while `design.md:23` records finished in-flight sites. Buffer receipts and skip ledger writes after the first failure in `config.sites` order.
- `brief.md:5,13,16`: `bun test` sets `NODE_ENV=test`, not `AKROGON_RUN`; specify precedence (`TAMDOMA_SITE_CONCURRENCY` > `AKROGON_RUN`/`NODE_ENV=test` default `1` > default `3`) so criterion 1's width-3 run works while tests stay 1.
