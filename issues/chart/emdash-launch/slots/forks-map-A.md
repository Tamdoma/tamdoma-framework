# Slot A fork map: emdash-launch (autopilot)

Facts gathered by Explore (Haiku) at a050863d7, cited lines spot-checked by A. Paths: L = `.claude/skills/dev-build-emdash/scripts/launch-core.ts`, D = `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, W = `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts`.

## Stock and flow of a first launch
1. Preflight validates and then writes the deploy config (L:142-226, 239).
2. openGate (L:519), gate record (L:573-574), prep (L:608), commit (L:637).
3. `bringup.startedAt` is written (L:653-655), then runBringUp (L:656).
4. Inside bring-up: allocate D1/KV/R2 (D:2594-2650), write wrangler config, local build with no SITE in env (D:2670-2681, 2805), `wrangler deploy` (D:2809). This upload is the first moment setup is served.
5. Repo connection is read, never created. Missing means INVALID_CONFIG halt (D:2843-2846), after gate, resources and upload. Trigger audit and SITE vars (D:2850-2855), remote build (D:2859).
6. Content liveness on `liveness_routes ?? ["/"]` (D:2872), then setup reachability (D:2877). Both before claim (L:711) and import (L:777).
7. Gate close only after a verified import (L:787-790).

## F1: the recovery sensor reads intent, not state (#235)
recoverGateClose decides "unsafe" from `bringup` in launch.json (L:824-829). `startedAt` is written before anything is deployed (L:655), so a local build failure (D:2805, before D:2809) is treated as exposed setup. The real hazard is "a Worker is serving unclaimed setup". No placeholder deploy exists for EmDash (grep "placeholder" finds only DNS records, D:1282), so D6's sequence was never built.

Q-recovery options:
- O1 (A,C earlier): move the marker after the upload. Leaves a crash window between D:2809 and the marker (B earlier R2).
- O2 (D6 lock): recovery redeploys a placeholder Worker under the same name, then closes the gate, then rerun. Needs a placeholder artifact (new, small: every route 503) and a read-back that the placeholder is active before closing.
- O3: recovery reads the account. Worker script absent means close directly. Present means O2 first. Same lock, cheaper when nothing was uploaded, and the sensor reads the real stock.

A leans O3: it implements D6 and removes the intent marker as a safety sensor. The marker stays as evidence only. Rerun safety: D1 is reused by persisted id or by name (D:2602-2614), so rerun does not duplicate D1. openGate makes a new Access app each time and refuses an open record (`access-gate.ts:181-185,198`), so the close must happen before rerun, which O2/O3 provide.

## F2: validation after mutation (#236)
The repo-connection check runs after the gate, resources and upload (D:2843). Static bring-up creates connection and triggers (D:2978-3012, `cf-rest.ts:209-227,282-291`). Q: does EmDash bring-up create them with the same calls (O1, matches the destination "creates its own repo connection, build trigger") or just validate earlier (O2)? A leans O1 with existing-ID reuse. It needs one real proof: connection and trigger creation for a fresh Worker on the leaf's identity (earlier map).

## F3: SITE missing from the local build (#234)
`Bun.spawn` has no env (D:2672), the remote build gets SITE through trigger vars (D:2712-2725). Fix: pass `SITE=emdash.site_url` into the child env, keep stderr. `require is not defined` is unreproduced. Test: the existing emdash-profile build test with a SITE assertion. The fog stays as a known limit unless B's probe reproduces it.

## F4: wrong sensor target before import (#237)
Content liveness on "/" runs before import (D:2872 vs L:777). On unseeded D1 the home route throws, so the target "home returns 200" is wrong at this stage. Setup reachability (D:2877) is the right pre-claim sensor. Content liveness moves after the verified import, before gate close.

## F5: database location (#239)
`d1 create` without `--location` at D:2612 and `run-restore-drill.ts:339`. No `location` in EmdashConfig. Existing emdash configs are test fixtures (`dev-build-emdash/test/fixtures/upgrade/deploy.yaml`) and closed-issue evidence, no live consumer config in this repo. A leans required, with no default: a hint chosen per client is a data-residency choice (EU clinic), and the cost of required is editing fixtures. Proof: one `wrangler d1 create --location` on a throwaway database with delete and absence read.

## F6: admin CSP replaced (#274)
W:68 sets the site CSP on every response after the app runs. Core 1.0.1 sets `buildEmDashCsp` on all `/_emdash` responses in production, both token and session paths (`node_modules/emdash/src/astro/middleware/auth.ts:305-318,322-335`). Options: (a) skip the site CSP when `emdashOwned`, same as the security headers at W:62, (b) merge directives, (c) keep. A leans (a): one condition, core owns its admin. Risk of (a): a `/_emdash` response that does not pass core's middleware gets no CSP. Static admin assets are not documents, so a missing CSP there has no effect. Test: `dev-build-astro/test/emdash-kit/worker-response.test.ts` (header assertions at :171,191).

## Leaf split (A)
- launch-order (#234, #236, #237): SITE, connection and trigger creation before the gate, sensors in the right order. One leaf, same surface D.
- launch-recovery (#235): O3. Blocked-by none, independent surface L.
- d1-location (#239): schema field and both create paths. Coordinate the drill edit with emdash-fleet-snapshot.
- admin-csp (#274): independent.

## Outside proofs needed before handoff
- `wrangler d1 create --location` on a throwaway database (create, read location, delete, absence read).
- Repo connection and build trigger creation for a fresh Worker. Needs a grant.
- Placeholder deploy and Access close are only needed if O2/O3 is taken: `wrangler deploy` of a throwaway Worker, then delete. Needs a grant.
