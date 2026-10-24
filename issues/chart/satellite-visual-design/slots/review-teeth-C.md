# Fork notes C: review-teeth

Blind, main 042d4644d, 2026-10-21. Tiers: T1 code read directly at main; T2 chart records (taken forks, merged map, carries); T3 outside practice not fetched this session.

## Q1. How the review fails plain or alike

Pick: 1b, measured profile checks plus a narrow named-evidence pair judgment routed to `assignment` repair.
- Reason: the measured half proves the recorded profile actually rendered, which closes today's empty-token failure mode. The judgment half is the only part that can fail "looks alike" as a visual fact, under the existing discipline: named peer, named captures, no evidence means no fail.
- Cost: profile must become repairable end to end before the judgment may fail anything. Today an `assignment` finding carries slots over the five variant slots only (T1 below), so writer, records schema, verify merge, and repair consumer all change together. Judgment also varies between review sessions; the named-evidence rule and a deterministic repair (change profile, rebuild, recapture) are what keep that variance from looping the gate.

Rejected:
- 1a measured only: its P2 half is tautological under the taken design-profiles 3a. Assignment already guarantees a different profile per site, so "pair sharing a profile fails" re-checks that the spreader ran, exactly as today's P2 re-checks the slot-pair spread while look-alike sites pass. 1a also cannot fail two different profiles that render near-identically (same font family, close spacing), and it cannot fail a plain profile at all: measured checks prove the profile applied, not that it is good. Under 1a the only plain-guard left is profile acceptance in code review (design-profiles Taken Q5), which never sees a real network's content.
- 1c blocking similarity score: reopens simplify Q11, whose condition is unmet. No operator-labelled pairs file exists for `calibrate-similarity.ts` to run on (searched the audit skill, 2026-10-21), and the metric scores normalized DOM tag shingles (`network-near-similarity.ts`, header comment) - structure, not look. Two sites in different profiles share most tags; two in the same profile with different modules differ. A blocking score would fail and pass on the wrong axis, with no named repair mapping from score to change.

Evidence:
- T1 `apply-review-repair.ts:1-10,50`: repair merges `assignment` findings into one slot map over `VARIANT_SLOTS`, rewrites the assignment with source `review`, re-renders, audits, and recaptures. The route exists; profile is not yet a thing it can carry.
- T1 `verify-rendered-review.ts:199-293`: assignment and chrome findings become repair entries in `repairs.json`; `module_defect` halts and `page_content` or `photo` findings block with no repair file. So a judgment fail must land as `assignment` (or `chrome`) or it strands the site, confirming the carries note.
- T1 `_shared/libraries/page-measure.mjs` measured return (overflow, console errors, `fonts_rendered`, contrast pairs, focus order, js-off and reduced-motion visibility): no computed font-family, spacing, or radius fields exist today. Both 1a and 1b need a capture extension before "checks from computed styles" is measured rather than eyeballed.
- T2 design-profiles Taken 3a: different profile per site, recorded holders reserve first, exhaustion halts. This guarantee is what makes 1a's P2 half empty and what a profile repair must respect.
- T2 rendered review rubric Step 3 (carries): no named evidence means no P2 fail, and every compared peer is listed with its capture hash. 1b inherits both rules unchanged.

Pitfalls:
- Reviewer-chosen replacement profile collides with a third site: removed by routing the repair through the occupancy-aware spreader. The reviewer names the failing pair and evidence; the spreader picks the new profile with recorded holders reserved, as variant respread already works.
- One site's profile change stales every peer review that cited its capture hash, so one repair can force a network-wide re-review. Removed by stating the re-review scope in the leaf and budgeting sessions for it, not discovering it at `PEER_REVIEW_STALE`.
- Judgment from single PNGs read one peer at a time is weak sameness evidence. Removed by giving the reviewer the side-by-side contact sheet per page kind as a capture artifact (the design-profiles Taken contact sheet is a leaf-report item, not a review input; this fork must build its own or reuse that output deliberately).
- Computed-style checks drift into judgment in measured clothing. Removed by named measured fields with exact expected values from the recorded profile (computed heading and body family, root spacing and radius tokens), failing on mismatch only.
- "Plain" is a single-site property, and 1b only judges pairs. A network of five distinct but dull profiles passes 1b. That gap stays owned by profile acceptance and impeccable hard-fails; name it so 1b is not sold as a plain-detector.

Unasked:
- Who picks the replacement profile in a repair, the reviewer or the spreader? The fork says "routed to the existing assignment repair", whose findings today carry reviewer-proposed slot ids (`slots` in the rubric findings map). For profiles that invites the collision above. My answer if asked: spreader picks, reviewer only fails.
- How many judgment repair rounds may one site take before the gate escalates to the operator instead of looping rebuild, recapture, re-review?
