# Design: network-variety-review

## Binding decisions, verbatim

### Design step (`issues/chart/satellite-homepage-design/forks/design-step.md`)

Operator answer 2026-10-23 removed the supplied-pick options (O6, O7) and separated satellite work from the client-website design skills. A's pick under autopilot after that correction: O1, O5.

Reason: O1 is the first point where verified copy and the site's photos both exist, and nothing after it re-runs the model. O5 follows the operator's split between satellite work and the client-website blueprints: a satellite design skill has its own loose instructions, changes to the client mockup skill never reach satellites, and satellites never inherit the client site's design process. A's earlier O4 rested on picks sharing the mockup skill's form, and that reason is gone.

Rejected: O4 ties satellites to a client-website skill the operator separated from them.

- D13. A site that already has a saved design skips its unit on re-entry unless the operator names it, a review repair names it (variety-gate D16), or a binding-repair request names it. A build that halts on a broken binding writes that request with the site, the binding and the failed evidence. The design phase's prep reads the requests and, when the missing input is copy or a photo, sends the site to the display-copy route or the photo gate before the design unit. The existing `assignment` repair never edits a saved design. (B rebuttal B3)
- D13a. Acceptance is the existing `network-review-verify` gate passing for the build that rendered the design, recorded in the design manifest with the design's hash. There is no separate candidate state: the saved design renders on build, and publication is already held by the review lanes and `network-human-gate` before any deploy, so an unreviewed design never ships. A site still blocked after its repair bound (cost-budget D24) stays before the human gate, where the operator's existing reject and discard actions apply, and the published site is untouched. (B rebuttal B2)

Excluded here: D10, D11, D12 (owners named in split D26).

Consultant rebuttal: B1, B2, B3 (`../slots/forks-rebuttal-B.md`) accepted into D13 and D13a. B4 lapsed with D12.
Consultant dissent: none. B's map D1 holds the same placement and left the skill choice open.

### Variety gate (`issues/chart/satellite-homepage-design/forks/variety-gate.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: variety is made before the paid units run, so repairs are rare, and it is judged by a thinking reviewer on what people actually see, which no current metric measures. No new threshold to calibrate or game.

Rejected: O2 measures a proxy that a wrapper change can pass while the pages still look alike. O3 spends paid repairs on avoidable sameness.

- D14. Directions relate only to the site's industry, never to the client's real website or brand (operator correction 2026-10-23). The design phase starts with one network plan that gives each site a distinct direction, recorded in the network's files and passed to each site's unit.
- D15. The rendered-review lane gains one network unit that compares all homepages' desktop and phone screenshots together and names each pair that reads as the same design, with reasons tied to composition, type, colour and imagery.
- D16. A named pair sends one of its sites back to the design step with the reviewer's reasons. Re-review includes the unchanged sites. (B rebuttal B4)
- D17. Existing DOM and design-system checks keep their thresholds. Their scope (they do not measure appearance) is stated in the review report.

Consultant rebuttal: B4 (`../slots/forks-rebuttal-B.md`) lapsed with the operator correction 2026-10-23 removing supplied picks.
Consultant dissent: none. B's map D4 holds the same recommendation.

### Cost budget (`issues/chart/satellite-homepage-design/forks/cost-budget.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: cost lands only on first design and on named repairs, and a single repair round bounds spend while a site that still fails goes to a person instead of looping. O3 triples spend and adds a human step the operator did not ask for.

Rejected: O2 has no spend bound. O3 as above.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B7 and B8 in `../slots/leaves-review-B.md`): the run stays on two sites with the approved launches. Site-1 is designed by the model, site-2 first carries a planted look-alike (site-1's design bound to site-2's content, hand-written negative input, no launch), the review should name the pair, site-2 gets the one repair as the second design, and the re-review covers both. This gives one known-unacceptable and one known-acceptable case at size two. The review's judgement at the 10-site target size stays unproven and is reported, narrowed here because the operator allowed one paid test. The run moves to a fifth leaf, `homepage-chain-recording` (split D26 note).

- D24. The design manifest carries a revision number. A site gets one paid repair per revision: the repair raises the revision once, and its re-review, a resume or a re-entry spends nothing new. A site still named after that repair is reported to the operator as blocked with the reviewer's reasons, and only the operator naming the site for redesign opens a new allowance. (B rebuttal B5)

Excluded here: D23, D25 (owners named in split D26).

Consultant rebuttal: B5 (`../slots/forks-rebuttal-B.md`) accepted into D24.
Consultant dissent: none. B asked what budget should end repairs (map D6) and gave no number.

### Split (`issues/chart/satellite-homepage-design/forks/split.md`)

A's pick (autopilot, 2026-10-23): O1.

Reason: each leaf has one owning skill and an independently checkable outcome, and the order follows real input dependencies, not file overlap.

Rejected: O2 too large to review. O3 splits one destination.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B1 and B9 in `../slots/leaves-review-B.md`): a fifth leaf `homepage-chain-recording`, blocked by `network-variety-review`, owns the capture command (proof machinery, so no product leaf builds it for its own proof), the one paid run (D25) and every homepage stage in the satellite fixture spine. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage, because one real recording run can only happen after all product code exists. `network-variety-review` keeps D15 to D17 and the D13a acceptance record.

- D26. Epic `satellite-homepage-design` with leaves:
  - `home-display-copy` (D7): content-lane route and sidecar schema. No blocker.
  - `design-render-path` (D1 to D6, D8, D9, D13 request write, D13a manifest field, D18 to D22): new frozen renderer version. Blocked by `satellite-renderer-1-10-3/satellite-renderer-1-10-3` and `home-display-copy`.
  - `homepage-design-route` (D9 font fetch, D10, D11, D13, D14, D23, D24): new satellite homepage design skill, network plan, blueprint phase. Blocked by `design-render-path`.
  - `network-variety-review` (D15 to D17, D13a acceptance record, D25 first two-homepage proof): rendered-review network unit. Blocked by `homepage-design-route`.

Handoff review 2026-10-23 (A's pick, autopilot, after B leaf review B1 and B9 in `../slots/leaves-review-B.md`): a fifth leaf `homepage-chain-recording`, blocked by `network-variety-review`, owns the capture command (proof machinery, so no product leaf builds it for its own proof), the one paid run (D25) and every homepage stage in the satellite fixture spine. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage, because one real recording run can only happen after all product code exists. `network-variety-review` keeps D15 to D17 and the D13a acceptance record.

Consultant dissent: none recorded.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- D13 here is writing the review repair request the design phase reads. D13a here is the acceptance record, written against design-render-path's hash. D14 here is the review never judging fidelity to any client site. D24 here is reading the bound, which homepage-design-route owns. (A,B)
- Recorded-output rule: no paid launch and no spine stage here. The unit's finding schema and verify are tested on hand-written findings, never labelled as recordings. The real S5 recording comes from homepage-chain-recording. (A,B)
- Group-size check: owned by homepage-chain-recording's run, which tests one known-unacceptable and one known-acceptable case at size two. The 10-site target size stays unproven (cost-budget handoff note, narrowed by A under autopilot inside the operator's one-test limit; operator confirmed 2026-10-23, O1).
- Held disagreement (B10, rejected by A): B asked for a Playwright trace proof of the capture. A holds that `captureSite` is the product's existing review capture, this leaf changes no browser flow, and no criterion asks for an end-to-end browser artifact, so the standing browser-flow rule does not apply. The capture helper stays as it is. (A; B dissents)

## Chain spine

Spine: `bun run test:satellite-fixture-network` (`.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`, run inside the repo's full verify). New steps follow the fixture README's D17 swap rule (`test/fixture-network/README.md`). One leaf, `homepage-chain-recording`, places every homepage stage, because the one real recording run (cost-budget D25) can only happen after all product code exists. The four product leaves prove their code with their own tests on hand-written inputs and claim no spine stage. Their code is each stage's writer or consumer, and homepage-chain-recording is the stage owner that puts every stage in the spine. (A; B dissents in final check B1: B reads each writer leaf as a stage owner needing its own spine criterion. A holds that one real recording cannot precede the code it records, and no leaf's completion waits on a later leaf.)

| Stage | Step | Kind | Writer code (leaf) | Real consumer code (leaf) | Stage owner, in spine |
| --- | --- | --- | --- | --- | --- |
| S1 | per-site-display-copy | model | display-copy route (home-display-copy) | sidecar verification (home-display-copy), h1 binding (design-render-path) | recorded, homepage-chain-recording |
| S2 | network-design-plan | model | network-plan route (homepage-design-route) | plan validation (homepage-design-route) | recorded, homepage-chain-recording |
| S3 | per-site-homepage-design | model | design unit (homepage-design-route), plus the planted site-2 look-alike (site-1's composition with a distinct palette) as hand-written negative input | design checks and render (design-render-path) | recorded, homepage-chain-recording |
| S4 | per-site-homepage-render | script | renderer 1.11.0 (design-render-path) | capture and review (network-variety-review) | real, homepage-chain-recording |
| S5 | network-variety-review | model | homepage-variety unit (network-variety-review), replayed in order: the negative review over the planted pair, then the re-review over the rebuilt and recaptured repair | network-review-verify (network-variety-review): repair request, then acceptance | recorded, homepage-chain-recording |

Rule owners where writer and checker sit in different leaves:
- The design's functional rules (binding kinds, no script, renderer-owned head and chrome, semantic classes) are owned by design-render-path. homepage-design-route's instructions state them from design-render-path's rule definition, with a drift check.
- The design hash is owned by design-render-path, and network-variety-review imports it.
- The display-copy rule and the look-alike finding schema each sit in one leaf.

## Leaf architecture

Owned surfaces:
- Review prep in `test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`prepareRenderedReview`, `fitRegroup`) adds one `homepage-variety` unit when any site has a saved design. Prep starts from affected sites today (`:270`) and builds its capture inventory from that set (`:272`), so the unit adds every live network homepage, including unchanged and legacy peers, with current 1440 and 360 home captures from `_shared/libraries/satellite-site-capture.ts` `captureSite` (`08-review/capture/manifest.json`). (A,B)
- The unit in `test-rendered-satellite-batch` (pinned `claude-opus-5-5`, refuses 11 or more units) gets the unit instructions and a finding schema of pairs with reasons per composition, type, colour and imagery (D15).
- Verify in `scripts/verify-rendered-review.ts` (`verifyRenderedReview`, `mergeReviewFindings`) turns findings into the repair request or blocked report (D16, D24) and writes `acceptance` on pass (D13a) with design-render-path's design hash, the review record and the build identity. `verifyRenderedReview` has no file writes today, so the acceptance and request writes are new. Open for the plan: whether they live in verify or in a step the gate already runs after verify. (A,B)
- The report statement on DOM and design-system scope (D17).

State changes and consumers:
- Repair request file: homepage-design-route's phase prep reads it.
- Manifest `acceptance`: `network-human-gate` and the operator's approve and reject commands read review status. Open for the plan: whether the gate shows acceptance or only the review result. Writing it leaves the build fresh, because the hash excludes it (design-render-path criterion 6). (A,B)
- `measuredProfileFailures` changes belong to design-render-path. This leaf consumes them. (A,B)

Exclusions:
- The renderer, design hash and profile check belong to design-render-path. (A,B)
- The design skill and its bound belong to homepage-design-route.
- The sidecar route belongs to home-display-copy.
- The capture command, the paid run and spine stages belong to homepage-chain-recording. (A,B)
- The DOM and token thresholds stay unchanged (D17).
