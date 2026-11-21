# Review A: lighthouse-family-sample

Base `ba779b2228`, reviewed head `dbebaed11c` (3 commits: tests `d5ab8e9de3`, U1 `c065ecf80a`, U2 `dbebaed11c`).

## Evidence

- `akrogon run-check --name lighthouse-floor-final` on `dbebaed11c`: 13/13 pass (check-lighthouse-floor-final-1795210853989-2261218.log), incl. two real Lighthouse launches and the ok-line counts.
- `akrogon verify` on `dbebaed11c`: green (receipt; covers `test:page-map` self-test through `framework:verify:cheap`, so the moved `validateEntries` keeps the page-map gate's CLI identical).
- Diff read end to end: gate script, resolver, verify-page-map.js, registry entry, post-build-gate.md, test file.
- No `AREA.md` in the diff. No other doc states the sampling rule (`SKILL.md`, `kit/README.md`, `docs/browser-default.md` name the gate only) — the changed behavior's doc pages (`verification-gates.json` description, `post-build-gate.md` bullet + checklist line) were updated and match the code.

## Findings

**Nit N1** — 404 exclusion broadened from basename `404.html` to any route ending `/404`, which also drops a directory `404/` route (`<dir>/404/index.html` → `/x/404/`). Realistic source would need a real build emitting such a route; none exists today (no fixture or consumer site produces one). Deferred: promote to Fix if a real project builds a nested `404/` indexable route.

**Nit N2** — `candidates` order is pool-first-then-family-blocks in `.page-map.json` row order rather than a single route sort. All observed contract uses (sample ordering, the "no built route dropped" set check in criterion 2's test) hold; consumers read `pages`, not `candidates` order. Concern only: a future consumer assuming sorted candidates would misread; today nothing does.

**Nit N3** — `pageFiles` counts only resolved page files among sampled routes (0 on a fully unresolved map). The ok line is a summary, not a verdict; consequence today is nil.

## Verdict

ready — all five done-criteria carry green planned proof on the reviewed head; fail-closed map handling matches the locked design (no first-five fallback, single line naming the `page-map` gate); the artifact binding satisfies criterion 4's receipt-invalidation intent without touching the runner.
