# Merged map: server-wait

## Core

- (B,C) The wait loops exist because `startLocalEmDash` (`.claude/skills/dev-build-astro/kit/emdash/local-dev.ts`) spawns `bunx astro dev --background` and returns without awaiting it. Astro 7.3.3 `cli/server.js` `background` exits 0 only after the child writes `.astro/dev.json`, which `cli/dev/index.js` `dev` writes after the server listens; it exits 1 when the child dies or after 30 s. (A) verified in the installed fixture copy 2026-10-27.
- (A,B,C) So awaiting that exit is the readiness event; every startup poll after a launcher call is redundant. Narrowing the catch (door's first A1 idea) keeps eight clocks; rejected by (A,B,C).

## Q1 · How far the deletion goes

- 1a (C) every startup wait that follows a launcher call: 7 test `pollOrigin` copies, `scripts/fill-local.ts`, `export.ts`, `crawl-compare.ts`, `spine.ts` `pollOrigin`, `scripts/gate-script-execution.ts` `waitForOrigin`, three `test/live/*` inline loops; about 230 lines out, about 3 in. (A) leans this way: same contract, one cause.
- 1b (B) the 7 test helpers plus the two live scripts first (about 106 lines); production scripts only if the door includes them explicitly.
- Kept by both: `client-acceptance.test.ts` `pollPageContains` (content marker), `offer-hub-publish.ts` `waitForRestart` (restart), e2e `pollUntil` other uses.

## Q2 · The localhost launchers that are not the kit launcher

- 2a (C) one launcher: `startLocalEmDash` takes the origin host as a value (127.0.0.1 or localhost for the WebAuthn RP ID and `EMDASH_SITE_URL`), and both `startLocalhostEmDash` copies (`client-acceptance.test.ts`, `scripts/spine.ts`) are deleted; re-sync the drifted kit test-site copy (`dev-build-astro/test/emdash-kit/site/src/emdash/local-dev.ts`) from the kit file. About 45 out, 4 in.
- 2b (B) keep the copies, add explicit `--background` and await exit in each.
- (B,C) pitfall: a foreground `astro dev` never exits, so awaiting it hangs; plain `astro dev` daemonizes only when Astro detects an agent terminal.

## Q3 · The end-offer route wait (`helpers/offer-hub-end.ts` `waitFor200`)

- 3a (B) write the three overlay files before the hub starts (split the existing prepare and launch steps), then fetch each route once and assert 200; delete `waitFor200` and its constants. Removes a hot-update race.
- 3b (C) keep it: it waits for a different event (Vite compiling a route after a file write).

## Q4 · A4, should `test:emdash-conversion` become a configured check

- 4a (B) add it once to `framework:verify:core` after isolation lands: closes the coverage gap that let #446's leak sit red on main.
- 4b (C) no config change now: land A1 and isolation, then measure one isolated run; `advisory` is the one-line option if wanted later. Reasons: 8.5 min per merge, six files red at base per-file, the 2026-10-08 isolate zombie-stall lesson in the merge gate.
- (A) leans 4b: six base-red files would make every merge pay a known-red base run; "fast and cheap".

## Pitfalls and what removes them

- (B,C) same-root reuse: Astro reports an existing server and exits 0; the next real fetch then fails fast. Each fixture already uses its own project root.
- (B) startup failure must still let the caller clean up temp config and fixtures.
- (B) a passing start proves listening only; callers keep their own status and body assertions.
- (C) a new foreground spawn copied from a deleted copy: 2a leaves one launcher.

## Points where slots differ

Q1 width (B narrower), Q3 (B delete, C keep), Q4 (B add, C defer).
