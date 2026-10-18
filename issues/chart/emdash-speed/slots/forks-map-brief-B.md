# Slot B: blind fork map, emdash-speed (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/emdash-speed/INTAKE.md` (#263, #264) and its Agent findings, earlier maps in `slots/map-*.md`. Open fork: `forks/cache-lifetime.md`. Locks: `issues/chart/emdash-cms/forks/media.md` (taken), `forks/runtime-shape.md` and its rebuttal C lines 21-23. Related: emdash-launch admin-csp leaf (`issues/open/emdash-launch/admin-csp/`) for the media CSP. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md`. Repo at origin/main 77cde526f.

Questions:
1. Cache balancing loop: the stock is cached pages, the inflow is renders, the outflow is expiry plus tag purge. What exactly purges today (cite installed `node_modules/emdash` purge code and the kit's route cache tags), which edit types have no tag on the affected route (redirects, menus, settings, offers, sitemap), and is `swr` acted on by the kit's cache path at all (cite the kit cache code and Cloudflare docs)? Is the sensor (no purge proof per edit type) or the target (maxAge 300) the thing to fix?
2. Q-cache options: (a) prove purge per edit type on a throwaway site, then raise maxAge only on proven routes, (b) raise now, (c) other, such as a purge-all on any save. What does each invite later? Which proof needs a live deployed EmDash site, and could a local Miniflare run with the real cache API prove purge-by-tag instead (cite the kit's cache-response test)?
3. #264: what does the locked media decision require, what of it is already implemented in the kit, and what does the smallest change look like? The compare.ts byte-identity sensor (`dev-build-emdash/scripts/lib/compare.ts:281-300`): what replaces it?
4. Outside proofs: is the 2026-09-30 `/_image` workers.dev proof (`emdash-cms/forks/media.md:38-39`) enough for the leaf, or is a custom-domain call needed and why? Can Miniflare's IMAGES binding locally stand in for tests?
5. Leaf split, dependencies (emdash-launch leaves held for grants), any further fork, pitfall or wrong sensor.

Cite path:line for every claim. Read-only or disposable local probes only. Write to `issues/chart/emdash-speed/slots/forks-map-B.md`. Do not edit repo files. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
