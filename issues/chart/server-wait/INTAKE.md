# Intake: server-wait

## Scope

Destination repo: framework. Handed work from the akrogon door's analysis (2026-10-27), A1 and A4 below. A2 (test isolation) is held: the open chart `issues/chart/bun-test-isolation/` (door pane wA:pMT) owns that outcome and Tamdoma/tamdoma-framework#446. A3 was filed to akrogon as Tamdoma/akrogon#121.

## Provenance

- Operator: akrogon chart door, pane w8:pNP, 2026-10-27T15:05Z and 15:08Z

## Source: operator 2026-10-27T15:05Z

send these ideas to slot b consultant (active in your tab now) and slot c consultant (spawn claude fable 5.1 with high effort to conult), and then do these fixes on autopilot. Remember, it's always better to remove code than adds and stockpile more code on top of each other. Elegance over everything. Look at the core problem and try to find the core solution as well. The solution has to be elegant, preferably with less code than the original state, and it has to work and be fast and cheap.

## Source: operator 2026-10-27T15:08Z

also send the issue to akrogon (the one issue you told me about).
the others, you can chart out in framework

## Agent findings

The ideas the operator handed, as the door stated them (akrogon door reply, 2026-10-27):

| Fix | What it does | Effort | Payoff |
|---|---|---|---|
| **A1** | The helper retries only "server not up yet" and fails at once on any other error | 1 line | Bugs fail in seconds instead of hours |
| **A2** | A test that swaps in a fake puts the real one back after itself | small | Tests stop breaking each other |
| **A3** | A red that's also red on main gets filed as a bug automatically | medium | Stops broken tests from piling up |
| **A4** | Make this suite an official framework check | small | It runs where pi can't kill it mid-run |

Evidence behind them:

- (A) `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts` `pollOrigin`: `try { await fetch(origin + "/"); return; } catch { /* not up yet */ }` then retries every `POLL_INTERVAL_MS` (2000) until `POLL_TIMEOUT_MS`. Any error, including a stubbed fetch throwing "unexpected fetch", is treated as "server not up yet".
- (A) The same deadline loop exists in 8 places: `route-fidelity.test.ts`, `import.test.ts`, `client-acceptance.test.ts`, `fill-local.test.ts`, `crawl-compare.test.ts`, `helpers/content-fixture.ts`, `helpers/offer-hub.ts`, `helpers/offer-hub-end.ts` (all under `.claude/skills/dev-build-emdash/test/`), plus two live scripts under `test/live/`.
- (A) `launch-sequence.test.ts` replaces `Bun.spawn`, `Bun.sleep` and `globalThis.fetch` and never restores them (Tamdoma/tamdoma-framework#446, owned by chart `bun-test-isolation`). In one shared process, later server tests wait out the deadline (about 200 s each in the leaf's base log).
- (A) Leaf `config-helper-require` report: the 54 files took about 65 min in one shared process (40% after 27 min) and 8.5 min one process per file on the same base (`implementation/report.md`, `timings.jsonl` check_end 513300 ms).
- (A) `test:emdash-conversion` (`bun test ./.claude/skills/dev-build-emdash/test/`) is in neither `framework:verify:cheap` nor `framework:verify:core` (`package.json`); only `test:emdash-kit` is. Framework `checks` holds only `cheap`; `merge_checks` is `akrogon verify --attempt <id>`.
- (A) Lesson `learnings/LESSONS.md` 2026-09-26: file-scoped `bun test` runs share one process, so file order changes results.
