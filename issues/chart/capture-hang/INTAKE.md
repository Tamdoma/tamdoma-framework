# Intake: capture-hang

## Scope
A full deploy-core run completes its gate-wiring captures, or a capture rejects on an observed failure with its stage named, releasing browsers and servers, while keeping the loaded-asset guarantee. No time budget decides pass or fail. One standalone issue, completion owner for #113.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#113
- Operator: 2026-10-01 chart-issues note and split answer "1a, 2a"

## Source: Tamdoma/tamdoma-framework#113
# deploy-core gate-wiring tests hang to the 300s timeout under load, adding about 20 minutes per full suite run

Source: Tamdoma/tamdoma-framework#113
URL: https://github.com/Tamdoma/tamdoma-framework/issues/113

Unverified intake.

## Observation
During `offer-join-deploy` repair rounds on 2026-09-30, every full run of `deploy-core.test.ts` had 3 to 4 `gate wiring: <fixture> verdict loads declared additions through the join reader` tests fail by hitting their 300000 ms timeout. Each passed when rerun in isolation (a targeted run of 4 gate-wiring cases took 20.36 s).

- Run at head `741503e84`: 218 pass, 3 fail (fixtures 03, 14, 18), 1059 s total.
- Run at head `e4a452b75` (`.temp/ac13/deploy-core-ast.log`): 218 pass, 4 fail (fixtures 08, 10, 13, 18), 1358 s total.

The four timeouts account for 20 of the 23 minutes of that run, and each repair round ran the full suite plus isolated reruns. Review-B described them as "browser-crash timeouts". Machine load during earlier runs was high (178 Chrome processes seen at one point, from parallel seats and other projects).

Each gate-wiring test captures the fixture's live and candidate dist through `captureSite`, which drives headless Chromium (`test/deploy-core.test.ts` around line 5986, per-test timeout 300000).

## Location
`.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (gate-wiring loop over `test/fixtures/unchanged-output/*` with `mode: "compare"`), `scripts/libraries/unchanged-output.ts` (`captureSite`). Seen in the `offer-join-deploy` worktree.

## Reproduction
1. Run `bun --no-env-file test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` while other browser-heavy work runs on the machine.
2. A different 3 to 4 gate-wiring cases time out at 300 s each run.
3. Rerun them alone with `-t 'gate wiring: (<ids>)'`: they pass in seconds.

Seen on every full run on 2026-09-30.

## Expected behavior
Gate-wiring cases finish in seconds on a full run as they do in isolation, or fail fast with the browser error instead of waiting out 300 s.

## Urgency
Medium. Adds about 20 minutes to each full suite run and makes every akrogon repair round on this skill slower. Workaround: rerun the timed-out cases in isolation.

## Source: operator 2026-10-01
Let's chart everything that we need to chart. Use slot B conusltant (exists).

Split answer: "1a, 2a" (six charts, one per seed, the satellite size defect as a leaf under #115, browser-core-path first).

## Agent findings
- (A,B) `captureSite` (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:574-608`) has unbounded waits: response bodies `Promise.all(pending)` (`:534`), browser close in finally (`:605`). Server starts outside cleanup (`:584`). No crash handler. Two browsers per test under a 300 s budget (`test/deploy-core.test.ts:6751-6765`).
- (B) Root cause not reproduced. Trace stages before choosing a remedy. (A,B) Raising timeouts or retries hides crashes.
- (B) Browser capture was chosen to prove rendered output and loaded assets (`issues/closed/landing-multi-offer/offer-join-deploy/design.md:9,93`).
- (A,B) Independent of #115.

Territory map: chart/browser-core-path/slots/map-A.md, map-B.md, map-merged.md, map-rebuttal-B.md (all six seeds).
