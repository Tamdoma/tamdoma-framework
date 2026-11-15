# Intake: live-dilutor-repair

## Scope

Tamdoma/tamdoma-framework#624, split out by A at the mirrored-seeds-617-630 opening map (2026-11-13, autopilot; issues/chart/mirrored-seeds-617-630/slots/map-merged.md, Split adopted). A live satellite network cannot replace one dilutor that the liveness check reports as `challenge`. Handed by the operator's 2026-11-13T20:29:43Z changed list. Destination and grouping: pending map by fresh A.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#624 (moved from issues/chart/mirrored-seeds-617-630/INTAKE.md, 2026-11-13)
- Operator: 2026-11-13T20:29:43Z, door t3k, changed list (form-delivery signposts `## Needs`, C1)

## Source: Tamdoma/tamdoma-framework#624

# A live satellite network cannot replace one dilutor that the liveness check reports as challenge: predeploy-dilutor-swap skips deployed sites after recording the withdrawal, so a rebuild halts DILUTOR_LIVENESS_UNVERIFIED with no targeted repair

Source: Tamdoma/tamdoma-framework#624
URL: https://github.com/Tamdoma/tamdoma-framework/issues/624

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

Network `new-beauty-st-johns-fl-2026-11` (blueprint `satellite-network-v2`, 15 sites, all `current_state: live`, release 07fdc535a8d7d4bbe7b7e4d8983aa1275907f4d5) was re-entered at `network-build` to move every site to renderer 1.17.2 with `run-sites.ts --network new-beauty-st-johns-fl-2026-11 --upgrade <renderer-upgrade.json>`. Three unchanged runs on 2026-11-13 (r12, r13, r14) halted the same way:

```
HALT NETWORK_BUILD_FAILED site=site-8
DILUTOR_LIVENESS_UNVERIFIED: https://jaxpubliclibrary.org/about-library outcome challenge, reason challenge, status 403 (1 attempt)
```

The URL is cited on site-8 `concierge-cosmetics-aesthetics` and `thank-you`. The other 3 dilutor URLs on site-8 returned 200. The operator opened the page by hand and confirmed it is live and correct. The same URL passed the check in two earlier builds (2026-11-12), so the host's bot challenge comes and goes and is now steady.

Sites 1 to 8 rebuilt on 1.17.2. Sites 9 to 15 were never rendered, and the network comparison never ran, so the whole network cannot reach review or the gate.

No targeted repair exists for a deployed site:

- `predeploy-dilutor-swap.ts` is documented for never-deployed networks only (runbook: "deployed networks keep publish cadence as their only swap path"). Its `main` writes the `withdrawn_dilutors` entry first, then `loadSwapContext` splits sites with `deployedSiteIds`, and ideas are planned only for `ctx.neverDeployed`. On this network it would record the withdrawal and plan no idea for site-8. A later `verify-network` then flags site-8 pages that still link a withdrawn URL. The command was not run here for that reason.
- `write-satellite-publish-cadence` is the deployed-network route, but it produces a network-wide drip proposal over five classes (new articles, refreshes, internal links, outbound links, dilutor refreshes) for every site. It is not a single-URL repair.
- The liveness check has no operator-verified outcome. `audit-core.ts` throws `DILUTOR_LIVENESS_UNVERIFIED` for any `challenge` row.

## Location

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` (`main`: withdrawal write before `loadSwapContext`)
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts:128-135` (`deployedSiteIds` split into `neverDeployed` / `deployedSites`)
- `.claude/workspaces/seo/satellite-network/runbook.md:47` (never-deployed scope, publish cadence as the only deployed path)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1151-1234` (challenge detection and halt)
- Workflow: `satellite-network-v2` re-entered at `network-build` for a renderer upgrade on a live network

## Reproduction

1. Take a fully deployed network where one dilutor's host answers the audit fetch with a Cloudflare challenge (`cf-mitigated: challenge`, 403).
2. Re-enter at `network-build` and run the renderer upgrade.
3. The citing site's audit halts `DILUTOR_LIVENESS_UNVERIFIED` and later sites are never built.
4. Look for a single-URL swap for that live site. `predeploy-dilutor-swap.ts` plans nothing for deployed sites, and publish cadence plans the whole network.

Frequency: 3 of 3 runs on 2026-11-13, after 2 passes the day before.

## Expected behavior

A deployed network can replace one dilutor URL on its citing live sites through a narrow, sanctioned route (for example the same withdrawal and `dilutor_refresh` idea `predeploy-dilutor-swap.ts` plans, opened on the site's update-cycle entry), and the rebuild then continues. Alternatively, the swap command refuses on a deployed network before it writes any withdrawal.

## Urgency

Blocks the whole 15-site rebuild and its redeploy, which carries already-approved photo replacements. The operator rejected widening the change to a network-wide drip. Known workarounds: wait and retry in case the challenge lifts, or rework content through blueprint entry at a content phase, which is not yet confirmed to touch only site-8.

## Suspected cause

Supported hypothesis: #362 was delivered as `satellite-predeploy-dilutor-swap`, scoped to never-deployed networks, and live networks were left to publish cadence. The contributing condition is that a renderer upgrade re-runs the full per-site audit, including liveness, on a live network, so a dilutor whose host starts challenging the checker after deploy blocks the upgrade with no repair sized to it. A second condition is the write order in `predeploy-dilutor-swap.ts`: the withdrawal is recorded before the deployed/never-deployed split, so running it on a live network leaves a withdrawal with no idea.
Whose view: agent, with the operator's hand check of the page.
Files read: `predeploy-dilutor-swap.ts` (lines 1-110), `dilutor-opener.ts` (deployed split), `runbook.md` lines 47-63, `audit-core.ts` lines 1089-1234, `write-satellite-publish-cadence/SKILL.md` and `subroutines/phases/per-site.md`, the r12-r14 build logs.
Not inspected or would disprove: whether `admin-satellite-republish` plus a hand-added `dilutor_refresh` idea on the site's open cycle entry is supported (no documentation found), and whether blueprint entry at `content-review` reworks only the sites with pending ideas.
Related reports: Tamdoma/tamdoma-framework#362 (closed, delivered by satellite-predeploy-dilutor-swap: same halt, never-deployed scope only), #313 (closed: challenge detection and probe identity), #517 (closed: live-site redeploy route), #523 (closed: never-deployed swap without candidates). Searched Tamdoma/tamdoma-framework, all states, limit 6: "predeploy-dilutor-swap deployed", "dilutor swap live site", "withdrawn dilutor deployed", "publish cadence dilutor"; plus the reporter's own reports created since 2026-11-11.


## Source: operator 2026-11-13T20:29:43Z answers and changed list

- Operator answer 2026-11-13T20:29:43Z, door t3k, verbatim: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
  - C1 yes, read with "Chart everything you need to": every mirrored seed not in an open or closed leaf's `sources` or any chart intake is added to the handed list (changed list).

## Agent findings

From issues/chart/mirrored-seeds-617-630/slots/map-merged.md (four blind maps, HEAD bd0c54cfd7): #624 reproduces (A,B,C,D): withdrawal written before `loadSwapContext`, ideas only for never-deployed sites; the order is deliberate for never-deployed runs (C). `audit-core.ts` halts on any `challenge` row; closed chart dilutor-liveness locked challenge as terminal with no bypass (2026-10-18) (D). `render-sites.ts` `renderSites` runs every per-site check after every render and breaks the site loop on the first failure, so sites 9 to 15 never rendered (D). `admin-satellite-republish` opens a live site's cycle entry with a deployed baseline and no ideas (B,C). Options at the map: renderer-only rebuild skips liveness when `dilutors.json` is unchanged since the last passing audit (A,D); narrow deployed-site swap through the republish cycle entry (B,C); refuse before writing on deployed sites (A,B,C,D as part); render all then halt naming all failures (C,D).
