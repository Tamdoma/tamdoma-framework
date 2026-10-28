# Design: launcher-ready

## Binding decisions, verbatim

### Server ready event (`issues/chart/server-wait/forks/server-ready.md`, `## Taken`)

2026-10-27, A's autopilot pick (not operator words): `1a 2a 3a 4b`.

Reason: one cause (the launcher returns before the server listens) gets one fix in the component that knows; about 230 lines of copied clocks go; matches remove over add, no polls, fast and cheap.

Binding final shape ([slots/final-shape.md](../slots/final-shape.md); checks: [B1](../slots/server-ready-final-check-B.md), [C1](../slots/server-ready-final-check-C.md), [B2](../slots/server-ready-final-check2-B.md), [C2](../slots/server-ready-final-check2-C.md)):

1. Launcher: `startLocalEmDash` (`.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`) awaits its `bunx astro dev --background` process and returns its handle only on exit 0. On non-zero it first removes the `.emdash/wrangler.local.jsonc` it wrote, then throws with the command, project path, origin, exit code and the Astro log path (`<project>/.astro/dev.log`). [B RB2] [check B, check C 1] Fixture owners that create a scratch root, `helpers/offer-hub.ts` `launchHub` and `helpers/content-fixture.ts` `setupContentFixture`, wrap the launcher call so a rejected start removes that root and rethrows the original error; no server stop is issued: on child death Astro exits 1 after the child is gone; on Astro's 30 s timeout it sends SIGTERM, removes the lock and exits 1 without awaiting the child, so the child may still be exiting. Root removal is forced and recursive so a late write cannot fail it, and the timeout path is a stated limit, not a done-criterion. [check B, check C 1] [check2 B: stated limit, B dissent]
2. Deletion: every startup wait that follows a launcher call is removed with its constants: `pollOrigin` in `test/route-fidelity.test.ts`, `import.test.ts`, `client-acceptance.test.ts`, `fill-local.test.ts`, `crawl-compare.test.ts`, `helpers/content-fixture.ts`, `helpers/offer-hub.ts` (its catch moves to wrap the launcher call, keeping only the root removal); `pollOrigin` in `scripts/fill-local.ts`, `export.ts`, `crawl-compare.ts`, `spine.ts`; `waitForOrigin` in `scripts/gate-script-execution.ts`; the inline loops in `test/live/fresh-bringup-live.ts`, `launch-recovery-live.ts`, `cache-proof-live.ts`; `waitReady` calls after `startLocalEmDash` in `admin-emdash-fleet/test/live-probe.ts`; the startup `pollUntil(origin, () => true)` call in `dev-build-astro/test/emdash-kit/e2e.spec.ts` and `dev-build-emdash/test/e2e.spec.ts`. [C] Kept: `client-acceptance.test.ts` `pollPageContains`, `offer-hub-publish.ts` `waitForRestart`, other `pollUntil` uses.
3. One launcher: `startLocalEmDash` and `renderLocalWranglerConfig` take an optional host value defaulting to `127.0.0.1` (only the two localhost callers pass `localhost`, for the WebAuthn RP ID), so every existing `{ localId, port }` call stays valid, and derives `SITE`, the `EMDASH_SITE_URL` process env entry and the wrangler `vars.EMDASH_SITE_URL` from that one origin in every case [check C 2] [check2 C] both `startLocalhostEmDash` copies are deleted and their callers use the kit launcher; the kit test-site copy `dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` is re-synced from the kit file.
4. End offer: `helpers/offer-hub-end.ts` `startEndHub` writes its variant and two legal pages after the prepare step and before `launchHub`, through the existing prepare/launch seam; then fetches each added route once and asserts 200 with response diagnostics; `waitFor200` and its constants are deleted; the `captureSite` first-visit pass stays. [B, C]
5. A4: no configuration change in this chart. After this chart's leaf and `bun-test-isolation` land, one isolated run of `test:emdash-conversion` is measured and the six per-file base reds are resolved or routed before any gate placement is decided. [B RB1, C]
6. Not touched: `--isolate`, `launch-sequence.test.ts` globals (owned by `bun-test-isolation`).

Rejected: narrowing each catch to connection refused (keeps 16 clocks); one shared wait helper (a poll on top of an existing event); patching each localhost copy (drift stays); keeping `waitFor200` (a clock and a hot-update race); adding the suite to the merge gate now (8.5 min per merge, six files red at base).

Standing consultant dissent: B holds that the Astro timeout path should be validated by the leaf rather than stated as a limit (check2 B).

### Correction (same fork, `## Taken (correction, 2026-10-27, leaf review)`)


- The two Playwright specs' Node shim of `Bun` (`globalThis.Bun ??= { write, spawn, spawnSync }` in `dev-build-astro/test/emdash-kit/e2e.spec.ts` and `dev-build-emdash/test/e2e.spec.ts`) gains `exited`, a promise of the child's exit code from its `exit` event, so the awaited launcher works under Node. (C)
- `dev-build-emdash/test/e2e.spec.ts`'s `pollUntil` in the `emdash-conversion e2e` beforeAll checks status and page content; it stays. Only the kit e2e spec's startup `pollUntil(origin, () => true)` is deleted. (B)
- The failing-start proof uses a fixture whose failure kills the Astro child (Astro prints "process exited before becoming ready"); the plan confirms the path with one run before writing the proof. (C)
- The scratch-root removal in `launchHub` and `setupContentFixture` is a binding structural requirement, not a done-criterion (no test seam is added). (C)
- Changed files outside the `skills:typecheck` file list get one `tsc --noEmit` run with the same flags, recorded in the report; e2e specs are validated through their Playwright package scripts. (B,C)
- The 7.3.3 pins are exact: `dev-build-astro/kit/emdash/pattern-package.emdash.json` and `dev-build-astro/test/emdash-kit/site/package.json`. (B,C)

### Locks carried

- Operator values (INTAKE, 2026-10-27T15:05Z): remove code over adding it, elegance first, less code than today, must work, fast and cheap.
- Operator rule (akrogon, 2026-09-18): no hidden clocks, polls or watchdogs. This leaf adds none and removes 16.
- Chart `issues/chart/bun-test-isolation/` (open, other door) owns `--isolate` in package.json scripts and the globals in `launch-sequence.test.ts`. Excluded here.

### Excluded

- A4, making `test:emdash-conversion` a configured check: deferred (CHART.md `## Off route`). No change to `issues/config.yaml` or `package.json` gate scripts.
- Executing `test/live/*` or `admin-emdash-fleet/test/live-probe.ts`: they deploy remotely; their change is deletion, proven by typecheck.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. Interpretation for this leaf:

- Proof is the cheapest test at the real boundary: a real `astro dev --background` start of a real converted fixture, through the existing server tests and fixtures under `.claude/skills/dev-build-emdash/test/` and `.claude/skills/dev-build-astro/test/emdash-kit/`. No new runner, no fake launcher.
- Criterion 2 uses one real failing fixture whose failure kills the Astro child, confirmed by one run first, not a stubbed spawn; the stated timeout-path limit is not tested.
- Validation commands, recorded in the report: each changed server test file run alone with `bun test --isolate <file>` (a file already red on the base commit for a cause outside the diff is named with its base result); the e2e specs through `test:e2e:emdash-kit` and `test:e2e:emdash-conversion`; one `tsc --noEmit` with the `skills:typecheck` flags over changed files absent from its list (`scripts/spine.ts`, `scripts/gate-script-execution.ts`, the three `test/live/*.ts`, `admin-emdash-fleet/test/live-probe.ts`).
- A deliberate break turns the new proof red: restoring the unawaited spawn makes criterion 1's immediate request fail.
- Criterion 3 is shown by a source search and the diff stat in the report, not by a test that keeps a hand-copied list of files.
- No vanity tests; existing status and body assertions in callers stay.

## Leaf architecture

Owned surfaces:

- Launcher: `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts` `startLocalEmDash`, `renderLocalWranglerConfig` (optional host, default `127.0.0.1`); copy `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts` re-synced.
- Startup waits deleted, with their constants, under `.claude/skills/dev-build-emdash/`: `test/route-fidelity.test.ts`, `test/import.test.ts`, `test/client-acceptance.test.ts` (also its `startLocalhostEmDash`), `test/fill-local.test.ts`, `test/crawl-compare.test.ts`, `test/helpers/content-fixture.ts`, `test/helpers/offer-hub.ts`, `test/helpers/offer-hub-end.ts` (`waitFor200`), `scripts/fill-local.ts`, `scripts/export.ts`, `scripts/crawl-compare.ts`, `scripts/spine.ts` (also its `startLocalhostEmDash`), `scripts/gate-script-execution.ts` (`waitForOrigin`), `test/live/fresh-bringup-live.ts`, `test/live/launch-recovery-live.ts`, `test/live/cache-proof-live.ts`, `test/e2e.spec.ts` (Node `Bun` shim gains `exited`; its content `pollUntil` stays); `.claude/skills/admin-emdash-fleet/test/live-probe.ts` (startup `waitReady` calls); `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` (startup `pollUntil` call deleted; Node `Bun` shim gains `exited`).
- Kept: `client-acceptance.test.ts` `pollPageContains`, `helpers/offer-hub-publish.ts` `waitForRestart`, other `pollUntil` uses, the `captureSite` first-visit pass in `offer-hub-end.ts`.

States the change alters and their consumers:

- The launcher now resolves later (after listen) and can reject. Consumers: every caller above. Callers that hold cleanup in a `try`/`finally` after the launch keep it; `launchHub` and `setupContentFixture` wrap the launch itself for root removal (binding item 1). Open for the plan: any other caller whose cleanup sits after the launch line.
- `renderLocalWranglerConfig` gains an optional host. Consumers: the kit launcher, `dev-build-astro/test/emdash-kit/local-dev.test.ts`, `admin-emdash-fleet/test/live-probe.ts` (both pass `{ localId, port }` and stay unchanged).
- The kit launcher is copied into consumer projects (`local-dev.ts` header). Open for the plan: whether any kit installer or fingerprint test pins the launcher's text and needs its expected value updated.
- End offer: overlay files written between the prepare step and `launchHub` (binding item 4). Open for the plan: the exact seam (exported prepare and launch pair from `offer-hub.ts`, or a parameter of `startHub`), choosing the one that adds fewer lines.
- `launch-sequence.test.ts` stubs `Bun.spawn` with `exited: Promise.resolve(0)`; an awaited launcher returns at once under that stub. No change there (owned by `bun-test-isolation`).

Dependencies: none. Astro is pinned exactly `7.3.3` in `dev-build-astro/kit/emdash/pattern-package.emdash.json` and `dev-build-astro/test/emdash-kit/site/package.json`; `--background` and its ready lock are the 7.3.3 behavior read in `node_modules/astro/dist/cli/server.js` `background`. A consumer on another Astro major is outside this proof.
