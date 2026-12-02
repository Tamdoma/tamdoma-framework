# Map merged: emdash-suite-truth

Sources: map-A.md, map-B.md, map-C.md. Tags name the seats whose own map states the line.

## State on main (01b06a57e2)

- Full directory run: 717 pass 14 fail, 1919 s, sequential `--isolate`, under load (B); 711 pass 14 fail, 584 s with `--parallel=4 --timeout=180000`, under load (C); A's run unclean (overlap, killed). Sum of per-file times 2122.9 s; eight heaviest files 1572 s (C).
- Closed by the door 2026-12-01 as delivered: #943 #944 #946 (A,B,C); door run `direct/check-close-evidence-943-944-946-*.log` 35 pass 0 fail.
- #942 English arm fixed by `28a0a570b4`, `Blokovi` by `666e0afe8f`; #942 and #945 both reduce to `acceptance-labels.test.ts:88` `Tekst` vs catalog `Sadržaj` (A,B,C). Test outdated (B,C): the English twin was fixed the same way.
- #947 uid strip in `normalize.ts` rule 6 (`b9f25bd1b7`) (A,B,C). End to end unproven because the spine stops before crawl-compare (B). C reads `emdash-compare: pass (0.0s)` inside the spine run as passing; B reads the spine as failing earlier in the conversion stage. Differ.
- #941 not observable: spine now fails at the `script-execution` gate (A,B,C).

## Reds by family

- R1 label (1): Croatian case, test outdated (B,C). Assertions after line 88 unproven (B).
- R2 script-execution gate (2): `spine.test.ts`, `route-fidelity.test.ts`, `SCRIPT_EXECUTION_FAILED containerGlobal=false loaderRequest=false (consent_update dispatch)` (A,B,C). Gate changed 2026-11-18/21 (`0a6013c642`, `2ebec272fb`); fixture analytics inputs last changed 2026-10-08 (B); fixture uses `external_cmp`, `simple-banner` passes in `simple_banner` mode (C). Class open: stale fixture or real converted-site defect.
- R3 offer flows (10): `add-offer` 2, `end-offer` 2, `add-offer-publish` 6; `FIRST_OFFER_CHANGED ... /src/styles/app.css` and `PREVIEW_MISMATCH navigation, scripts` (B,C). C: offer hubs capture an `astro dev` server while `comparePages` now enforces production-built scripts after production-compare (`db4d370234`, `b9f25bd1b7`, `c1278f3458`). B: class not established; unstable part (failing set varied).
- R4 import (1): media-less package now records one principal (A,B,C). C: `fill-local.ts` (`cfc1c00923`) now PUTs and publishes every entry, so the case is outdated. B: class open.
- R5 load flake (1): `add-offer-sitemap.test.ts` fails under load, passes alone; already in verify via `test:emdash-routes` in rest-d (B,C).
- R6 crawl-compare root routes (1): `crawl-compare.test.ts:771` `fixture-root-routes --offer-slug spring-sale` exits 1 (C only).

## Structure (signpost 1a)

- Six subset scripts (`test:static-parity`, `test:emdash-routes`, `-launch`, `-upgrade`, `-offer-join`, `-content-fixes`) have no caller outside `package.json` except two lane entries (rest-c, rest-d) (A,B,C). All six deletable.
- `test:emdash-content-fixes` also runs `verify-content-fix-receipt.ts --self-test`; move it into a `*.test.ts` in the directory (B,C). `rerun-named-failures.ts` rejects scripts holding `&&` (C).
- `verify-aliases.test.ts` `fileCoveredScripts` permits retiring both lane subsets once the directory script covers them (C); `test:wiring-checks` proves wiring (C).
- `test:e2e:emdash-conversion` (Playwright) stays out of verify (A,B,C).
- Ports: `listen(0)`/`freePort()` only (B,C). Shared `/tmp/bc-sp` blepsis runtime in `spine.test.ts:12` collides across concurrent runs; `simple-banner`/`route-fidelity` use `mintBrowserRuntime` + paired `CDP_PROFILE_DIR` (C).
- `test/live/cache-proof-live.test.ts` is pure logic (A,B,C).
- Placement: own top-level entry in `framework:verify:core` (B,C); appending to a sequential rest lane adds 20-30 min to the floor (B,C). Current `framework:verify` baseline 383 s normal / 475 s slow (`issues/verify-runs.jsonl` 2026-11-30) (C).

## Pitfalls

- Lane entry before green turns every leaf's merge red: lane leaf last, blocked by the fix leaves (A,B,C).
- Load failures train reruns: stability proof under load before lane entry (B,C).
- Verify wall time grows: measured placement (A,B,C).
- Drift returns if the lane leaf is cut (B; emdash-base-red history, A).
- Other open charts touch the directory: rerun on main at each leaf start (B). `emdash-start-flakes` (open, this door) owns `startLocalEmDash` start-up deadlines; this chart does not take them (A).

## Differences

- Leaf count: A 2, B 5, C 3.
- #941/#947 close now (C) vs inside the spine leaf (B, A).
- R3 fix: production-built hubs (C) vs investigate-first with stated outcome (B).
- Parallelism flag inside the directory script: `--parallel=4` (C) vs not stated (A,B).
