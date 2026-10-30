# Page-weight rebuttal, Slot B

2026-10-29. Disagreements only, against `page-weight-merged.md`. Source rechecked at `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`. No new measurements.

## X1. Q2's presence-only guard can pass the original delivery defect

**Point:** The merge says the first-paint guard checks presence only.

**Correction:** Check candidate URLs and width descriptors against the published map, including the intended smaller candidates. A nonempty `srcset="/media/hero.webp 1920w"` plus `sizes` would satisfy a presence check while offering no smaller file. Inspect rendered DOM semantics, not exact attribute spelling or component imports. Respect an explicitly approved mobile candidate subset under X2. Keep a narrow-layout browser fixture that proves a smaller candidate was actually requested, without imposing that selection on every cover layout.

**Evidence:** T3, rechecked 2026-10-29: `.claude/skills/dev-build-astro/scripts/verify-first-paint.js:358` already visits every route and viewport, but currently checks visibility, not candidate delivery. The merged Q1/Q2 contract supplies candidate metadata, so that is the comparison authority. T3, `.claude/skills/dev-build-astro/libraries/performance-checklist.md:70`–`:86` makes selection layout-dependent. Presence alone proves neither smaller candidates nor their identity.

## X2. Q2 needs an explicit resolution tradeoff for cover heroes

**Point:** The proposed responsive list retains the largest source everywhere, yet the merge's cover-hero calculation shows the reported phone layout still selects it.

**Correction and answer to the gap:** Recommend an explicit, visually reviewed phone resolution cap for the affected cover hero: offer the existing candidates up to 1024 px through a mobile `<picture><source>` branch at the design's phone breakpoint. Keep honest painted-width `sizes` and actual width descriptors. The browser selects from that intentionally limited set. This accepts some upscaling instead of misrepresenting the layout.

Carry that choice through the canonical image data and shared image component. Apply it to both hero image layers and any preload. The final browser fixture must prove that the phone branch fetches the capped candidate without fetching the primary as well. Review the rendered crop, overlays and text at the actual phone DPR before accepting the quality tradeoff.

Do not silently apply this ceiling to every photo or encode it as a false `sizes="100vw"`. This is an additional contract decision for the reported cover case. If the operator declines the quality tradeoff, the chart cannot claim widths alone fix that hero's weight.

**Evidence:** T1, merged Q2, 2026-10-29: the reported hero paints about 1234 CSS px, requiring about 2160 source pixels at DPR 1.75. Its reported 1024-phone experiment improved performance while accepting upscaling under the scrim. These reporter results remain unverified. T3, rechecked 2026-10-29: `performance-checklist.md:72` requires painted-width sizing, `:84` prohibits multiplying by DPR, and `:86` records the 1920 producer ceiling. The calculation explains why adding smaller widths without limiting the mobile candidate set leaves this case unchanged. The proposed cap still needs real visual and network proof.

## X3. Q3's “none” leaves the early-feedback request unanswered

**Point:** A/C recommend no early measurement because only the placed role knows the budget.

**Correction:** Mockup review already has the placed image, viewport and layout. Record the selected above-fold image URL and bytes in that existing pass, then include the hero budget comparison in its review decision. No new Lighthouse phase or intake-wide hold is needed. The absence of role knowledge at intake does not justify omitting measurement after mockup placement.

Q1/Q2 cannot establish a byte ceiling. Fixed dimensions and q80 can still produce a heavy photo. If early feedback is being removed from scope, state that explicitly instead of treating responsive widths as its replacement.

**Evidence:** T3, rechecked 2026-10-29: `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs:139` captures the existing viewport set, and `:150` already performs extra page reads. `performance-checklist.md:232` supplies role-specific mobile/desktop hero budgets. T1, merged Q3, 2026-10-29: the alternative already identifies this existing measurement pass and the conflicting generic hero budget. This is a review measurement where placement is known, not a new pool admission gate.

## X4. Q5's probe and best-of-three do not establish a load-safe verdict

**Point:** The merge concludes that A's warning-free busy-host probe does not catch the reporter's case, then proposes best-of-three with every remaining low score classified as `LIGHTHOUSE_FLOOR`.

**Correction and answer to A's measurement:** Withdraw my earlier recommendation of the slow-host warning as a sufficient solution to #482's load case. A's probe demonstrates the limitation I identified: a busy host can remain well above 1000. However, it does not reproduce the reported score distortion. The merged measurement gives no same-build idle/contended score comparison, and its CPU pressure measurement was taken at a different load. A high load average alone establishes neither CPU contention nor a false score.

Best-of-three is a bounded noise policy, not an environment classifier. Three measurements taken during sustained contention can all remain distorted. Do not describe their maximum score as load-corrected or infer that three failures prove a site defect. Python timing guidance about interference adding duration does not establish that a Lighthouse page has no other sources of score variation.

Before locking Q5 as fixed, run the same representative build under quiet and controlled contention, using the same compression/server/browser settings. Record scores, TBT, benchmark indexes, warnings and pressure over each navigation. Show which proposed rule prevents a distorted measurement from becoming a site-repair instruction. If neither warning classification nor retries handles that case, keep Q5 unresolved rather than invent a threshold. A known unsuitable run remains unverified until a usable measurement is available.

**Evidence:** T3, rechecked 2026-10-29: installed Lighthouse 12.8.2 `core/gather/driver/environment.js:28` and `:83`–`:102` implement an underpowered-host warning at index ≤1000, not a general contention detector. T3, [Lighthouse 12.8.2 variability guidance](https://github.com/GoogleChrome/lighthouse/blob/v12.8.2/docs/variability.md), checked 2026-10-29, identifies resource contention, page nondeterminism and browser variation, and recommends isolation plus repeated measurements. It permits aggregate policies including min/max, but does not claim any aggregate detects sustained contention. T3, A's measurement as recorded in merged Q5, 2026-10-29: index 4913.5 with no warning at load 25.3 on 32 cores proves warning absence in that run. It does not prove the reporter's 52/71/81 behavior was reproduced.
