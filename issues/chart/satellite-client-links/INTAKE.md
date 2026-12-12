# Intake: satellite-client-links

## Scope

The client links satellite sites publish: one fixed text per link type (#1018), no way to move a live network's links to another page (#1048), and a slug that can end in a dash (#1049). No report holds an operator decision.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1018
- GitHub: Tamdoma/tamdoma-framework#1048
- GitHub: Tamdoma/tamdoma-framework#1049
- Operator: door message 2026-12-10, t4vv

## Source: operator door message 2026-12-10 (switch-on)

I just pulled another set of issues. You need to look at them, consolidate them, categorize them, and then you need to chart them out. When you're done, use Akrogon OOntext to start the pipeline. The watcher agent is in the w-framework tab. Use AGY Neon High as a slot B consultant, and also use Fable 5.2 Medium Effort as a slot C consultant. Full autopilot mode. Elegance, simplicity, and clarity. Be a systems thinker. Think about all the issues from the systems perspective. Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on. Look at all of the reinforcing and balancing loops, their targets, and all the signals. Look at how we can improve all of that.

## Source: Tamdoma/tamdoma-framework#1018

# Satellite client links get one fixed text per anchor type, so a 10-site network published "Longevity Medicine" on 3 homepages and "Good Gene" on 6 sites

Source: Tamdoma/tamdoma-framework#1018
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1018

Origin repo: MDConsultingNY/good-gene-medical

Unverified intake.

## Observation

In network `good-gene-chester-nj-2026-12` (satellite-network-v2, release d49e419) the client link used 3 texts across 10 sites: "Longevity Medicine" (partial_match, sites 3, 8, 9), "Good Gene" (branded, sites 2, 4, 5, 6, 7, 10) and "goodgenemedical.com" (site 1). The operator flagged the repeat at the human gate. Changing anchors afterwards had no supported route: editing `link-plan.json` and the brief changed the units' input revision, so 3 units went pending; `write-satellite-batch` is refused in content-review (`skill-not-allowed-in-phase`), so the network re-entered at content-writing and re-walked 10 phases. The new rank-page anchors on sites 6 and 7 then failed the build audit with `position_mismatch`, because the audit matches the anchor against the provider name in the ranked list; they were reverted, leaving 8 distinct texts.

## Location

`.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` lines 171-176 (`anchorText`), `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` line 157 (`effectiveClientAnchor`), `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` lines 138-152.

## Reproduction

Plan any network with more than one partial_match or branded site: every partial_match site gets `sitemap.niche` and every branded site gets the client name. Frequency: every network.

## Expected behavior

Each site's client link text differs across the network within its anchor type, and a network-level check reports repeated client anchor texts before the human gate.

## Urgency

Medium: identical money-link text across a network is a footprint. Workaround: hand-edit anchors and re-walk from content-writing (about 2 hours here); rank-placement anchors cannot vary.

## Suspected cause

Supported hypothesis: `anchorText()` returns `clientName` for branded and `sitemap.niche` for partial_match. Its comment says the writer rephrases partial anchors into evidence (`client_anchor_text`, honored by `effectiveClientAnchor` for partial_match only); writers left it unset on all 3 partial sites and nothing checks for or prompts a rephrase. Branded text has no variation path, rank placement ties the anchor to the provider name, and no network check compares client anchor texts across sites.
Whose view: both.
Files read: the three files above, installed copies at release d49e419 in the consumer, not the destination source.
Not inspected: the writer brief wording for `client_anchor_text`.
Related reports: none found covering this. Tamdoma/tamdoma-framework#348 (closed, position_mismatch from a heading name, different cause). Searched Tamdoma/tamdoma-framework, all states, limit 8 each: "partial_match anchor", "anchor text repeat", "same anchor", "anchor niche", "anchor_text sitemap.niche", "client_anchor_text", "anchor diversity", "rank anchor provider name", "position_mismatch"; plus the filing account's reports since 2026-12-02.

## Source: Tamdoma/tamdoma-framework#1048

# Satellite network: no supported route to move a live network's client links to a location page (network-plan halts PLAN_NETWORK_LIVE, then PLAN_DRIFT)

Source: Tamdoma/tamdoma-framework#1048
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1048

Origin repo: MDConsultingNY/good-gene-medical

Unverified intake.

## Observation

Network `good-gene-chester-nj-2026-12` has 10 sites, all live, and the ledger has no `update_cycles`. Every site's single client link points at `client.primary_site` (`https://goodgenemedical.com/`), for example `seo/satellite-network/good-gene-chester-nj-2026-12/site-1/04-content/link-plan.json` (`site_placement: home`, naked anchor `goodgenemedical.com` on the homepage body).

The client now wants every site's client link to point at the location page `https://goodgenemedical.com/contact/location/`. The per-site `client_target_url` setting does that, but the runbook (`.claude/workspaces/seo/satellite-network/runbook.md:13`) says it must be set before the network is bound. No operator route was found that changes the client link target on a live network.

## Location

`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (network-plan route), `admin-satellite-republish`, satellite-network-v2 blueprint on a deployed network.

## Reproduction

Read from code only, not run:
1. Add `client_target_url: "https://goodgenemedical.com/contact/location/"` to each site in `satellite-network-config.json` on a live network with no cycle history.
2. Run network-plan. It halts `PLAN_NETWORK_LIVE` ("deployed with no recorded cycle history"), `network-plan.ts:608`.
3. Opening a cycle per site with `admin-satellite-republish` and rerunning network-plan reaches `checkDrift` (`network-plan.ts:~347`). The homepage `04-content/link-plan.json` now differs from the deployed snapshot copy (link `url` changes), which is not a recorded dilutor swap, so it halts `PLAN_DRIFT`.

Frequency: any live network whose client asks to change the money page.

## Expected behavior

An operator route that changes the client link target URL on live sites (anchor and placement kept), replans `link-plan.json`, rerenders, re-audits and redeploys the affected pages, keeping the ledger and deployed snapshots consistent.

## Urgency

Blocks a client request on a live 10-site network (Good Gene). Known workaround: hand-edit the built homepages and redeploy outside the framework, which leaves the live sites out of step with the ledger and snapshots so later update cycles would halt `PLAN_DRIFT`. The operator rejected that workaround.

## Suspected cause

Suspected: `client_target_url` was added as a plan-time input only. The update path treats any change to a snapshot-covered `link-plan.json` beyond recorded dilutor swaps as drift, and there is no recorded "client target change" outcome like the one dilutor swaps have (`applyDilutorSwaps`), so a target change can't pass the drift check.

Whose view: agent.
Files read: `network-plan.ts` (lines ~300-360 `checkDrift`, 605-608 `PLAN_NETWORK_LIVE`, 1558 `effectiveTarget = client_target_url ?? clientUrl`), `.claude/skills/arch-plan-satellite-network/SKILL.md`, `.claude/skills/admin-satellite-republish/SKILL.md`, `runbook.md:13`, `satellite-ledger.ts:392-415` (origin check only). These are the vendored copies in the consumer repo at framework release `7b152ec2`.
Not inspected: whether render/deploy would accept a changed link plan after the drift check, and the full `checkDrift` body past line 360. The steps above were not run. A run would show whether republish plus network-plan really halts `PLAN_DRIFT`.
Related reports: none found (searched Tamdoma/tamdoma-framework, all states, "client_target_url", "PLAN_DRIFT live retarget", "client link live network", "location page target", limit 10 each).

## Source: Tamdoma/tamdoma-framework#1049

# satellite slugify can return a slug ending in '-' when the 50-character cut lands on a separator

Source: Tamdoma/tamdoma-framework#1049
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1049

`slugify` cuts at 50 characters after it trims hyphens. When character 50 falls right after a word break, the slug ends in `-`, which breaks the slug rule downstream.

Example: `slugify('Dr Jane Exampler Smiths, Foot and Ankle Specialist of Springfield')` returns `dr-jane-exampler-smiths-foot-and-ankle-specialist-`.

Same code in three places:
- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (`slugify`)
- `.claude/skills/write-satellite-content/scripts/update-units.ts` (`slugify`)
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`slugify`)

Fix: cut first, then trim.

```ts
.replace(/[^a-z0-9]+/g, '-').slice(0, 50).replace(/^-+|-+$/g, '')
```

Seen on a provider name during network-research. The workaround was renaming the provider.

## Agent findings

From the session map (issues/chart/verify-signal/slots/map-merged.md), not yet checked again:

- Agreed point 5: one home for slugify; a recorded target change through the update cycle that checkDrift accepts, url only.
- R7, #1018: A and C, one planning model call names each site's text and the repeat count prints as information; B, a pool plus a duplicate check.
- R12: B would land #1049 first; C would split #1048 out.
