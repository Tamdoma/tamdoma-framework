# Design: client-link-target

## Binding decisions, verbatim

From issues/chart/satellite-client-links/forks/client-links.md `## Taken` (A's picks under Full autopilot, not operator words):

> 2a. Reason: signpost 1a: an update run keeps the recorded link plan, as it already keeps the persona and dilutors, and sets only the target URL. The recorded plan is the deployed snapshot's, or the site's own saved file when it was never deployed, the same choice the update-input check makes. So no link is re-derived on an update run, no anchor is assigned, and the link-plan branch of `checkDrift` goes. `PLAN_NETWORK_LIVE` unchanged. A different origin is still refused. Link text on a live site is not carried. Rejected: 2b (a new idea kind in five files for a value the config holds), 2c (the 1a texts would make every live network halt), `--refresh` (rewrites copy to move a URL), a script rewriting live pages (breaks body hashes and judgments).
>
> 2a lands before 1a: without it, 1a's texts would halt every live network's next update.

From issues/chart/verify-signal/forks/signposts.md `## Taken`, session direction:

> A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a 3a 4a.
>
> The session removes causes and closes dead reports first, and keeps settled rules unless their reason no longer applies. It gives up quick guard checks. Traps avoided: 1a growing stop-and-repair rounds; 2a re-sorting old noise; 3a undoing a fix by accident; 4a landing work through a false red.

Operator, 2026-12-10, every chart: "Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on."

Excluded here: the rest of that fork (1a, the link words) belongs to the client-link-texts leaf; #1049 belongs to satellite-slug-cut.

Standing design: /home/ivan/.akrogon/releases/5d5312427a4438c717aaf3db9a46ff1bc753ec84/skills/chart-issues/assets/standing-design.md. Here: every criterion has one right answer, so scripts decide and no model session is run. The existing planner, verify and finalize fixtures reach each criterion; no browser, no outside call.

## Leaf architecture

- Owned: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` and its SKILL.md lines on the update path; in `.claude/skills/write-satellite-content/scripts/`, `verify-network.ts`, `finalize-network.ts` and the `client_link_missing` remedy in `finding-records.ts`; `.claude/workspaces/seo/satellite-network/runbook.md`.
- `planSites`, update run: the link plan is read from `snapshot.tree_root`, else the site root. `client_url` and each `pages[].client_link.url` become `client_target_url ?? primary_site`. `planSitePlacements`, `assignSiteAnchors` and `allocateSiteLinks` are not called. A fresh plan writes the same link plans as today.
- Dead code goes with it (C): a fresh plan always covers every site, so it has no peers, and only a fresh plan now assigns anchors. The peer charge has no caller left: `usedByPeers`, `usedSoFar`, `peerCapacity`, `PeerPlanState.drawnAnchors`, the link-plan read in `peerState`, the peer half of `placementInputs`, and the peer lines of `anchor-allocation.md`. Their unit tests in `network-plan.test.ts` ("the #631 shape", "peers holding every desired branded", "a partial_match deficit with a peer home", "spent peers leave the deficit") go with the behavior they describe.
- The append block adds emitted pages to `linkPlan.pages` without a filter; a kept plan already holds earlier ones, so it needs the same "not already recorded" filter the dilutors have.
- `checkDrift`: the link-plan file leaves the comparison entirely. Dropping it from the page-map branch alone would send it to the whole-file compare at the end of the loop. (B) The test "an update replan halts PLAN_DRIFT on a snapshot-covered link-plan whose recorded anchor differs" states the old rule and goes; "a PLAN_DRIFT on the second affected site leaves every final path untouched" uses link-plan drift only as its trigger and needs another one.
- Criterion 3: `satellite-ledger.ts` only holds `client_target_url` to `primary_site`'s origin, so a changed `primary_site` would pass. The existing `PLAN_UPDATE_INPUT_REFUSED` block is the place.
- `authoredClientLinkFindings` counts links by host. On the page that should hold the link, the link must be the planned URL. Any other client-host link on that page stays a `client_link_extra`, so a repair that keeps both links fails. (B) The repair then runs as today, and its brief already takes the link from the plan; the remedy says to keep the copy when only the address changed.
- `manifestEntry` reads `brief?.client_link ?? planPage?.client_link`. The plan is the only source. Left as is, a stale brief drops the link from the manifest and `body-binding.ts` refuses the page.
- `checkPage` in verify takes `clientUrl` from the manifest row, then the brief, then the dossier. It reads the site's link plan instead, as the ranked-list check already does. A page not yet repaired then also reports its old link as unplanned, which lands in the same links repair. (B,C)
- `dilutor-opener.ts` (`assertFitCurrent`) hashes the whole live config, so any config edit makes the next dilutor swap halt `PLAN_FIT_STALE`. That is today's rule and stays; only the runbook names it.
- `PLAN_NETWORK_LIVE` and `republish.ts` are unchanged.
- A repaired home page can make its photo placement stale (`PHOTO_PLACEMENT_STALE`); the photo gate's existing route owns that.
- Excluded: link words on a live site; `planned_link_missing` on a footer site's added pages (recorded in the chart, not proven).
