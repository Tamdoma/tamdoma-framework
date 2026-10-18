# Slot B: blind fork map, emdash-launch (autopilot)

Map independently. Do not read `forks-map-A.md` until A merges.

Intake: `issues/chart/emdash-launch/INTAKE.md` (#234, #235, #236, #237, #239, #274) and its Agent findings. Open forks: `forks/recovery.md`, `forks/database-location.md`. Lock: `issues/chart/emdash-cms/CHART.md:75` D6. Earlier maps: `issues/chart/walk-resume/slots/map-merged.md` and rebuttals. Cross-chart rules: `issues/chart/framework-update-clean/slots/sysmap-merged.md` `## Cross-chart rules` (as corrected by rebuttal R2, R3). Related charts: emdash-fleet-snapshot (restore drill), emdash-live-adoption (#232). Repo at origin/main a050863d7. Line numbers in the intake are from older commits, so recheck them.

Questions:
1. Stock and flow of a first launch: list each mutation in order (config writes, gate open, D1 create, repo connection, trigger, upload, setup claim, import, gate close) with path:line, and mark which ones run before a validation that can refuse. Which validations should move before the first mutation (#236)?
2. Q-recovery: options (a) record `bringup.startedAt` only after the upload succeeds, (b) the locked D6 sequence placeholder redeploy, gate close, rerun, (c) other. What does each leave exposed after a crash at each step? Is a proven placeholder already built and deployable today (cite)? Does rerun reuse recorded provider IDs (D1, connection, trigger, Access app), or create duplicates?
3. Q-location: required vs optional `location` field, on both `deploy-core.ts` create and `run-restore-drill.ts` create. Which existing configs would fail validation if required? Where does the location get recorded so the drill restores to the same place? Does emdash-fleet-snapshot already own the drill edit?
4. #234: does passing `emdash.site_url` as SITE fully fix the local build? Try a disposable local build of the kit test site (`dev-build-astro/test/emdash-kit/site`) with and without SITE, if it runs offline, and report whether `require is not defined` appears.
5. #237: what is the correct sensor before import (setup reachability) vs after import (content liveness)? Cite assertEmdashSetupReachable and the liveness call. Is the target "home route returns 200" wrong before import?
6. #274 as a fork: options (a) skip the site CSP on `/_emdash` so core's CSP stands, (b) merge site and core directives, (c) keep replacing. Does core 1.0.1 really set its CSP on every `/_emdash` response in production (cite installed `node_modules/emdash`)? What does (a) leave without a CSP if core skips a path? Is there a test site header test to extend?
7. Any further fork, pitfall, wrong sensor or target, outside call needing a real proof before handoff (with the identity it needs), and the leaf split with dependencies.

Cite path:line for every claim. Read-only or disposable local probes only. Write to `issues/chart/emdash-launch/slots/forks-map-B.md`. Do not edit repo files. No `.env*` (use `--exclude='.env*'`), skip `.spec/orchestrator`.
