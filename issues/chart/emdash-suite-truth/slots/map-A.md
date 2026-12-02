# Map A: emdash-suite-truth

Written before reading map-B.md or map-C.md. HEAD 01b06a57e2.

## State on main

- #947 delivered: `b9f25bd1b7` (production-compare U5) strips island `uid` in `normalize.ts` (rule 6, `tag.replace(/\s+uid=.../)`) and content-keys hashed asset refs in capture.
- #942 English arm delivered by `28a0a570b4`. #942/#945 Croatian arm still red: `bun test --isolate .../acceptance-labels.test.ts` → 3 pass 1 fail, "croatian fixture derives current hr strings" (Expected vs Received differ by one line). Kit `labels/hr.json` now has `content: Sadržaj`, `blocks: Blokovi`, `body: Tekst`; so the remaining diff is one label.
- #943/#944/#946: kit `block-map.json` body-prose now carries `body`, `content`, `items` and `blocks`; client-gallery carries `photos` and `items`. Fix candidate `666e0afe8f` (production-compare: move field drift fix into the shape contract). Not run by A; peers report green.
- #941: heading mismatch not checked by A directly. A's run shows the spine case still red, now at script-execution: `SCRIPT_EXECUTION_FAILED ... analytics-config.yaml: containerGlobal=false loaderRequest=false (consent step: consent_update dispatch)`.
- A's full `bun run test:emdash-conversion` run (started ~07:50Z) is not clean evidence: it overlapped a consultant run of the same suite, outlived its 900 s timeout and was killed by A at ~09:11Z without a summary. Reds it printed: end-offer ×2, spine, import "media-less package skips mapping", "documented convert and import routes", three `(unnamed)` (incl. "full run on a real hub", "resume from a stopped run"), acceptance-labels croatian, "openAdminSession two-session signCount proof", "prove passes when new appears". Some may be contention (ports, Chrome). Runtime: over 20 minutes and unfinished.

## Structure under signpost 1a

- Only `package.json` names the subset scripts (`test:emdash-launch`, `-routes`, `-offer-join`, `-content-fixes`, `-upgrade`, `test:static-parity`); grep of `.claude/`, `docs/`, `issues/config.yaml` finds no other caller. Lanes call two: `test:static-parity` (rest-c), `test:emdash-routes` (rest-d).
- Precedent: `test:emdash-kit` already runs its whole directory in rest-a.
- Shape: `test:emdash-conversion` (the directory) replaces both lane entries; the six subset scripts are deleted. `test:e2e:emdash-conversion` is Playwright, not `bun test`, so it stays a separate concern (out of scope unless a lane already calls it; none does).
- `test/live/cache-proof-live.test.ts` is a pure unit test despite its folder; no self-skipping live tests found in the directory.

## Material forks

1. Runtime: the directory takes 20+ minutes (unclean measurement). Options: (a) fix the reds, measure clean, place the directory in its own core lane run in parallel with the others; (b) split into a fast tier in verify and a slow tier (spine, import, end-offer, full-run hub tests) out of verify; (c) speed the slow tests first. Pick (a) if clean runtime fits beside the longest existing core lane, else (b) with the slow tier named by directory (`test/slow/`), never by a hand list, so new files still land in a tier by location. Risk of (b): the slow tier is again unrun — the same loop.
2. Per red, test outdated vs product regression (signpost 4a). Croatian label: decide whether `Tekst` or `Sadržaj` is right for `content`; the test should read `hr.json` rather than hold a literal array (signpost 4a, standing-design hand-copied list line).
3. Contention: do the directory's tests survive running beside other lanes (fixed ports, shared Chrome profile, astro dev servers)? A's run suggests not; `startLocalEmDash` appears in the flaky list four times.

## Pitfalls

- Putting a red or flaky suite into verify blocks every leaf's merge: fix reds and prove stability (two consecutive clean runs) before the lane change lands, or the lane change lands in the same leaf after the fixes.
- Deleting subset scripts that a skill doc or leaf brief cites: grep found none outside `issues/`.
- Overlap with chart `emdash-start-flakes` (open, same door): flaky `startLocalEmDash` cases belong there; this chart must not duplicate that work. Check its forks before writing leaves.

## Split

- Leaf 1 `emdash-suite-green`: every red in the directory on main resolved (product or test per 4a), Croatian test reads the catalog.
- Leaf 2 `emdash-suite-lane`: directory script in a core lane, subset scripts deleted; blocked-by leaf 1 (a red suite in a lane blocks every merge).

## Close now

- #947 by `b9f25bd1b7`. #943, #944, #946 by `666e0afe8f` once a clean run shows their cases green. #942 stays (Croatian arm) as does #945 (duplicate of #942's Croatian arm). #941 stays until the spine case is green.
