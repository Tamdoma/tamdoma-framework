# Slot B disagreement-only rebuttal

All evidence dates below: 2026-10-21. BT = better-than-training direct source inspection; MK = proposed scope/dependency judgment. Source paths beginning with skills/ or hooks/ are under .claude/.

R1 — Material forks #350 misattributes “audit skips older pins” to B. My position: do not exempt a favicon-capable pin from artifact integrity. Decide capability-aware commit versus an explicit upgrade requirement; audit exemption would conceal missing linked PNGs. [BT] skills/dev-render-satellite/scripts/render-sites.ts renderSiteRecorded; skills/test-audit-satellite-network/scripts/audit-core.ts verifyFavicon; frozen renderers/1.8.4/render.js references favicon.png. [MK] Skipping checks is not equivalent to supporting the pin.

R2 — Material forks #352 “no new reads after attach” overstates my position. Discover and validate the expected CSP source before mutation, then still read and compare the served CSP after attach. A literal ban on new reads removes the proof this fix needs. [BT] skills/dev-cf-workers-deploy/scripts/deploy-core.ts readPublishedCspHeader, verifyServedCsp and their go-live call order.

R3 — External operations “Everything else local (A,B,C)” omits my #342 proof requirement. Local transcript fixtures prove parsing, not actual harness attribution/removal semantics. Obtain a real transcript or run an authorized harness add/remove/recheck and a subsequent parent stop before claiming the lifecycle works. [BT] hooks/infrastructure/effort-evidence.ts offerSignal/resolveHandbackOffer; hooks/infrastructure/hook-state-tracking.ts evaluateAgentStopBefore. [MK] No new model launch is necessary if an adequate real transcript already exists.

R4 — The supply list is materially incomplete for the chosen remote-build and login proofs. Include project deploy config/handoffs and registry, GitHub repo/transport/Builds connection, existing EmDash D1/R2/KV identifiers, pinned CLI/package versions, per-site OAuth app/callback and admin login, and replacement automation credential destination. These may already exist; operator need only supply missing items. [BT] skills/dev-cf-workers-deploy/scripts/deploy-core.ts attachEmdashGoLiveConfig; skills/dev-build-emdash/subroutines/launch/go-live-ready.md and go-live-checks.md; setup-claim.playwright.ts. [MK] A Cloudflare token and inbox alone cannot run the proposed end-to-end proof.

R5 — #353 “pattern holds” must mean only that the string-only pattern remains, not that main universally fails delivery. The plugin is absent here and current docs explicitly allow optional names. [BT] skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs; [Cloudflare Workers API, Interface](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/). [MK] Keep failure confirmation pending the exact-version live probe rather than counting the cause as verified.

## Split-table disagreements

S1 — #343/#346/#348: keep #348 separate from #343+#346. A reader seeing one title/message can pass while rank-placement auditing still fails. Shared semantic-section decisions require coordination, not a combined acceptance boundary; splitting reduces review size and permits independent delivery. [BT] render-page.ts heroModule/render404 versus audit-core.ts firstRankedListItem. [MK]

S2 — #344: retain the option to split functional mobile/header repair from aesthetic acceptance. Functional repairs have direct browser acceptance and can ship before a design producer or calibrated judge exists; combining them creates an unnecessary delivery dependency. [BT] skills/dev-render-satellite/templates/styles.ts; rendered-satellite-review.md “Step 2” versus “Step 3”. [MK]

S3 — #347/#349: keep separate. Rework transition and evidence invalidation can work while stale failed reviews remain misclassified, and freshness repair works without a gate rewind. Combining enlarges review and ties two independently useful fixes. [BT] admin-satellite-reject/scripts/resolve-gate.ts versus _shared/libraries/satellite-review-records.ts reviewFreshness. [MK]

S4 — #349/#355: keep separate. Build-bound review freshness and DOM focus traversal have different outcomes and test surfaces; neither fix needs the other. Combining delays either independently reviewable repair. [BT] satellite-review-records.ts reviewFreshness versus page-measure.mjs measureFocusOrder. [MK]

S5 — #345/#356: keep separate. Complete batch handoff paths and correct ignored-file snapshots concern different protocols and consumers. Shared spaces-in-path input does not create one outcome; separate fixes are smaller reviews with no dependency. [BT] prepare-rendered-review.ts prepareRenderedReview/batch-lane.ts emitDeclared versus checkout-guard-shared.ts snapshotIgnoredEntries. [MK]

S6 — #351/#352: keep separate. Sitemap alias classification and smoke preflight do not supply commit-bound remote-build CSP identity. A staging bring-up may unblock live CSP proof, but that is a proof dependency rather than one product outcome; independent implementation narrows risk around cutover. [BT] deploy-core.ts classifySitemapRoots/assertConfigSyncSmokeSettled versus readPublishedCspHeader. [MK]

S7 — #353/#354: keep separate. CMS email delivery also serves non-login mail; admin continuity can instead use the existing GitHub OAuth route. Making #353 universally precede #354 imposes a false dependency. [BT] EmDash go-live-ready/go-live-checks procedures and verify-go-live.ts OAuth checks; pattern-emdash-astro-config.mjs. [MK] Email is a dependency only when chosen as the site's continuity method.

All other split rows: none.
