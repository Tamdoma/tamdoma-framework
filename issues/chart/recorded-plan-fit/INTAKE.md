# Intake: recorded-plan-fit

## Scope

An already-planned satellite network, including one planned before the disjoint-QA rule (#462), can repair a dead or over-shared dilutor through the runbook remedies, because dilutor fit judges the network's recorded pages instead of redrawing them. #510's repair path is covered here; its identity stays in satellite-walk-unblock's intake and is closed when this chart delivers.

Merged map chart 3.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#523
- GitHub: Tamdoma/tamdoma-framework#524
- Operator: door pane wA:pMT 2026-11-02T18:26:29Z

## Source: Tamdoma/tamdoma-framework#523

# Dead dilutor blocks a never-deployed satellite network: predeploy-dilutor-swap halts PREDEPLOY_NO_CANDIDATES and the fit cannot be widened (pools check FROZEN_POOLS_INVALID, fit STALE pages)

Source: Tamdoma/tamdoma-framework#523
URL: https://github.com/Tamdoma/tamdoma-framework/issues/523

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

Network `dr-v-wellness-2026-q4` has 10 sites and has never been deployed. It runs framework release 521ffe4a.

1. The dilutor `https://www.endocrine.org/patient-engagement/endocrine-library/menopause` returns HTTP 503. The whole endocrine.org origin answers `503 Service Unavailable` from Cloudflare, and it has done so over several days, rechecked 2026-11-02. The URL is cited on 7 sites (1, 2, 5, 6, 8, 9, 10), so `network-build` halts `NETWORK_BUILD_FAILED site=site-1` on the outbound-reachability audit.
2. The runbook remedy `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts dr-v-wellness-2026-q4 https://www.endocrine.org/patient-engagement/endocrine-library/menopause` halts `PREDEPLOY_NO_CANDIDATES: site-5 has no eligible replacement for https://www.endocrine.org/patient-engagement/endocrine-library/menopause`. It wrote nothing: no `update_cycles` entry was opened.
3. The runbook says to widen fit by rerunning arch-discover-providers `finalize/dilutor-fit`, with its citations step first. Read-only preflights on this network give:
   - `build-pools.ts --network-config <cfg> --output-dir <00-network> --check` → `HALT: FROZEN_POOLS_INVALID: qa-questions.json: size 52 below need 64` (exit 1)
   - `dilutor-fit.ts --check --network-config <cfg> --output-dir <00-network>` → `STALE pages` (exit 1)

`00-network/citations.json` holds 67 unique URLs for 10 sites. The network was planned 2026-10-19.

## Location

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`, candidate filter around lines 43-73
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts`, `maySiteTakeUrl` and the per-URL site cap
- `.claude/workspaces/seo/satellite-network/runbook.md`, the `predeploy_dilutor_swap` and `rebalance_dilutors` paragraphs
- `.claude/skills/arch-discover-providers/SKILL.md`, build-pools preflight exit codes and `finalize/dilutor-fit`

## Reproduction

1. Plan a satellite network with dilutors shared up to the per-URL cap across sites. Here the network was planned before the release that tightened QA pool sizes.
2. One cited dilutor origin goes down before deploy.
3. Run `predeploy-dilutor-swap.ts <network> <url>`. It hits `PREDEPLOY_NO_CANDIDATES`.
4. Run the pools and fit `--check` preflights. They give the halts above.

Frequency: every run while the external site is down.

## Expected behavior

Not provided by reporter. Expected from the runbook: a dead dilutor on a never-deployed network has a supported path to a replacement, or to widening the candidate pool, so `network-build` can pass.

## Urgency

The network is blocked at `network-build` after content, photos, designs and three rendered-review rounds. It has no supported path while endocrine.org stays down. Workaround in use: poll endocrine.org every 30 minutes and rebuild if it returns 200. Hand-removing the link from 7 sites' bodies is the only other option, and it is out of lane.

## Suspected cause

Supported hypothesis. The main condition is in the swap: a candidate must be eligible on every citing page of the site, must not already be linked there, and must pass `maySiteTakeUrl`, meaning it is on fewer than `DILUTOR_MAX_SITES_PER_URL` sites. For site-5, every URL eligible on all its citing pages already sits at the cap, so the set is empty. The contributing condition is that the remedy for an empty set is to widen fit. On a network planned before the newer QA pool rules, that route is closed: the pools preflight rejects the frozen `qa-questions.json` (52 is below the need of 64), and the fit check reports `STALE pages`. This is the same widen-fit dead end #510 describes for `rebalance-dilutors`, reached here through the predeploy swap.

Whose view: agent.

Files read: `predeploy-dilutor-swap.ts` (lines 43-73), `dilutor-contract.ts` (`maySiteTakeUrl`, lines 117-121), runbook.md (lines 47-49), arch-discover-providers SKILL.md (routes and preflight text), plus `00-network/dilutor-eligibility.json` and `citations.json` for this network. These are the consumer's installed framework snapshot (release 521ffe4a), not the destination source.

Not inspected: whether a lower cap applies per site, and whether other sites' swaps would also come up empty after site-5. A new release that lets `predeploy-dilutor-swap` drop a dead dilutor without replacement, or lets fit widen on old networks, would change this.

Related reports: Tamdoma/tamdoma-framework#510 (open), the same widen-fit dead end through rebalance-dilutors on another network. #362 (closed) added the predeploy swap route that halts here. #502 (closed) covers shared dilutor sets and re-planning. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-31` (limit 30) and "predeploy dilutor swap" (limit 8).

## Source: Tamdoma/tamdoma-framework#524

# Suspected root cause: networks planned before the disjoint-QA pool rules cannot widen dilutor fit, so every fit-widening remedy (rebalance, predeploy swap) dead-ends

Source: Tamdoma/tamdoma-framework#524
URL: https://github.com/Tamdoma/tamdoma-framework/issues/524

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

Two consumer networks report the same dead end through different remedies. In both, the runbook's "widen fit first" step cannot run.

- #510 (`apollo-house-nyc-2026-q4`, release 083f4c5a): `rebalance-dilutors.ts` halts `REBALANCE_NO_CANDIDATES`. Then `dilutor-fit.ts --preview` halts `DILUTOR_FIT_PREVIEW_FAILED: site-9: QA_TOPIC_POOL_TOO_SMALL`, and `--check` prints `STALE pages`.
- #523 (`dr-v-wellness-2026-q4`, release 521ffe4a): `predeploy-dilutor-swap.ts` halts `PREDEPLOY_NO_CANDIDATES`. Then `build-pools.ts --check` halts `FROZEN_POOLS_INVALID: qa-questions.json: size 52 below need 64`, and `dilutor-fit.ts --check` prints `STALE pages`.

Both networks were planned in mid-October 2026, before the release that added disjoint cross-site QA draws (#462).

## Location

- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, around lines 890-905: the frozen pool size check against `file.need`
- `.claude/skills/_shared/scripts/site-draws.ts`, around lines 800-830: `previewSiteDraws` passes `excluded_qa` (question, topic and geo-scope slugs) into `generateSitemap`
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts`: `--preview` and `--check`
- `.claude/workspaces/seo/satellite-network/runbook.md`, lines 47-49: the `predeploy_dilutor_swap` and `rebalance_dilutors` remedies, which both say to widen fit through `finalize/dilutor-fit`

## Reproduction

1. Plan a network with several `local_qa` sites on a release before #462, so the sites share QA questions and topics.
2. Update to 083f4c5a or later.
3. Hit any dilutor remedy that needs more candidates: rebalance (#510) or a dead dilutor swap (#523).
4. Follow the runbook to widen fit. The pools preflight or the fit preview halts on the QA pool, and the fit check reports `STALE pages`.

Seen on 2 of 2 such networks.

## Expected behavior

Not provided.

## Urgency

Every pre-#462 network loses its only sanctioned dilutor repair path. #523 blocks `network-build` while an external dilutor is down. #510 leaves the dilutor-overlap and shared-QA fingerprint unrepairable. Known workaround: wait for the external site to recover (#523). None is known for #510.

## Suspected cause

Supported hypothesis, suspected. The main condition is that the newer draw rules re-derive each site's QA pages from the frozen pools with cross-site exclusions (`excluded_qa` in `previewSiteDraws`) and raise the required QA pool size checked by `build-pools.ts` (`size < file.need`). A frozen pool sized under the old rules then fails both checks. The contributing condition is that the fit-widening step required by both remedies runs that same preflight and draw preview, and no entry phase or route allows a redraw or a pool refill for an already-planned network. Each remedy therefore stops at the same point. The evidence covers two networks; whether other pool kinds hit the same limit is not shown.

Whose view: agent.

Files read: `build-pools.ts` (lines 880-905), `site-draws.ts` (lines 800-830), `predeploy-dilutor-swap.ts` (lines 43-73), `dilutor-contract.ts` (`maySiteTakeUrl`), runbook.md (lines 47-49), plus the #510 body. These are the consumer's installed snapshot (release 521ffe4a), not the destination source.

Not inspected: how `file.need` is computed for `qa-questions.json`, and the #462 change itself. A redraw route for old networks in a newer release would disprove the "no route" part.

Related reports: Tamdoma/tamdoma-framework#510 (open), the rebalance case of this condition. #523 (open), the predeploy-swap case. #462 introduced the disjoint-QA rule. #282 (closed) is an earlier build-pools sizing check, related but different. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-31` (limit 30) and "QA pool dilutor fit" (limit 8).

## Source: operator door pane wA:pMT 2026-11-02T18:26:29Z

"Analyze the pulled issues, consolidate them and chart them out. Elegance, clarity and simplicity. All the fixes need to be done in the context of systems thinking: can we make something simpler, remove redundant code that breaks things, etc, instead of just cramming more and more code and patching to infinity. Use slot b consultant (codex), slot c consultant (pi) and slot d consultant (agy). Use autopilot mode."

## Agent findings

Shared opening map (blind maps A, B, C, D merged with attribution, one rebuttal per peer): issues/chart/fixture-clock/slots/map-merged.md, with map-B.md, map-C.md, map-D.md, rebuttal-B.md, rebuttal-C.md, rebuttal-D.md beside it.
