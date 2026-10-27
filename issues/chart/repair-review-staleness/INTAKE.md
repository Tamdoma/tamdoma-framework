# Intake: repair-review-staleness

## Scope

Pending map by fresh A. The shared opening map (`issues/chart/satellite-slugs/slots/map-merged.md`, K3) attaches #404 to `issues/open/satellite-generated-design/all-kind-design-review` criterion 4 with no new owner (A,B), and A's split pick records it as delivered by that leaf, closed with `akrogon close` after that leaf merges, no new leaf.

## Provenance

- Operator: door pane wA:pMT, 2026-10-26, three messages after the satellite-copy-variety handoff
- GitHub: Tamdoma/tamdoma-framework#404

## Source: operator 2026-10-26

what are the next charts that need to be mapped out?

ok, do it. If the Lens issues are related to the lens workspace (repo), seed those over there.

You do this in autopilot, come on. Make your best decisions. Everything that doesn't belong, move to the Lens app if it belongs there.

## Source: Tamdoma/tamdoma-framework#404

# rendered-review-verify halts SITE_REVIEW_STALE after every repair round that recaptures a site, because the repair batch re-reviews only the repaired sites and every other site's P2 entry still pins the old peer capture hash

Source: Tamdoma/tamdoma-framework#404
URL: https://github.com/Tamdoma/tamdoma-framework/issues/404

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

In network `sun-aesthetic-2026-q4` on renderer 1.11.2, verify round 6 wrote assignment repairs for site-1 and site-9. `batch-lane.ts repair` then made `rendered-review-r7-b1.json`, which had only site-1 and site-9 as units. The repair batch re-rendered, recaptured and re-reviewed those two sites.

The next verify (gate handoff `20261026T170000__network-review-verify`) halted before it wrote the envelope, STATUS or the gate log:

```
HALT: SITE_REVIEW_STALE: site=site-2: review stale
```

site-2's own build record, dist and capture hashes are current. Its P2 entry pins the peer capture hashes from round 6 (`rendered-review-r6-b1`). Two of those peers changed in round 7:
- site-1: recorded `04de33c4…`, now `2bad7156…`
- site-9: recorded `c79fbabc…`, now `0197e6a2…`

`grep` finds the old hashes in the `site-review.json` of sites 2, 3, 4, 5, 6, 7, 8 and 10, which is every site that wasn't repaired.

## Location

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:829-884` (the per-site freshness loop)
- `.claude/skills/_shared/libraries/satellite-review-records.ts:896-925` (`reviewFreshness`, the peer manifest check)
- `.claude/workflow/scripts/batch-lane.ts` repair (units = repaired sites only)
- satellite-network-v2, phase network-review-verify

## Reproduction

1. Let verify emit repairs for a subset of sites.
2. Run `batch-lane.ts repair` and the repair batch to completion.
3. Rerun verify. It halts on the first non-repaired site whose review compared against a repaired site. Here that site was shown as affected, so the halt was `SITE_REVIEW_STALE`. A peer that isn't affected would get `PEER_REVIEW_STALE` at `:868-872`.

Seen once, on repair round 7. It should happen on any repair that changes a capture manifest.

## Expected behavior

After a repair round completes, verify can evaluate the result. Either the repair round refreshes or re-reviews the sites that compared against the recaptured ones, or freshness treats it as expected when a repaired peer's capture changes. Not provided which is intended.

## Urgency

A repair round that changes captures can never reach a passing verify. The only exit I know is to re-enter at review-prep and re-review all sites, which costs a full review round each time. The network is blocked before the human gate. This happened on Linux, not Windows.

## Suspected cause

Two rules don't fit together, and repair can't converge without a full re-review:
- `reviewFreshness` (`satellite-review-records.ts:913-924`) marks a review stale when any compared peer's live capture manifest hash differs from the one pinned in its P2 entry.
- The repair lane only re-reviews the units in `repairs.json`, and those are exactly the sites whose captures change.

Whose view: agent.

Files read: `verify-rendered-review.ts:815-895` and `satellite-review-records.ts:870-925`. Both are installed framework copies in the consumer repo, from release update commit 2d777b7a0 (release 063376a0f4b71a27e5ec33648416397ef512886e), not the upstream source.

Not inspected: whether `affectedSites` is meant to include every reviewed site, and whether a repair-lane step should re-review dependent peers. The hypothesis would be disproved if a repair round is known to pass verify without re-reviewing peers.

Related reports:
- #349 (closed): verify merged failed reviews from older builds instead of halting `SITE_REVIEW_STALE`. That is the staleness halt this report hits, not the same defect.
- #403 (open): the chrome look-alike issue that triggered this repair round.

Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-24 (limit 20), "SITE_REVIEW_STALE" (limit 6), "repair stale peer" (limit 6), "peer capture stale repair" (limit 8).

## Agent findings

- Opening map for all six seeds: `issues/chart/satellite-slugs/slots/map-A.md`, `map-B.md`, `map-merged.md`, rebuttal `map-rebuttal-B.md`.
