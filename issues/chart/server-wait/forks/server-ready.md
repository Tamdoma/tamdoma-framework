# Server ready event

## Question

Q1. How far does the startup-poll deletion go?

Q2. Do the localhost launchers fold into the one kit launcher?

Q3. Is the end-offer route wait removed by writing the overlay before start?

Q4. Does `test:emdash-conversion` become a configured check?

### Carries

- Operator values (INTAKE, 15:05Z): remove over add, elegance, less code, works, fast and cheap.
- Operator rule 2026-09-18 (akrogon): no hidden clocks, polls or watchdogs.
- Lock: `../bun-test-isolation/` owns `--isolate` and launch-sequence globals.

## Findings

Maps: [A](../slots/map-A.md), [B](../slots/map-B.md), [C](../slots/map-C.md). Merged: [slots/map-merged.md](../slots/map-merged.md). Rebuttals: [B](../slots/map-rebuttal-B.md), [C](../slots/map-rebuttal-C.md).

- (A,B,C) `startLocalEmDash` does not await `astro dev --background`; Astro 7.3.3 `cli/server.js` `background` exits only after the ready lock is written, 1 on child death or 30 s. better-than-training, read 2026-10-27.
- (C) Measured startup in fixture logs: 2.6 s to 3.8 s. better-than-training, 2026-10-27.
- (B) Astro polls its own lock every 200 ms inside that bound: the wait lives in the component that knows, not in our code.
- (C) Merge verify takes about 20 min today (`issues/verify-runs.jsonl`).

## Taken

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

## Taken (correction, 2026-10-27, leaf review)

A's autopilot pick after leaf reviews ([B](../slots/leaf-review-B.md), [C](../slots/leaf-review-C.md)):

- The two Playwright specs' Node shim of `Bun` (`globalThis.Bun ??= { write, spawn, spawnSync }` in `dev-build-astro/test/emdash-kit/e2e.spec.ts` and `dev-build-emdash/test/e2e.spec.ts`) gains `exited`, a promise of the child's exit code from its `exit` event, so the awaited launcher works under Node. (C)
- `dev-build-emdash/test/e2e.spec.ts`'s `pollUntil` in the `emdash-conversion e2e` beforeAll checks status and page content; it stays. Only the kit e2e spec's startup `pollUntil(origin, () => true)` is deleted. (B)
- The failing-start proof uses a fixture whose failure kills the Astro child (Astro prints "process exited before becoming ready"); the plan confirms the path with one run before writing the proof. (C)
- The scratch-root removal in `launchHub` and `setupContentFixture` is a binding structural requirement, not a done-criterion (no test seam is added). (C)
- Changed files outside the `skills:typecheck` file list get one `tsc --noEmit` run with the same flags, recorded in the report; e2e specs are validated through their Playwright package scripts. (B,C)
- The 7.3.3 pins are exact: `dev-build-astro/kit/emdash/pattern-package.emdash.json` and `dev-build-astro/test/emdash-kit/site/package.json`. (B,C)
