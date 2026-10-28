# Rebuttal C: server-wait

Two items. Everything else in map-merged.md matches what I read.

## 1. Q3: I change my pick from 3b to 3a

My map kept `waitFor200` because it waits for a different event (Vite compiling a route after a file write). B's 3a removes the file-write-into-a-running-server step itself, so there is no event left to wait for: with the overlay files on disk before `astro dev` starts, the routes exist at listen time and the first fetch compiles on demand and returns 200 or fails at once. That deletes the poll and its constants and removes the hot-update race, which is more than my pick does with less code. It fits the operator's values (operator, INTAKE 15:05Z) and the no-polls rule (operator, 2026-09-18) better than keeping a route poll.

Two conditions, from what I read in `helpers/offer-hub.ts` and `helpers/offer-hub-end.ts` on 2026-10-27 (practitioner):
- The overlay must be written after prepare (write-profile, build-seed, fill-local, which starts and stops its own server) and before `launchHub`. `offer-hub.ts` already has that seam: `launchHub(prepared, localId)` runs after the prepare step. `startEndHub` needs a way in between (an exported prepare and launch pair, or a hook argument), not a new helper.
- The `captureSite` first-visit pass in `startEndHub` stays. Its reason (a cold Vite server serves different assets on the first browser visit, file header of `offer-hub-end.ts`) is unchanged by moving the file writes earlier.

## 2. Q1 1a: one site missing

`admin-emdash-fleet/test/live-probe.ts` calls `startLocalEmDash` three times, each followed by `await waitReady(local.origin)` (practitioner, grep 2026-10-27). It is a startup wait after a launcher call and belongs in 1a's list. The two e2e `pollUntil(origin, () => true)` calls right after `startLocalEmDash` (`dev-build-astro/test/emdash-kit/e2e.spec.ts`, `dev-build-emdash/test/e2e.spec.ts`) are covered by "e2e `pollUntil` other uses" kept, which I read as deleting the startup use; stating it explicitly avoids a slot skipping them.
