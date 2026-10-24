# Notes A: production-gain

Framework HEAD 7aeed8d54, read 2026-10-19. Caller map by a Haiku Explore pass, spot-checked by A at the cited lines.

## Pick
Keep spawn-cost 1a as taken; take no pre-leaf measurement. The Fog assumed production captures hit real, slower pages. They do not: every production capture caller serves a local build through `serveStatic` and walks pages one by one, the same shape as the storefront fixture whose run is about half process start. So the measured share transfers, and the leaf's own before/after capture on the fixture is the proof the destination asks for.
Reason: the fixture is the production shape, so a new measurement would repeat it. The session removes about 7,000 process pairs per core run and about 0.9 s of fixed cost per measured page width.
Cost: the blepsis session code (id routing, concurrent dispatch, child lifecycle, timeouts) is new code in blepsis; the carry prefers removal first. Shrinking it is rejected below.

## Rejected
- Measure a real site before deciding: production captures are local and sequential (F1-F2), so it repeats the fixture's shape.
- Drop the chart: the gain is about half of every local capture's time, in satellite rendered review, finished-site review and design review.
- Shrink to merged evals or wrapper-only: already rejected in spawn-cost (changes focus measurement, keeps half the waste).

## Evidence (tier: code, 2026-10-19)
- F1 `_shared/libraries/satellite-site-capture.ts`: `serveStatic(dist)` then a sequential `for` over page jobs (two widths plus states per page); called per site from `test-audit-satellite-network/scripts/prepare-rendered-review.ts`.
- F2 `_shared/libraries/finished-site-review/site-capture.ts`: `serveStatic(distRoot)` then sequential routes x widths 360 and 1440; called by `test-verify/scripts/run-site-capture.ts` on local dist.
- F3 `review-variants.mjs` and `motion-probe.mjs`: loopback server, sequential items.
- F4 the only live-URL caller is decommission `teardown-core.ts` `liveVerify` (one eval per link); its gain is smaller and it is rare.
- F5 `page-measure.mjs` `measureOnce`: about 19-20 fixed `bc` ops plus open, screenshot and a 2-40 op focus walk; at 40-45 ms each, about 0.8-1.8 s fixed cost per page width (derived from code, not traced).
- spawn-cost Findings: 556 calls per storefront run, 22-25 s of 46.7 s.

## Pitfalls
- A real-site claim without measurement: the destination says "on this host", and the leaf's fixture before/after timing is that measurement.
- Live-URL caller: network time dominates there; do not promise the same share.

## Question the fork does not ask
- Should the destination name the production callers (satellite rendered review, finished-site review) so the leaf's proof timing is read as their speed-up?
