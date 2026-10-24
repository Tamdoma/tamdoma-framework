# Intake: dilutor-liveness

## Scope

Destination: the satellite-network audit's dilutor liveness check agrees with the sourcing probe for the same URLs, so dilutor sources that answer 200 to the sourcing probe (dos.ny.gov, cdc.gov) are not failed as dead on 403 or bot challenges (#313). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#313
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#313

# satellite-network audit: dilutor liveness fails on dos.ny.gov and cdc.gov (403/challenge) while the sourcing probe gets 200 for the same URLs

Source: Tamdoma/tamdoma-framework#313
URL: https://github.com/Tamdoma/tamdoma-framework/issues/313

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

network-build (dev-render-satellite, blueprint satellite-network-v2, network `apollo-house-nyc-2026-q4`) halted at the site-1 audit with `DILUTOR_LIVENESS_UNVERIFIED`. Probing every dilutor URL in the network the same way the audit does (same user agent, manual redirects) showed 4 of 107 URLs failing:

- `https://dos.ny.gov/medspas`: 403, `cf-mitigated: challenge`
- `https://dos.ny.gov/news/new-york-department-state-issues-warning-consumers-after-investigations-med-spa-service`: 403, `cf-mitigated: challenge`
- `https://www.cdc.gov/physical-activity-basics/benefits/index.html`: 403
- `https://www.cdc.gov/physical-activity-basics/guidelines/adults.html`: 403 (all of cdc.gov returns 403 to this request)

They are cited about 65 times across all 10 sites, so every site would fail. The same URLs return 200 with the correct page titles when probed at the same time with `bun .claude/skills/arch-discover-providers/scripts/probe-source.ts --url <url>`, which is the probe that sourced them into `citations.json` on 2026-10-16 (recorded `http_status: 200`).

## Location

`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`: `DILUTOR_USER_AGENT` (line 1126) and `fetchDilutorOnce` (~line 1172), reached from dev-render-satellite `run-sites.ts` during network-build. Framework release 4003e4b6c, Linux.

## Reproduction

1. `curl -s -o /dev/null -w '%{http_code}' -A 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36' https://dos.ny.gov/medspas` returns 403.
2. `bun .claude/skills/arch-discover-providers/scripts/probe-source.ts --url https://dos.ny.gov/medspas` returns `http_status: 200` with the real title.
3. The same happens for the cdc.gov URLs. Reproduced every time on 2026-10-20.

## Expected behavior

A URL that the sourcing probe accepts as live also passes the pre-deploy liveness audit when the host has not changed.

## Urgency

This blocks network-build for the whole network, and there is no bypass flag. The only workaround is replacing the 4 sources and re-weaving about 65 finalized pages, even though the pages are live. Any network that cites government hosts behind Cloudflare or Akamai bot protection would likely hit the same block. It surfaced only after #184 made the liveness check actually probe URLs.

## Suspected cause

The audit sends a fixed fake Chrome user agent (`DILUTOR_USER_AGENT`, audit-core.ts:1126) without the other headers a real browser sends. Bot protection on dos.ny.gov (Cloudflare) and cdc.gov flags that mismatch and returns a 403 or a challenge. The sourcing probe (`probe-source.ts` line ~24) sends Bun's default user agent and is let through. The audit maps a challenge to `challenge` and 401/403/429 to `unverified` (`dilutorOutcome`), and both block. The fake user agent also conflicts with the orchestrator's browser-access rule against UA-spoofed fetches.
Whose view: agent, from probing and reading the code.
Files read: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (lines 1126-1215), `.claude/skills/arch-discover-providers/scripts/probe-source.ts`, `.claude/skills/write-network-link-plan/subroutines/connectors/blepsis-verify.md`, `seo/satellite-network/apollo-house-nyc-2026-q4/00-network/pool-observations.json`. These are installed copies in the consumer repo, not the destination source.
Not inspected: whether the block depends on the user agent alone or also on IP reputation from other hosts. A probe from another network that returns 403 with Bun's default user agent would disprove the user-agent cause.
Related reports: Tamdoma/tamdoma-framework#184 (made the liveness check probe URLs, which exposed this; different defect, closed). Tamdoma/tamdoma-framework#310 (bot-check pages accepted by the citation probe; the opposite direction, closed). Searched Tamdoma/tamdoma-framework, all states, queries "dilutor liveness" (limit 10) and "blepsis-verify dilutor" (limit 10), plus my reports created since 2026-10-18 (limit 30).
