# Slot B final-shape findings: heading repeats

## F1. H1 needs role-specific section-root title data for affected sites and peers

**File:** `.claude/skills/write-satellite-content/scripts/verify-network.ts`, `CollectedSite`/`CollectedPage`, `collectAffectedCopy`, `collectPeerCopy` and the proposed heading floor.

**Evidence:** Better-than-training, inspected 2026-10-29. Collected pages retain heading text and `exempt_sentences`, but no distinct section-root title set. `collectAffectedCopy` combines root titles with the current page's display title before passing them to `collectPageCopy`. `collectPeerCopy` similarly computes `rootTitles` and then combines them with the page title. Those roles are lost in the returned collection. The existing exemption marks also include facts, quotations, claims and headings, so they cannot stand in for H1's narrower section-root exemption. The affected `SiteCtx` still has `chromeRoots`, but collected read-only peers do not carry an equivalent field.

**Fix:** Include retaining normalized, role-specific section-root titles for each collected site, including peers, in H1's collector changes. Reuse the titles already computed rather than rereading artifacts or inferring roles from heading text. Apply the exemption before building cross-site collision groups, consistent with the sentence floor's treatment of exempt occurrences. Extend 1a's fixtures to distinguish a real root title from an ordinary page title and cover an exempt peer occurrence. All of this stays inside verify-network and its existing tests.

## F2. H4.1a's repair/recheck proof must account for a stale bound verdict

**File:** `issues/chart/archetype-templates/slots/heading-repeats-final-shape.md`, H4.1a; `.claude/skills/write-satellite-content/scripts/verify-network.ts`, verdict loading after collection; `test/verify-network.test.ts`, verdict helpers.

**Evidence:** Better-than-training, inspected 2026-10-29. H4 says changing one heading clears the finding for both “on the next run.” The floor can recompute that result, but a body edit also changes the evidence hash. If a previously bound verdict remains, verify rejects it as stale before emitting a refreshed repairs envelope. The existing test helper `runVerify` handles this by writing a hand-written bound pass and rerunning; `runVerifyOnce` exposes the actual stale-verdict exit. A test that simply expects the next single invocation to emit an empty repair list would conflict with the unchanged gate.

**Fix:** Specify the criterion as clearing the floor collision on recomputation, with the normal verdict-refresh protocol preserved. Prove the real sequence using hand-written verdicts: produce the heading repairs, edit/rebind the changed page, verify the old verdict is stale, bind a fresh hand-written verdict to the new evidence, then assert neither affected page has a heading-repeat item. Keep paragraph routing and peer non-mutation assertions in that same integration proof. No paid model call or change to verdict handling is required.
