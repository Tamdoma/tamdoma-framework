# Intake: dilutor-connection-retry

## Scope

One issue `dilutor-connection-retry`, one leaf `spaced-dilutor-retry` in the framework repo, completing #881. Written by A after the chart's own map (2026-11-25).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#881
- Operator: door message 2026-11-25 (switch-on), door t1xr

## Source: Tamdoma/tamdoma-framework#881

# Dilutor liveness retries a connection failure once after 50 ms, so a brief reset on a live site halts the whole network build as DILUTOR_LIVENESS_FAILED

Source: Tamdoma/tamdoma-framework#881
URL: https://github.com/Tamdoma/tamdoma-framework/issues/881

Origin repo: MDConsultingNY/safiramd-medical-aesthetics-and-wellness-center

Unverified intake.

## Observation

Network `safiramd-alpharetta-ga-2026-11`, satellite-network-v2, framework release a1fa171, network-build via `run-sites.ts` on Linux.

- Build r1 halted before rendering: `HALT DILUTOR_LIVENESS_FAILED: dilutor liveness pre-pass failed: site-2 https://medicalboard.georgia.gov/ dead(connection_failure)`. A plain `curl -L` from the same machine right after returned 200 in 1.7 s. Build r2, with nothing changed, passed liveness.
- Build r4 halted the same way on `site-5 https://dph.georgia.gov/health-topics dead(connection_failure)`. A plain `curl -L` right after returned 200 in 5.4 s.

Each halt stops all 10 sites before any render, and the only remedy the CLI names for a dead URL is `predeploy-dilutor-swap.ts`, which replaces a working source. The operator has to notice the URL is live and rerun the whole build.

## Location

`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` dilutor liveness pre-pass, called from `dev-render-satellite/scripts/run-sites.ts` at network-build.

## Reproduction

Build a network whose dilutors include a site that briefly resets connections (seen twice on georgia.gov hosts in one session). Frequency: 2 of 5 builds in one network run.

## Expected behavior

A connection failure that clears within seconds does not mark a live dilutor dead or halt the build.

## Urgency

Medium. Each false halt costs a full build attempt (about 15 minutes for 10 sites) and invites an unneeded dilutor swap. Workaround: check the URL by hand and rerun the build.

## Suspected cause

Agent's view. `audit-core.ts:1119` sets `DILUTOR_MAX_ATTEMPTS = 2` and `:1120` sets `DILUTOR_RETRY_DELAY_MS = 50`. `probeDilutorUrl` (`:1213-1222`) retries a `connection_failure` once, 50 ms after the first failure, so both attempts land inside the same short outage. `fetchDilutorOnce` (`:1163-1177`) maps any fetch error other than `TimeoutError` to `connection_failure`, and `dilutorOutcome` (`:1200-1203`) turns it straight into `dead`. Contributing: the pre-pass probes with concurrency 4 (`:1275`) while the build starts, which may make resets more likely on slower government hosts. Not shown: the actual socket error, because the probe discards it.

Files read: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (1116-1240, 1275), installed copy from release a1fa171, not the destination source. Evidence: `.spec/workspaces/seo/logs/development/dev-render-satellite/2026-11-25-network-build-safiramd-alpharetta-ga-2026-11-r4.md` and the r1 halt text above.

Not inspected: whether the hosts rate-limit by request headers. Would disprove: repeated failures of the same URL with longer spacing between attempts.

Related reports: Tamdoma/tamdoma-framework#695 (closed: probe reported a working site dead with HTTP 500 because of the Accept header; different cause, same false-dead outcome), Tamdoma/tamdoma-framework#362 (closed: no repair route for a dilutor that stops responding). Searched Tamdoma/tamdoma-framework, all states: "dilutor liveness connection_failure" (none), "DILUTOR_LIVENESS_FAILED" (limit 6), "dilutor retry" (limit 6), and the filing account's reports since 2026-11-23.

## Source: operator door message 2026-11-25 (switch-on)

"Let's do all of them. Full autopilot mode. Slot b consultant: agy neon high effort, slot c consultant: pi muse wonder full 1.0. Default lifecyle slots. Full autopilot mode. w-framework watcher agent is ready so nudge as you hand off. Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Answering A's offer in the door (t1xr, 2026-11-25): (1) check the seven open reports no leaf owns (#649, #650, #787, #818, #819, #832, #863), close the delivered ones and chart the rest; (2) chart the seven new reports #876 to #882; (3) the operator's yes or no on #780 and #781. A's reading: "all of them" hands all three; option 3 needs the operator's own yes or no, so it is needs row N1, not an A pick. Reports #883 to #911, pulled at 2026-11-25T10:36:12Z after the offer, are not handed; A asked the operator whether to add them.

## Agent findings

- A's verification 2026-11-25 against main 9fc908d221: the report's code reading holds (2 attempts, 50 ms, error discarded, non-response kinds read dead). Corrections from the map: the pre-pass loops sites serially and ends before any build write, so "probes with concurrency 4 while the build starts" is wrong (C); a pre-pass false halt costs a rerun, while the 15-minute loss comes from a transient failure in a late site's per-site audit, covered by the same fix (B); the pre-pass is in `render-sites.ts` `renderSites`, `run-sites.ts` is the CLI wrapper (B).
- Bun 1.4.5 exposes the socket error on `error.code` (ECONNRESET, ECONNREFUSED, ENOTFOUND), observed on loopback by A, B and C.
