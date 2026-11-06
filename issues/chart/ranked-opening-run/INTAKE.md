# Intake: ranked-opening-run

## Scope

#558 (after #544, 6 of 11 ranked lists in a fresh network still open with the same four providers: rank-placement pages must start at the client's rank 1, and nothing assigns or checks windows on the rest).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#558
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#558

# After #544, ranked lists still open with the same four providers: rank-placement pages must start at the client's rank 1, and nothing assigns or checks windows on the rest (6 of 11 lists)

Source: Tamdoma/tamdoma-framework#558
URL: https://github.com/Tamdoma/tamdoma-framework/issues/558

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

After the #544 fix (release 081f484a, ranked-list-window), the fresh network `dr-v-wellness-2026-11` was written from scratch. 6 of its 11 ranked lists still open "1. Dr. V Wellness, 2. Living Waters Regenerative Medicine, 3. Ward Dean, 4. Inspired Health & Wellness":

- site-5: `testosterone-delivery-options`, `primary-care-membership-models`
- site-6: `ways-to-take-hormone-therapy`, `complementary-health-approaches`
- site-7: `fda-peptide-risk-list`, `thyroid-blood-tests`

The other 5 lists start at ranks 2, 3 or 4. Two cases:

1. Pages that carry the client link in the list (`client_link` rank placement on sites 5, 6 and 7, for example `testosterone-delivery-options`, `complementary-health-approaches` and `thyroid-blood-tests`). The client is rank 1 in every city, and on the planned top-N page the run "includes the client's rank", so these lists must start at 1. Every one then repeats the same 1–4 run.
2. Pages without a client link, where the window is "the writer's choice". Writers chose rank 1 anyway, and no gate flagged the repeated run.

## Location

`.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md:34`, `.claude/skills/_shared/libraries/ranked-list.ts`, the network verify and rendered-review gates.

## Reproduction

A network whose cities share one operator ranking with the client at rank 1, and rank placements on at least two sites. Run content-writing. Seen once, in a 248-page network.

## Expected behavior

As in #544: ranked pages across sites and cities do not share an identical opening run of providers.

## Urgency

High for this footprint class. The operator rejected the previous network for this exact pattern. The workaround is to rewrite the non-link lists by hand to start at other ranks. The client-link pages have no workaround under the current contract.

## Suspected cause

The fix permits windows but does not assign or check them. Nothing in prep picks a per-page window, and no network gate compares opening runs across pages. For rank-placement pages, the client is rank 1 in every city, so any run that must include the client starts at rank 1 and carries the same next providers.
Whose view: agent.
Files read: page-kind-topn_list.md (081f484a diff), ranked-list.ts (diff), the 11 assembled ranked pages, the #544 body.
Not inspected: verify-network.ts and rendered-review gates for an opening-run check added after 081f484a.
Related reports: Tamdoma/tamdoma-framework#544 (closed, fix delivered as ranked-list-window; this is a recurrence), #529 (closed). Searched "ranked list same providers", "ranked list window opening", all states, limit 6.

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet
