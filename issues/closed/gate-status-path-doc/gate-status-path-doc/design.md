# Design: gate-status-path-doc

## Binding decisions, verbatim

### Session signposts (issues/chart/design-lane-runs/forks/signposts.md, A's picks)

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 1a. Reason: locked decisions settle design-lane-runs fastest and the consumer already runs that change; review-copy-cost next because its consumer patch must land before the consumer's framework:update --overwrite (B R3) and it consumes the #734 pin leaf; area-facts-in-context last because it rewrites text the waiting town-pages leaf owns (B G1, C Q4). Rejected 1b: delays the consumer-patch charts. Rejected C's test-run-fixes first: lowest value.
- 2a. Reason: locks are operator answers; whole consumer patches carry stale hunks (C). Rejected 2b, 2c.
- 3a. Reason: removing over adding; standing-design script-check line. Rejected 3b.
- 4a. Reason: price and speed; last session's paid launches were refused by this host and parked whole charts (B, C). Rejected 4b.
- 5a. Reason: chart-issues split rule; #729 is a bundle (B, C). Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; live-network migration is unasked scope (B Q4). Rejected 6b.
- 7a. Reason: #734 is locked; 7b needs a Fix-bar finding against it, which no one showed. Standing dissent: C prefers 7b.

Account: the session prioritizes landing the operator's locked decisions and consumer patches upstream, fixing wrong state where it is created, and dispatchable leaves proven on recorded data; it gives up live runs, migrations of deployed networks and any compatibility fallback.

Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, D1 hosting ledger, Lens, registrars); no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

### #727 which side is right (issues/chart/satellite-ops-fixes/forks/status-path.md)

A's picks under full autopilot, 2026-11-19, not operator words:

- **1a.** Reason: the code, fixtures and status skill agree; the doc is the stale side. Rejected 1b.
- **2: no new test.** Reason: standing-design "no vanity tests"; the render path is already asserted and the log path is the code's own literal; a test that the doc contains a path is a prose pin (B). Proof is the reviewing seat's reading of the line against verify-rendered-review.ts. Standing dissent: C would extend run-fixtures.ts:5283 by the log path.

### Split (issues/chart/satellite-ops-fixes/forks/split.md)

A's pick under full autopilot, 2026-11-19, not operator words: **1a**. Leaves: proposal-binding-scope (#725), redesign-carries-reason (#726), gate-status-path-doc (#727), domain-ready-command (#728, waits on N3). Each is its own completion owner with one GitHub identity in `sources`. Rejected 1b, 1c (forks redesign-reason Q4).

Applies here: Signpost 3a applies: the doc is the stale side; the gate, the status skill and the fixtures agree. No code change, no recording (the route runs one deterministic script). Excluded: forks/binding-scope.md, forks/redesign-reason.md, forks/domain-ready.md (other leaves).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation: the one done-criterion is text; it is proven by the reviewing seat's reading of the frontmatter line against verify-rendered-review.ts and state-types.ts, plus the destination's `checks` (`bun run framework:verify:cheap`) passing. No new test: the render path is already asserted (test-audit-satellite-network/test/run-fixtures.ts) and a test that a doc contains a path is a prose pin.

## Leaf architecture

Owned: .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md, frontmatter `outputs` entry `status_report`, and the matching sentence in `## Process` step 6 if it names a path.

- Real writes: `verifyRenderedReview` calls `runPerNetwork` with no `output_path`, so STATUS.html lands at the status skill's default `seo/satellite-network/<network_id>/STATUS.html` = `<network_root>/STATUS.html` (cast-satellite-status-report/scripts/lib/state-types.ts), and the status log at `<network_root>/08-review/logs/status-report.log.json` (verify-rendered-review.ts).
- Exclusions: no change to verify-rendered-review.ts, the status skill or any fixture; the status skill's `log_path` required-vs-optional wording and the fixture chain's 09-network log are recorded only (slots/map-B.md F5).
