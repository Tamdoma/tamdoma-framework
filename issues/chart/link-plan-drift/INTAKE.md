# Intake: link-plan-drift

## Scope

Satellite link and dilutor plans stay consistent with the drawn sitemap, the assembly brief schema and withdrawn dilutors across reruns, repairs and swaps (#572, #573, #574).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#572
- GitHub: Tamdoma/tamdoma-framework#573
- GitHub: Tamdoma/tamdoma-framework#574
- Operator: door pane t3k 2026-11-08T12:22Z (chart-issues arguments)

## Source: Tamdoma/tamdoma-framework#572

# Satellite repair briefs carry client_link.body_link_planning, so assemble-page.ts rejects them with ASSEMBLY_BRIEF_SCHEMA_INVALID

Source: Tamdoma/tamdoma-framework#572
URL: https://github.com/Tamdoma/tamdoma-framework/issues/572

Origin repo: MDConsultingNY/cosmediclasermd

Unverified intake.

## Observation

In satellite-network-v2, content-verify repair round 3 (network annarbor-medspa-2026-q4, framework release f06a7fc7), `assemble-page.ts` rejected two repair briefs with `ASSEMBLY_BRIEF_SCHEMA_INVALID`. The cause was an extra field, `client_link.body_link_planning`. The briefs were:

- `site-7/04-content/briefs/repairs/acne-scar-treatment-options-compared.json`
- `site-6/04-content/briefs/repairs/skin-tightening-devices-compared.json`

The prep briefs for the same pages assemble fine. The batch workers fell back to assembling against the prep briefs.

## Location

write-satellite-content verify route, repair-brief writer. `assemble-page.ts` brief schema. `arch-plan-satellite-network/scripts/link-allocator.ts:356` emits `body_link_planning`.

## Reproduction

Run content-verify on a network where a page with a body client link needs a repair. Then run the repair batch, which calls `assemble-page.ts` against the repair brief. It happened on every repair brief for a page with body link planning.

## Expected behavior

Repair briefs pass the same assembly schema as prep briefs.

## Urgency

Medium. Repair rounds only finish because workers assemble against the stale prep brief, so the repair-specific brief content is not used. Workaround: assemble against the prep brief.

## Suspected cause

The repair-brief writer copies the link-plan `client_link` object verbatim, including the planner-only `body_link_planning` field. The prep-brief writer strips that field, and the assembly brief schema rejects unknown keys.
View: agent.
Files read: `arch-plan-satellite-network/scripts/link-allocator.ts`, the two repair briefs and their prep briefs.
Not inspected: the exact repair-brief writer source line. A repair brief built without `client_link` would disprove this.
Related reports: none found (Tamdoma/tamdoma-framework, search "body_link_planning repair brief", all states, limit 20).

## Source: Tamdoma/tamdoma-framework#573

# predeploy-dilutor-swap reserves every remaining candidate for each swap, so a second swap on the same site halts PREDEPLOY_NO_CANDIDATES

Source: Tamdoma/tamdoma-framework#573
URL: https://github.com/Tamdoma/tamdoma-framework/issues/573

Origin repo: MDConsultingNY/cosmediclasermd

Unverified intake.

## Observation

In satellite-network-v2 (network annarbor-medspa-2026-q4, framework release f06a7fc7), the operator withdrew 8 off-topic dilutor URLs with `predeploy-dilutor-swap.ts`, one per run. Five swaps succeeded. Then the Kybella swap halted with this error:

`PREDEPLOY_NO_CANDIDATES: site-10 replace kybella eligible_on_citing_pages=24 after_linked=24 after_cap=0 after_reserved=0 pages=contact`

An earlier pending dilutor_refresh idea for site-10 held 23 `candidate_urls`. That covered every URL the page could still use. Widening dilutor eligibility did not help, because any second swap on the same site still finds every candidate reserved. Separately, verify-network ignores `withdrawn_dilutors`, so the withdrawn Kybella URL stays linked on 9 pages and nothing flags it.

## Location

`predeploy-dilutor-swap.ts`, the candidate reservation step for pending dilutor_refresh ideas. verify-network handling of ledger `withdrawn_dilutors`.

## Reproduction

1. Withdraw dilutor A from a site with `predeploy-dilutor-swap.ts`. This opens a pending idea that reserves the site's candidates.
2. Before that idea resolves, withdraw dilutor B on the same site.

The second run halts `PREDEPLOY_NO_CANDIDATES`. It happens every time the first idea's pool covers the remaining eligible URLs.

## Expected behavior

Each swap reserves only the candidates it needs, or the same-site pending ideas share one pool. Either way, several withdrawals on one site can resolve in one update cycle. verify-network should fail or warn when a page still links a withdrawn dilutor.

## Urgency

Medium. A withdrawn off-topic citation cannot be replaced and stays published. Workaround: resolve the first swap through a full content-verify cycle before you start the next one. This was not tried here.

## Suspected cause

Each swap writes the whole eligible candidate pool into its idea's `candidate_urls`, and later swaps exclude all reserved URLs. The reservation is per idea, not per needed replacement.
View: agent.
Files read: `predeploy-dilutor-swap.ts` halt path, ledger update cycle `predeploy-dilutor-swap-20261106T142506Z`.
Not inspected: the verify-network source for `withdrawn_dilutors`. An idea that reserved only one candidate would disprove this.
Related reports: Tamdoma/tamdoma-framework#551 (same-site pending-candidate exclusion, a different symptom), #543 (dilutor swap candidate pool). Search "predeploy dilutor swap", all states, limit 20.

## Source: Tamdoma/tamdoma-framework#574

# network-plan rerun keeps the recorded link-plan.json and dilutors.json after redrawing a sitemap, so review-site link plans name removed pages and the run reports success

Source: Tamdoma/tamdoma-framework#574
URL: https://github.com/Tamdoma/tamdoma-framework/issues/574

Origin repo: MDConsultingNY/younger-you-aesthetics

Unverified intake.

## Observation

On satellite-network-v2 network `younger-you-sacramento-2026-11` (framework release f06a7fc7), the review-site providers changed after the first network-plan: an operator_ranking was added and three unverifiable providers were swapped out. The network-plan rerun redrew `03-ia/sitemap.json` for review sites 5, 6 and 7, but reloaded their recorded `04-content/link-plan.json` and `04-content/dilutors.json` unchanged (git showed both files untouched by the rerun commit). Their page slugs no longer matched the sitemaps:

- site-5: link plan held `healthyglow-by-lima`, `elevate-laser-spa`, `pura-vida-bella-aesthetics`; sitemap held `pretty-please-aesthetics`, `destination-aesthetics-medical-spa`, `laser-skin-surgery-center-of-northern-california` instead.
- site-6: 5 stale and 5 missing provider_review slugs. site-7: 3 stale and 3 missing.

network-plan exited 0 and recorded a `completed` network-plan entry. The new provider pages were then written without dilutor links. content-verify later halted `VERIFY_PLANNED_PAGES_MISSING: site=site-5 slugs=healthyglow-by-lima,elevate-laser-spa,pura-vida-bella-aesthetics`. Rerunning network-plan again, after dilutor-fit had been rebound to the new sitemaps, wrote byte-identical link plans, so the mismatch could not clear.

## Location

`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, recorded-plan branch `if (!updateRun && isPlanRecorded(ledger))` around line 1071 (planSites). Related ordering: `arch-discover-providers` finalize/dilutor-fit through `.claude/skills/_shared/scripts/site-draws.ts` (recorded fit binds the recorded `03-ia/sitemap.json`).

## Reproduction

1. Plan a network with review_or_comparison sites (network-plan completed).
2. Re-enter at foundation-init and rerun network-research with a changed provider set (here an operator_ranking plus provider swaps), then network-plan.
3. Compare page slugs in `site-N/04-content/link-plan.json` and `dilutors.json` against `site-N/03-ia/sitemap.json` on the review sites: they differ, and network-plan reported success.

Seen on all three review sites, every rerun.

## Expected behavior

A network-plan rerun leaves `link-plan.json` and `dilutors.json` covering exactly the drawn sitemap pages, or halts naming the mismatch.

## Urgency

High for any network whose providers change after planning: client and dilutor links are planned for pages that no longer exist, new pages get none, and the run reports success. Workaround used: patch locally (below), then rerun dilutor-fit, network-plan, content-prep and the writing lane.

## Suspected cause

The recorded-plan branch reloads the recorded 04-content pair whenever a plan is recorded and no update cycle is open, to avoid restamping `generated_at`/`verified_at`. It never compares the pair's pages to `state.drawnSitemap.pages`, and no later check in network-plan does. Contributing: dilutor-fit binds the recorded sitemap, so after a provider change the fit is judged against the old pages until network-plan has redrawn them, which makes a second fit and plan pass necessary.
View: both (reporter and agent).
Files read: `network-plan.ts` (planSites, recorded-plan branch), `link-allocator.ts` (LinkPlanFile, DilutorsFile), `site-draws.ts` header (recorded fit binds the recorded sitemap).
Not inspected: whether other recorded-plan reuses in network-plan have the same gap. A recorded pair that is rebuilt when slugs differ would disprove this.
Related reports: Tamdoma/tamdoma-framework#547 (network-plan keeps recorded sitemap titles on re-plan, same keep-recorded pattern), #468 (stale 04-content files after a re-plan drops pages), #572 (adjacent repair-brief defect seen in the same run). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-04 (limit 30), "network-plan link-plan" (limit 10).

## Proposed fix

Requested by the reporter. Applied locally: `bun test ./.claude/skills/arch-plan-satellite-network/test/` gives 214 pass and 1 fail. The failure, artifact-contracts "the write-network-link-plan copy is gone and no file references its path", fails the same way without the patch. After the patch the rerun rebuilt only the sites 5-7 pairs, and sites 1-4 and 8-10 stayed byte-identical. Reuse the recorded pair only when both files' slugs equal the drawn sitemap slugs in order, otherwise reallocate from eligibility:

```diff
diff --git i/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts w/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts
index edd3ab36b..088e2ab5c 100644
--- i/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts
+++ w/.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts
@@ -1065,17 +1065,30 @@ async function planSites(
       // Fresh: each drawn page draws from its judged eligible set. Update: the
       // live dilutors file is the only source, kept verbatim. A recorded-plan
       // rerun preserves the recorded 04-content pair so generated_at and
-      // verified_at do not restamp over identical content.
+      // verified_at do not restamp over identical content, but only while
+      // the pair covers exactly the drawn sitemap pages; a redrawn sitemap
+      // (for example after a provider change) reallocates the pair.
       let linkPlan: LinkPlanFile;
       let dilutors: DilutorsFile;
-      if (!updateRun && isPlanRecorded(ledger)) {
+      const recordedPair: { linkPlan: LinkPlanFile; dilutors: DilutorsFile } | null = (() => {
+        if (updateRun || !isPlanRecorded(ledger)) return null;
         try {
-          linkPlan = loadLinkPlan(join(root, '04-content', 'link-plan.json'));
-          dilutors = loadDilutors(join(root, '04-content', 'dilutors.json'));
+          return {
+            linkPlan: loadLinkPlan(join(root, '04-content', 'link-plan.json')),
+            dilutors: loadDilutors(join(root, '04-content', 'dilutors.json'))
+          };
         } catch (error) {
           if (!(error instanceof ArtifactLoadStop)) throw error;
-          halt(error.code, siteId + ': ' + error.message);
+          return halt(error.code, siteId + ': ' + error.message);
         }
+      })();
+      const drawnSlugs: string = state.drawnSitemap.pages.map((page) => page.slug).join('\n');
+      const pairMatchesSitemap: boolean = recordedPair !== null
+        && recordedPair.linkPlan.pages.map((page) => page.slug).join('\n') === drawnSlugs
+        && recordedPair.dilutors.pages.map((page) => page.slug).join('\n') === drawnSlugs;
+      if (recordedPair !== null && pairMatchesSitemap) {
+        linkPlan = recordedPair.linkPlan;
+        dilutors = recordedPair.dilutors;
       } else {
         const fitted = eligibility.get(siteId);
         const siteDilutors = fitted === undefined
```

## Source: operator door pane t3k 2026-11-08T12:22Z

Check the new pulled issues. Use slot b (codex) consultant, consolidate all of them, find systemic problems together, and then chart it out. Full autopilot mode (signposts autopilot, too). w-framework herdr tab is the watcher so nudge it when you're done. Do all the charts.

## Agent findings

Shared opening map with A/B attribution: issues/chart/ended-child-launches/slots/map-merged.md (section link-plan-drift, and Systemic classes).
