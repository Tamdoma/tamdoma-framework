# Merged fork map: emdash-launch (autopilot)

Sources: [forks-map-A](forks-map-A.md), [forks-map-B](forks-map-B.md), both at a050863d7. Tags name the slots whose map holds the line. Paths: L launch-core.ts, D dev-cf-workers-deploy deploy-core.ts, G access-gate.ts, C cf-rest.ts, T run-restore-drill.ts, W pattern-emdash-worker.ts, E node_modules/emdash/src/astro.

## System view
- Stock: provider resources, the serving Worker version, Access protection, the claimed admin, imported content. Local evidence (launch.json, gate record) describes that stock but is read as if it were the stock (A,B).
- Wrong sensor 1: recovery reads `bringup.startedAt` (intent, written before any upload, L:655) instead of what is serving (L:824-829) (A,B).
- Wrong sensor 2: home-route liveness runs before import (D:2872 vs L:777), so its target "home 200" cannot be met on unseeded D1 (A,B). Setup reachability follows redirects, so an Access login 200 could pass it (D:2741-2759) (B).
- Wrong order: deterministic checks (repo connection D:2843, prep checks D:2160-2212) run after Access, resources and upload are created (A,B).
- Missing inflow: SITE is never passed to the local build (D:2672) (A,B). Repo connection and trigger are never created for EmDash (D:2841-2854) (A,B). The D1 location hint has no field and no path to either create call (D:2612, T:339) (A,B).
- Wrong outflow: the wrapper overwrites every `/_emdash` CSP, including core's admin policy and media sandbox (W:68, E media routes) (A,B).

## Q-recovery (fork recovery)
- O1 marker after upload: rejected. The upload and the disk write cannot be atomic, so a crash after D:2809 hides a live unclaimed Worker (A,B).
- O2 D6 placeholder redeploy, prove inert, close, rerun: recommended. It is the operator's lock (emdash-cms CHART:75) (A,B). No placeholder exists today, so the leaf owns it (A,B).
- O3 read the account first. If the Worker script is absent, close directly, else O2 (A). This is an O2 fast path, not a different lock.
- Pitfalls (B): queued or in-flight builds on the production trigger can replace the placeholder after close (F4). A crash after claim but before the claim record needs claim reconciliation on rerun (L:665-709). Access create-to-record gaps can orphan an app (G:187-205).
- Reuse: D1 and KV reuse by recorded id or by name, R2 by name (D:2595-2657) (A,B). openGate refuses an open record and makes new apps after a proven close (G:181-205) (A,B).

## Q-location (fork database-location)
- A leaned required everywhere. B: that breaks every stored EmDash config and fixture (fixtures upgrade/deploy.yaml:22-31, emdash-profile.test.ts:208, deploy-core.test.ts:6463, fleet.test.ts:58).
- O6 recommended (B, A agrees): optional in stored config, required before any new D1 allocation and every drill create, refused before mutations. No default, no move of an existing D1 (A,B).
- The hint must travel prep handoff (L:580-605), prep's EmDash object (D:439-461), types and schema (contracts.ts:32-41, project-deploy.schema.json:54-83) and drill input (T:42-53,464-485) (B).
- Drill promise: "same requested hint" from the site's config, recorded in evidence. Original placement is not recorded anywhere, so it is not promised (B).
- emdash-fleet-snapshot is closed (backup-real-layouts). No open dependency (B).
- `--location` is a hint, not a guarantee (Cloudflare docs, checked 2026-10-18) (B).

## Q-csp (new fork admin-csp)
- Core does not set CSP on every `/_emdash` response. Setup HTML, public APIs, plugin paths and early errors return before the CSP lines (E/middleware/auth.ts:100-303) (B). Media responses carry a stricter sandbox CSP that the wrapper also replaces (B).
- O7 skip the site CSP on the exact `/_emdash` namespace (A,B). Responses core leaves without CSP then have none, including setup HTML (B).
- O8 merge directives: rejected, no correct merge and a second owner of core's policy (B).
- O9 keep: rejected (A,B).
- O10 (A, new): on `/_emdash` keep an upstream CSP when the response has one, else set the site CSP as today. Core-set and media policies survive, and paths core leaves bare keep today's site CSP, so no path loses a CSP it has now. One condition, no copy of core's builder.

## #234
- Pass `SITE=emdash.site_url` into the local build child env, overriding the parent, keep diagnostics (A,B).
- `require is not defined` is unreproduced. B's offline build stopped earlier on a missing `@astrojs/cloudflare` (P1). The leaf proves the full kit build with its pinned dependencies (B).

## #237
- Setup readiness with Access headers and no redirect follow before claim. Configured content liveness after verified import, before gate close. `liveness_routes` keeps its meaning (A,B).

## Leaf split
- B: L1 provisioning (#234, #236, #237), L2 recovery (after L1), L3 location, L4 admin CSP.
- A: same, but split L1 so the local-only work does not wait on the live wiring proof: launch-checks (#234, #237, deterministic checks before the first mutation) and repo-wiring (#236, needs P3).

## Outside proofs (all need an operator grant in autopilot)
- P3 fresh repo connection and production trigger, rerun without duplicates (B).
- P4 placeholder deploy, inert proof, no build replacement, Access close, rerun (B).
- P5 `wrangler d1 create --location` on a throwaway database, delete, absence read (A,B).
- P6 core admin and media headers in production mode. Local is enough for headers. A real admin session is needed only to claim the UI effect (B).
