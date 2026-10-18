# Intake: emdash-launch

## Scope
A first EmDash launch on a converted site builds with its site URL, creates its own repo connection, build trigger and D1 database in the recorded location, proves setup before content liveness, imports content, and after a failed bring-up recovers without leaving setup exposed or Access stuck open, and its admin pages at /_emdash load under EmDash core's own CSP.

Grouping approved by operator 2026-10-15 ("1a | 2a |").

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md): adds #274 (B, agreed by A in rebuttal R11).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#234
- GitHub: Tamdoma/tamdoma-framework#235
- GitHub: Tamdoma/tamdoma-framework#236
- GitHub: Tamdoma/tamdoma-framework#237
- GitHub: Tamdoma/tamdoma-framework#239
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- GitHub: Tamdoma/tamdoma-framework#274
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#234
# EmDash bring-up local build runs without SITE, so launch fails with EMDASH_BUILD_FAILED showing a misleading "require is not defined"

Source: Tamdoma/tamdoma-framework#234
URL: https://github.com/Tamdoma/tamdoma-framework/issues/234

Unverified intake.

## Observation
`launch-core.ts --launch` halted at `bring_up/build` with `EMDASH_BUILD_FAILED`. The stderr in the error showed a CommonJS `require is not defined` error, which pointed away from the real cause. The build needs `SITE` set. `buildEmdashProject` spawns `bun run build` in the project root with the parent environment only, and nothing sets `SITE` from `worker.emdash.site_url`. Exporting `SITE=<emdash.site_url>` in the shell before the launch made the same build pass, and the Cloudflare build then succeeded.

Seen on Linux (Bun 1.4.2), so it is not Windows-specific.

## Location
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `buildEmdashProject` (around line 2346) and the `EMDASH_BUILD_FAILED` halt (around line 2355).
- Workflow: `dev-build-emdash` launch (`launch-core.ts --launch`), bring-up stage.
- Consumer project: Clinique La Roya, trial worker `clr-cms-trial` built from the dev-build-emdash static demo fixture (release fe4d48c8a).

## Reproduction
Run `bun .claude/skills/dev-build-emdash/scripts/launch-core.ts --launch ...` on a converted project with `SITE` unset in the shell. It failed every time (2 runs). With `SITE=https://<worker>.workers.dev` exported, it passed.

## Expected behavior
The bring-up build sets `SITE` from `worker.emdash.site_url`, the same value the Cloudflare build trigger gets. A missing `SITE` is reported as such instead of as a CJS error.

## Urgency
Blocks every EmDash launch unless the operator knows to export `SITE`. Workaround: export `SITE=<emdash.site_url>` before running the launch.

## Source: Tamdoma/tamdoma-framework#235
# emdash launch --recover-gate-close refuses with LAUNCH_RECOVERY_UNSAFE after a failed bring-up, leaving the Access gate open

Source: Tamdoma/tamdoma-framework#235
URL: https://github.com/Tamdoma/tamdoma-framework/issues/235

Unverified intake.

## Observation
When `launch-core.ts --launch` fails during bring-up (for example `EMDASH_BUILD_FAILED`, `INVALID_CONFIG`, `LIVENESS_HTTP_ERROR`), `launch.json` keeps `bringup.startedAt` with no `claim`. `--recover-gate-close` then throws `LAUNCH_RECOVERY_UNSAFE` ("bringup exists without claim; closing would expose unclaimed setup"). This also happens when the bring-up failed locally before anything was deployed. The Access app and service token stay open, and the next `--launch` opens another gate. The only way out was to delete `bringup` from `launch.json` by hand and then run `--recover-gate-close`. That closed the gate cleanly. This happened 4 times in one trial.

Seen on Linux, so it is not Windows-specific.

## Location
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`, the `LAUNCH_RECOVERY_UNSAFE` throw (around line 809).
- Workflow: `dev-build-emdash` launch recovery.
- Consumer project: Clinique La Roya, trial worker `clr-cms-trial` (release fe4d48c8a).

## Reproduction
1. Run `--launch` so that it fails after `prep` and inside bring-up (for example with `SITE` unset).
2. Run `--recover-gate-close` with the same registry, deploy config and evidence dir.
3. It refuses with `LAUNCH_RECOVERY_UNSAFE`, and the gate stays open.

## Expected behavior
There is a supported way to close the gate, or retry, after a bring-up that failed before claim, without hand-editing `launch.json`. The unclaimed setup page stays protected.

## Urgency
Each failed launch leaves an open Access app and service token on the account until someone edits evidence by hand. Workaround: remove `bringup` from `launch.json`, then run `--recover-gate-close`.

## Source: Tamdoma/tamdoma-framework#236
# EmDash bring-up needs the repo connection and production trigger from an earlier static bring-up, so a fresh EmDash worker halts with INVALID_CONFIG

Source: Tamdoma/tamdoma-framework#236
URL: https://github.com/Tamdoma/tamdoma-framework/issues/236

Unverified intake.

## Observation
On a worker with no earlier static bring-up, the EmDash bring-up halted twice with `INVALID_CONFIG`:
1. "emdash bring_up requires the recorded repo connection from the earlier static bring_up" (`builds.repo_connection_uuid` missing).
2. Next it needed `builds.production_trigger_uuid`, which only the static bring-up creates.

To get past this, I copied the account's existing repo connection UUID into `deploy.yaml`. Then I created the production trigger by hand with `createCfRestClient().createBuildTrigger`, using the same parameters the static bring-up uses. After that the bring-up ran to completion.

Seen on Linux, so it is not Windows-specific.

## Location
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: the repo-connection halt (around line 2518) and `auditEmdashTriggers` / `production_trigger_uuid` use (around lines 2173, 2379, 2526-2532).
- Workflow: `dev-build-emdash` launch on a worker created for EmDash, for example a second worker next to a live static site.
- Consumer project: Clinique La Roya, trial worker `clr-cms-trial` (release fe4d48c8a).
- Related: #232, the post-go-live path that would launch EmDash on a second worker.

## Reproduction
Create an empty worker, set `worker.runtime: emdash` and `builds: {}` in its `deploy.yaml`, then run `launch-core.ts --launch`. It halts with `INVALID_CONFIG` every time.

## Expected behavior
The EmDash bring-up creates or looks up the repo connection and production trigger itself, as the static bring-up does. Or it states this requirement before the gate opens.

## Urgency
Blocks the separate-worker path needed for #232. Workaround: copy the repo connection UUID and create the production trigger by hand.

## Source: Tamdoma/tamdoma-framework#237
# EmDash bring-up liveness checks / before content import, so a converted site always fails with LIVENESS_HTTP_ERROR 500

Source: Tamdoma/tamdoma-framework#237
URL: https://github.com/Tamdoma/tamdoma-framework/issues/237

Unverified intake.

## Observation
The EmDash bring-up deployed successfully, then halted with `LIVENESS_HTTP_ERROR` 500 on `/`. The worker logs showed `home route: no pages entry for entryIds.home`. Liveness runs inside bring-up, but in `launch-core.ts` claim and content import come after bring-up. So the database is empty when `/` is checked, and a converted site's home page cannot render yet. Setting `worker.liveness_routes: [/_emdash/admin/setup]` in `deploy.yaml` let the launch finish. Claim, import (verified) and gate close then passed, and `/` returned 200 afterwards.

Seen on Linux, so it is not Windows-specific.

## Location
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: `checkLiveness(config.worker.workers_dev_url, config.worker.liveness_routes ?? ["/"], ...)` (around line 2546).
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts`: bring-up, then claim, then import order.
- Consumer project: Clinique La Roya, trial worker `clr-cms-trial` (release fe4d48c8a).
- Related: #120 (the same class of problem in the offer-join bring-up, which requires 200 on routes before publish).

## Reproduction
Run `launch-core.ts --launch` on a converted project whose home page reads from EmDash content, with `worker.liveness_routes` unset. It fails every time.

## Expected behavior
The first-launch liveness check probes a route that works on an empty database, or runs after import.

## Urgency
Blocks every first EmDash launch of a converted site. Workaround: set `worker.liveness_routes: [/_emdash/admin/setup]` before launching.

## Source: Tamdoma/tamdoma-framework#239
# dev-cf-workers-deploy creates EmDash D1 databases without a location, so they land near the operator instead of the site's audience

Source: Tamdoma/tamdoma-framework#239
URL: https://github.com/Tamdoma/tamdoma-framework/issues/239

Unverified intake.

## Observation
`dev-cf-workers-deploy` creates each EmDash site's D1 database with `wrangler d1 create <name>` and passes no `--location`. Without a location, Cloudflare places the primary database near wherever the create request came from. Operators deploying from Europe for a US audience will get a European database.

We saw this on EmDash sites that were set up by hand before the framework's EmDash bring-up existed, using the same `wrangler d1 create` call with no location:
- `younger-you-aesthetics-cms` (US medspa, live public site): EEUR. A cold page load took about 3 s because every render made D1 round trips from the US to Europe.
- `younger-you-aesthetics-cms-staging`: EEUR
- `maintenance-bar-cms`: EEUR

The framework's bring-up makes the same call, so it should give the same result. We have not run it to confirm.

D1 cannot move an existing database. Fixing this took a new database created with `--location wnam`, an export and import, and rebuilding 4 FTS5 tables, 12 triggers and 202 named indexes by hand, because `d1 export` skips FTS tables and the import dropped the named indexes.

## Location
`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:2288`, `runAllocationCommand(wrangler, ["d1", "create", emdash.d1_database_name], "d1")`. The same call without a location is in `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts:213`.

## Reproduction
1. From a machine in Europe, run the EmDash bring-up through `dev-cf-workers-deploy` for a site with a US audience.
2. Check the database region with `wrangler d1 info <name>` or the D1 dashboard.

Not confirmed through the framework. Seen every time with the same manual `wrangler d1 create` call.

## Expected behavior
The database is created in the region of the site's audience, wherever the operator runs the deploy.

## Urgency
High for any live EmDash site whose operator and audience are on different continents. Uncached page renders and editor actions pay a cross-continent round trip per query. The workaround is a manual migration to a new database created with `--location`, including rebuilding the FTS tables and indexes by hand.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: Tamdoma/tamdoma-framework#274
# EmDash admin pages (/_emdash) are served with the site CSP, which replaces the CSP EmDash core sets for its admin

Source: Tamdoma/tamdoma-framework#274
URL: https://github.com/Tamdoma/tamdoma-framework/issues/274

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Found by code reading on 2026-10-16 at main 1f2201dea. Nothing was run.

The EmDash kit Worker wrapper `wrapResponse` in `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` (around :54-70) skips the framework security headers on `/_emdash` paths, with the comment "the admin SPA needs inline scripts". It then sets `Content-Security-Policy` to the site's compiled `cspPolicyJson.header` on every response, `/_emdash` included.

EmDash core 1.0.1 sets its own CSP on every `/_emdash` response in production (`node_modules/emdash/src/astro/middleware/auth.ts:322-335`, built by `buildEmDashCsp` in `node_modules/emdash/src/astro/middleware/csp.ts:81-100`):

```
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' <registry and storage origins>; form-action 'self'; frame-ancestors 'none'; img-src 'self' https: data: blob:; object-src 'none'; base-uri 'self'
```

The kit test site's compiled policy (`.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/csp-policy.json`, `header`) is:

```
default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'
```

So on that site the admin loses `img-src https: data: blob:`, `form-action 'self'` and the storage and registry origins in `connect-src`.

The closed leaf `emdash-convert-fit/emdash-header-parity` kept this replacement "as today" (brief criterion 4). It did not decide whether the replacement is correct.

## Location

EmDash sites built by the framework: the kit Worker response wrapper (`dev-build-astro/kit/emdash/pattern-emdash-worker.ts`) and the EmDash admin at `/_emdash`.

## Reproduction

Not run. Suggested check: open `/_emdash` on a deployed EmDash site. Compare its `Content-Security-Policy` header with `buildEmDashCsp` output, and look in the browser console for CSP violations while browsing the media library and uploading media.

## Expected behavior

The EmDash admin gets a CSP that lets the admin work and is at least as strict as the one EmDash core sets for it.

## Urgency

Unknown until checked. If the replacement matters, it affects the admin of every EmDash site the framework builds. Possible effects, none observed: admin images from https, data or blob URLs blocked, media upload or registry calls to other origins blocked, and form posts no longer limited to the same origin. No known workaround.

## Suspected cause

Supported hypothesis, from code only: the wrapper applies one site-wide CSP to every response and has no `/_emdash` exception for the CSP, while it does have one for the other security headers. A site policy compiled from the site's own contributions does not include the directives EmDash core's admin needs. The test site shows three directives dropped. A production site's compiled policy may differ, and that was not checked.

Whose view: agent, from the reporter's code reading.

Files read: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:18-70`, `node_modules/emdash/src/astro/middleware/auth.ts:320-338`, `node_modules/emdash/src/astro/middleware/csp.ts:75-100` (installed dependency emdash 1.0.1, not framework source), `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/csp-policy.json`, `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:49`, `issues/closed/emdash-convert-fit/emdash-header-parity/brief.md`.

Not inspected: a deployed EmDash site's real header and browser behaviour, and production sites' compiled policies. Disproof: a real admin session with no CSP violations and policies that keep these directives.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: the filing account's reports since 2026-10-14 (limit 40) and "emdash admin CSP" (limit 10).

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #234 (A,B,C): `deploy-core.ts:2351-2353` buildEmdashProject spawns with no SITE, while the remote build expects it (`:2399`). Fix: pass `emdash.site_url` as SITE in the child env and keep the original stderr. The "require is not defined" link is unreproduced (B). C's second defect (bare `require` in `pattern-emdash-astro-config.mjs`) is not on main: the file has no `require` (A spot-check).
- #235 (A,B,C): `launch-core.ts:634` records `bringup.startedAt` before runBringUp, and recoverGateClose (`:804-810`) refuses when bringup exists without claim or verified import. Lock: `issues/chart/emdash-cms/CHART.md:75` D6 "recovery is placeholder redeploy, gate close, rerun" (B). openGate halts ACCESS_GATE_ALREADY_OPEN on an open record (`access-gate.ts:181-185`), so a retry halts rather than leaking a new Access app (A spot-check, correcting C).
- #236 (A,B,C): `deploy-core.ts:2523-2526` requires `repo_connection_uuid` and auditEmdashTriggers (`:2380-2387`) requires `production_trigger_uuid`, both after the gate opened and resources were allocated (C). Static bring-up creates both (`:2632-2652`, connectRepository, createBuildTrigger, persistBuildResource). Fix: reuse that flow and validate config before any gate or resource mutation (B).
- #237 (A,B,C): liveness probes `liveness_routes ?? ["/"]` (`deploy-core.ts:2549-2551`) before claim (`launch-core.ts:692`) and import (`:758`). The home route throws on unseeded D1 (`pattern-emdash-home-route.astro:49`, C). Fix: first boot checks setup reachability (assertEmdashSetupReachable, `deploy-core.ts:2556`) and content liveness runs after verified import (B,C). A's narrower version is subsumed.
- #239 (A,B,C): `d1 create` without `--location` at `deploy-core.ts:2293` and `run-restore-drill.ts:213`. No field in EmdashConfig (`contracts.ts:32-41`) or `project-deploy.schema.json` (C). Cloudflare documents the location as a hint, default near the first request (B, https://developers.cloudflare.com/d1/configuration/data-location/, checked 2026-10-15). The drill edit coordinates with emdash-fleet-snapshot (B).
- Outside calls needing a real proof before handoff: `wrangler d1 create --location` (A), repo connection and build trigger creation for a fresh Worker (B).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](../framework-update-clean/slots/sysmap-merged.md), [sysmap-A](../framework-update-clean/slots/sysmap-A.md), [sysmap-B](../framework-update-clean/slots/sysmap-B.md), rebuttal [B](../framework-update-clean/slots/sysmap-rebuttal-B.md), handed list [sysmap-index](../framework-update-clean/slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- #274 (A,B): the worker wrapper marks `/_emdash` as EmDash-owned for security headers but sets the site CSP on every route (`dev-build-astro/kit/emdash/pattern-emdash-worker.ts:62-68`), which replaces core's admin CSP. The outcome is a usable admin, with an independent leaf and no dependency on cache lifetime or image work (B).
- Leanings from the map: recovery follows the locked placeholder redeploy, gate close and rerun sequence. The D1 location is explicit for new databases. The fit preflight already refuses before config writes (`launch-core.ts:212`), but runtime and review mode still change before launch finishes (`:232`) (B).
