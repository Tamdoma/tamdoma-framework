# Intake: satellite-walk-gates

## Scope

Satellite walks reach their human gates on recorded state: #1000 variety pairs end at network-human-gate after the one allowed repair; #975 an unanswered photo gate never builds a photo-less network.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1000
- GitHub: Tamdoma/tamdoma-framework#975
- Operator: 2026-12-02 door session message 2 (verbatim in issue-loops/INTAKE.md and below)

## Source: operator 2026-12-02 message 2

Okay, I need you to consolidate all the issues into categories and chart them out properly. Use slot B consultant, which is AGY Neon High Effort and Fable 5.2 Medium Effort. Full autopilot mode. Think about all of the problems as a systems engineer from a systems thinking perspective. Look at all of the reinforcing and balancing loops of the system and see if the system can be made simpler and more elegant to avoid these types of issues in the future.We're not trying to cram the code. We're trying to reduce the code if possible, first and reduce the complexity that is causing issues. If the complexity is not the reason for the cause of issues, then you are permitted to add more code. Discuss this with all of the consultants. After every chart, use Akrogon Next and notify the watcher (w-framework).

## Source: Tamdoma/tamdoma-framework#1000

# Satellite network-review-verify keeps routing new same_design pairs after every redesign round, so a 10-site network never reaches network-human-gate (4 rounds, 8 operator entries left)

Source: Tamdoma/tamdoma-framework#1000
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1000

Origin repo: MDConsultingNY/maintenance-bar

Unverified intake.

## Observation

On network maintenancebar-seattle-wa-2026-12 (satellite-network-v2, 10 sites, renderer 1.19.0), the walk ran four build plus rendered-review rounds and network-review-verify never let the network reach network-human-gate. Every round, the network-variety unit found new same_design pairs, and the repairs moved the look-alike pairs to other sites instead of clearing them:

- Round 1: design requests on sites 1, 3, 4, 5, 7, 8 (variety pairs plus two real layout findings), plus 8 photo repairs.
- Round 2: home-photo convergence halt (5 sites), and design-blocked rows for sites 1, 3, 7, 8 because each had spent its one repair. The operator named them in 00-network/homepage-design-request.json.
- Round 3: home-photo convergence halt (sites 1 and 3), design requests for 2, 6, 7, 8, and design-blocked rows for 4 and 5. Site-7's operator redesign moved its nav to a left side rail, which now paired it with sites 5 and 10. The operator then assigned a distinct header and menu pattern to every site and named 4, 5 and 7 again.
- Round 4: no photo halt. The envelope 08-review/repairs.json holds 8 operator entries: design-repair on sites 1, 3, 4, 5, 7 (new pairs on contact, thank-you, phone-menu, top-N and comparison pages, plus one real finding: site-7's pinned header covers an anchor heading at 1440) and design-blocked on sites 2, 6, 8 (20, 48 and 52 reasons).

Per-site audits, the network comparison and every page check pass. Only the variety pairs hold the gate.

## Location

satellite-network-v2: network-review-verify (test-audit-satellite-network rendered-review-verify) and network-homepage-design (design-satellite-homepage).
- .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md, steps 5 Merge and 6 Gate hold
- .claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts (all-kind-design-review merge, around lines 628-793)
- .claude/skills/_shared/libraries/homepage-design.ts:16 `DESIGN_REPAIR_ALLOWANCE = 1`
- .claude/skills/design-satellite-homepage/scripts/design-prep.ts (operator_named_sites request)

## Reproduction

1. Build a 10-site satellite-network-v2 network (4 info_or_blog, 3 local_qa, 3 review_or_comparison) through network-build.
2. Run review-prep, network-rendered-review, then network-review-verify.
3. Clear each round's routed design requests and blocked rows through network-homepage-design (operator_named_sites for blocked sites), then rebuild and review again.
4. Every round produces new same_design pairs on other sites or page kinds. Seen 4 times out of 4 on this network.

## Expected behavior

The variety loop ends in a bounded number of rounds, or the operator can accept a same_design pair so the gate can pass. Not provided beyond that.

## Urgency

High for this network: it cannot reach the human gate, so domain purchase and deploy are blocked. Each round costs about 1.5 to 2 hours of agent work (redesign, full rebuild, capture, review). No known workaround: rendered-review-verify.md says a same-design outcome "needs the design phase or the operator, never a rendered-review worker", and gives no accept or waive disposition for design-repair or design-blocked entries.

## Suspected cause

Agent view: the loop has no convergence bound and no exit except redesign.
- Each site has DESIGN_REPAIR_ALLOWANCE 1, and per the merge comment "a repeated verdict blocks the repaired members" and "a pair involving a site that already spent its repair blocks that repaired site instead of moving the repair to its peer". So every round, more sites end up design-blocked, and each blocked site needs an operator-named full redesign.
- Redesigns are made one site at a time against that site's reasons, without the current state of the other nine sites, so a redesign can create a new look-alike pair (site-7 moved to a left rail and then matched 5 and 10).
- Each round the variety reviewer judges about 260 site pairs across several page kinds (home, header, phone menu, contact, thank-you, about, top-N, comparison), so with 10 sites a new "read alike" pair turns up almost every time.
- The homepage directions plan (network-plan) sets nav treatments, but not distinct patterns for contact, thank-you or phone-menu chrome, so later rounds find pairs there.

Files read: rendered-review-verify.md (steps 4-6), verify-rendered-review.ts merge comment and allowance check, homepage-design.ts allowance constant, design-prep.ts request handling. Not inspected: how the variety reviewer decides "read alike", and whether pair judgments from earlier rounds can be pinned as accepted. Would disprove: a documented operator accept path for design-repair or design-blocked envelope entries.

Related reports: Tamdoma/tamdoma-framework#951 (the one-repair allowance blocks a scoped repair on a live site, a different trigger with the same allowance mechanism); #715 (home-photo convergence, closed; the photo side converged here). Searched Tamdoma/tamdoma-framework, all states, "design-blocked variety", "same_design repair allowance", "network variety converge", limit 10, plus @me in the last two days.

## Source: Tamdoma/tamdoma-framework#975

# network-photo-gate is checkpoint: false, so a dispatch ending at awaiting_reply auto-advances and network-build reads the missing photos.json as no photos

Source: Tamdoma/tamdoma-framework#975
URL: https://github.com/Tamdoma/tamdoma-framework/issues/975

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md

Unverified intake.

## Observation

In satellite-network-v2, `network-photo-gate` is `checkpoint: false` (.claude/workspaces/seo/blueprints/satellite-network-v2.md:52-55). Its CLI ends a run without `--reply` as `awaiting_reply` (.claude/skills/dev-render-satellite/scripts/photo-gate.ts:584-585) and still exits 0 (photo-gate.ts:759-763). When a dispatch ends at that point, the hook advances the walk past the gate. The operator's reply then arrives in a later dispatch, and its completion is refused as stale against the next phase's entry time.

The photo-gate doc was changed: .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md step 3 (line 41) now says to wait for the reply inside the same dispatch. The harm is still reachable when a dispatch ends at `awaiting_reply` anyway. Downstream, `loadPhotosFile` returns an empty entry set when `06-images/photos.json` is missing (.claude/skills/dev-render-satellite/scripts/photos-file.ts:53-54). The build (site-dist.ts:834) and the review records (_shared/libraries/satellite-review-records.ts:492, :566, :637, :1658) read that as "no photos", with no refusal.

Original case (lesson history): operator-photos documented a "later dispatch carries reply" step. The first `awaiting_reply` completion auto-advanced to `network-build`, which consumed the missing `photos.json`. The e2e called the gate function directly, so the suite did not see the wiring defect.

## Location

seo workspace, satellite-network-v2 blueprint, phases `network-photo-gate` → `network-homepage-design` → `network-build`. Files: .claude/workspaces/seo/blueprints/satellite-network-v2.md, .claude/skills/dev-render-satellite/scripts/photo-gate.ts, .claude/skills/dev-render-satellite/scripts/photos-file.ts, .claude/hooks/posttool/posttool-core.ts.

## Reproduction

1. Walk satellite-network-v2 to `network-photo-gate`.
2. Dispatch dev-render-satellite photo-gate and let the dispatch end after the CLI prints `photo-gate awaiting_reply` (exit 0), before the operator answers.
3. The walk advances. A second dispatch with `--reply done` is refused as stale. `network-build` renders affected sites with no photos and no halt.

Frequency: Not provided. Not reproduced in this pass. Steps come from the lesson history and the code paths below.

## Expected behavior

Not provided by the reporter. The lesson implies that an outstanding photo request does not end up as a build with no photos and no signal.

## Urgency

Silent. Sites build and ship without the operator's photos, and later review sees "no photos" as a valid state. Known workaround: keep the reply inside the one dispatch as photo-gate.md step 3 says, or rerun the gate after re-entering the walk at the phase.

## Suspected cause

Main condition: on dispatch completion, `checkedProgression` (.claude/hooks/posttool/posttool-core.ts:392-470) skips the checkpoint gate for `checkpoint: false` phases. A phase that is not parallelizable and has no `repairs_with`, like network-photo-gate, goes straight to `advanceFromChecked` (:470). Stale dispatches whose `openedAt <= enteredAt` are refused at :416-430. Contributing conditions: the gate CLI reports `awaiting_reply` with exit 0, the same exit as `completed`. `loadPhotosFile` treats an absent `photos.json` as an empty set rather than as a missing gate output. The only guard left is the instruction text in photo-gate.md step 3.
Whose view: agent, building on the lesson history.
Files read: learnings/history/2026-09-28-noncheckpoint-phase-cannot-hold-reply.md; .claude/workspaces/seo/blueprints/satellite-network-v2.md:40-70; .claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md; .claude/skills/dev-render-satellite/scripts/photo-gate.ts:570-600, :740-776; .claude/skills/dev-render-satellite/scripts/photos-file.ts; .claude/hooks/posttool/posttool-core.ts:392-475.
Not inspected: whether a phase verification step or the dispatch completion hook reads the gate's stdout status and blocks advancement on `awaiting_reply` (finding one would disprove the auto-advance claim). Also not inspected: whether `network-homepage-design` or `network-build` checks for `photos.json` before running. Not reproduced live.
Related reports: none found covering this. Seen while searching: Tamdoma/tamdoma-framework#919 (advance-phase after a photo-only repair, a different failure). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-29 limit 60, and "photo-gate awaiting_reply", "photos.json missing", "network-photo-gate checkpoint", "photo gate", "photos.json" limit 10 each.

## Agent findings

Shared opening map: issues/chart/issue-loops/slots/map-merged.md and the slot rebuttals beside it; dispositions in issues/chart/issue-loops/CHART.md `## Map`.
