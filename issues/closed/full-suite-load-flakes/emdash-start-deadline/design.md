# Design: emdash-start-deadline

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, copy in issues/chart/full-suite-load-flakes/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### Operator rule carried from merge-gate (issues/chart/merge-gate/forks/load-flakes.md, Taken 2026-10-10, operator)

"Foreclosed: retries, capacity limits, a global timeout raise, a file-level deadline text check." Proof rule 5a there: a repair is proven by the failure reproduced, then passing, or the failing code path removed plus a test showing the replacement gives the same results.

### Split (issues/chart/full-suite-load-flakes/CHART.md)

A's pick under full autopilot, 2026-11-19, not operator words: four independent leaves under one issue, no blocked-by, by signpost 5a. The foundation-split case is excluded: owned by issues/open/phase-stamp-race/phase-stamp-fixtures.

### astro-readiness (issues/chart/full-suite-load-flakes/forks/astro-readiness.md)

A's pick under full autopilot (not operator words), 2026-11-19: 1a with the final-check corrections. `startLocalEmDash` (kit file and its byte-identical test-site copy) starts the Astro dev child itself through `bunx astro dev` with `ASTRO_DEV_BACKGROUND=1`, its output to `.astro/dev.log`. It stops an existing server first as today, resolves when the origin accepts a connection, and rejects on child exit or on a caller-given deadline. On rejection it stops the child, removes `.emdash/wrangler.local.jsonc` and names the command, project path, origin, exit code or deadline, and `.astro/dev.log`. `astro dev stop` and `status` keep working on the started server. Open for the plan: the deadline default for callers that pass none and its named source. Proof: the slow-config fixture (P1 shape) under an agent env var rejects at base with Astro's 30 s message and resolves at head.
Reason: removes Astro's fixed 30 s cap, the wrong state, in the launcher that chose `--background` (signpost 3a); keeps every behavior local-dev.test.ts asserts; P1 and P2 observed.
Rejected: 1b (retries foreclosed 2026-10-10, fails when two starts pass 30 s); 1c (does not warm, breaks the replace case, C).
Standing dissent: none. Readiness by origin connection (C) over Astro's lock (A's first draft); B accepted.
Peer check: the corrections came from both peers' final checks verbatim; their re-check rides the leaf review.

#### Taken (correction, 2026-11-19, leaf review)

A's correction under full autopilot (not operator words), from B E2/E3: the deadline is an optional launcher input, so no caller changes; a caller that passes none gets a default sized from a measured cold start of the emdash-kit fixture under `CPUQuota=15%` (the operator's 2026-10-10 sizing rule for deadlines), recorded in the leaf report, never no deadline. `astro dev logs` is not promised (C, P2 limits).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:

- Red-first through real Astro, never a PATH stub (`bunx` prefers the project's `node_modules/.bin`, and a stub has no 30 s cap). The slow-config shape was observed at charting: fork astro-readiness Proofs P1 (base cap) and P2 (direct child past 30 s with status and stop).
- The run sets an agent env var because Astro re-enters its background path when it detects an agent and `ASTRO_DEV_BACKGROUND` is unset.
- No retry (foreclosed 2026-10-10).

## Leaf architecture

- Owned: `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` (`startLocalEmDash`, its returned `stop`), the test-site copy (re-synced byte-identical), tests under `.claude/skills/dev-build-astro/test/emdash-kit/`.
- Facts (astro 7.3.3, read 2026-11-19): `cli/server.js` `background()` waits `3e4` ms for the child's lock and SIGTERMs it after; `cli/dev/index.js` `dev()` enters background mode when `--background` is passed or an agent is detected and `ASTRO_DEV_BACKGROUND` is unset; the lock records `background: !!process.env.ASTRO_DEV_BACKGROUND`, and `astro dev logs` refuses a non-background lock; with the env var set, Astro wrote its lock at `.astro/dev.json` and `astro dev status`/`stop` worked (P2).
- Consumers of the changed state: the 32 `startLocalEmDash(` call sites under `.claude`: tests, helpers (`helpers/offer-hub.ts` `launchHub`, `helpers/content-fixture.ts` `setupContentFixture`) and shipped scripts `dev-build-emdash/scripts/{crawl-compare,export,fill-local,gate-script-execution,spine}.ts`. None changes: the deadline is an optional input. [B E2]
- Deadline default (A's correction 2026-11-19 from leaf review, B E3): sized from a measured cold start of the emdash-kit fixture under `systemd-run --user --scope -p CPUQuota=15%`, the same sizing rule the operator set for test deadlines on 2026-10-10; the measured duration and the chosen value are recorded in the report. A caller that passes none gets that default, never no deadline.
- Guard (C 2): `fixture-dispose.test.ts` reads `local-dev.test.ts` and expects exactly three `fixture()` cases and no `afterAll`/`afterEach`; the new slow-config cases go in a separate file under the emdash-kit test directory.
- Exclusion (C 3): `astro dev logs` on the started server is not promised; charting proof P2 did not observe it.
- Open for the plan: how "stop an existing server first" is done without `--background --force` (for example `bunx astro dev stop` when Astro's lock names a live server), keeping the replace case green.
- Earlier decision this changes: issues/chart/server-wait (2026-10-27, A's autopilot pick) kept `--background` and recorded the 30 s path as a stated limit. This chart removes that limit; the other server-wait behaviors stay.
