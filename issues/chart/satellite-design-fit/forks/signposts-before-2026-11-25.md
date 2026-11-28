# Signposts: merge-suite-truth (verbatim copy)

Copy of the original in issues/chart/merge-suite-truth/forks/signposts.md.


Original for the door session opened 2026-11-23T17:27:47Z (door t1xr). Charts of this session copy this file verbatim.

## Question

Last session's signposts (issues/chart/page-data-by-script/forks/signposts.md) were offered as proposed answers; questions 1-4 and 8 carry them forward with the changes B and C asked for.

1. Where does a fact, rule or state live? (a, recommended) One home: its earliest producer. Downstream copies are derived by script, never stored. A unit's or site's status comes from the content of the inputs it owns, never from run time or from bytes another step or worker can write. (b) Copies with sync checks. Steers #835, #800, #839, #843, #845, #860, #861.
2. What is the unit of work? (a, recommended) Website: the template family plus each custom page. Satellite: the site, so an edit to one site leaves the other sites fresh. (b) The page or the whole network. Steers #839, #843, #860, #861.
3. Where does a contract between producer, consumer and checker live? (a, recommended) In one executable definition every side imports. For example, one build-input staleness function serves the review gate, deploy readiness and approval, and one halt rule makes every step record its own outcome, halt code included. (b) Prose with parity checks. Steers #848, #854, #861, #862, #837, #840.
4. What do hooks keep doing? (a, recommended) Hard safety and spend guards only. Client isolation (a worker never reads another client's folder or writes another unit's output) counts as hard safety. A workflow hook that misfires is narrowed or deleted, and its check moves to the script of the step that owns it. (b) Repair each hook. Steers #836, #801, #802, #856, #858, #859, #800.
5. What may a leaf add to the test suite? (a, recommended) A test exists only as a done-criterion's proof (standing design). The same leaf deletes every test the new one makes redundant, naming the test that still catches each bug. A nested whole-suite rerun is removed. A limit, timeout or wait raise is never a fix. Paid re-records are their own leaves under `by: standing` grants inside `paid_budget`. (b) Proofs as before, with no removal duty. Steers every leaf's done-criteria, and #849, #850, #851.
6. Where does a diff first meet the full suite? (a, recommended) At merge, as now. Measure merge reds on HEAD after akrogon#148 and 18669087e4 before changing anything, and chart only structural causes found on HEAD. (b) Each leaf runs the lanes its diff touches. (c) Full verify per leaf. Steers #849, #850, #851, and leaf load.
7. What spend and live-change authority do satellite steps hold? (a, recommended) A step never makes a commitment the operator did not see. The approval shows yearly renewal cost and logs record the renewal requested and returned. The purchase route runs its own preflight. Deploy sets HTTPS and www redirect with the token it already holds and checks both. Charting proofs make no purchase and no live zone write: read-only calls and recorded responses only. (b) `auto_renew` off by default. (c) Leave renewal and edge routing outside the framework. Steers #852, #853, #855.
8. Scope toward live sites? (a, recommended) New walks only. No migration code. Hand fixes already made on live networks (everis www Workers and always_use_https, gill renewals, Buffalo walk files) are recorded only. (b) Migrate in-flight sites. Steers #855, #802, #803, #799, #837-#846.
9. Chart order? (a, recommended) By constraint, then dependency. First merge-suite-truth, because every leaf pays the merge red rate. Then phase and gate integrity that stops walks, then state and freshness truth, then the website build seeds, then satellite design fit, then satellite spend and live edge, then consumer tooling. Last, the six waiting charts are resumed (their waits are re-read against `paid_budget`). Charting order is not landing order. Only an actual dependency adds `blocked-by`. (b) Merge-suite-truth lands before other charts hand off.

## Findings

Missed angles from slots B and C (slots/signposts-B.md, slots/signposts-C.md, 2026-11-23):
- Adopted: merge gate as the constraint (B M1, C 1) into 9a, without B's "lands first" (only an actual dependency orders work). Suite size rule (B M2, C S5) into 5a, written as standing design's deletion duty, not a count. Measure before charting merge timeouts (B M4, C D) into 6a. Spend and live authority (B M6, C 2) into 7a. Status from owned input content (B S3, C S1) into 1a. Satellite site unit (C S2) into 2a. Isolation as a hard guard (B S5, C 3) into 4a. Live networks recorded only (B S4, C S6) into 8a.
- Measured by B (slots/signposts-B.md F1-F4): leaf scope runs only `cheap`, merge runs only `verify`. 85 of 171 solo merge verifies since 11-21 were red, tracking host CPU pressure. akrogon#148 (tmpfs) landed, and 18669087e4 restored the 300 s and 15 s limits, with 3 merges since. About 18 closed leaves targeted merge reds, the rate stayed, and nothing removes tests.
- Not adopted: B M3b and C 1c (leaf-scope lanes or split gates). Running lanes per leaf adds host load at `max_active: 3`, and load is the measured driver of reds. B M5 (who owns akrogon-side fixes) is the seed-issue owner rule already: akrogon-owned causes are filed there, not charted here.
- Delivered or subsumed (B D1, C D): #798 delivered by the deploy-core-waits leaf (83bee6e921 history). #835 overlaps page-data-by-script, which deletes extraction records. Both are judged at the map.

## Taken

A's picks under full autopilot (signposts: A), 2026-11-23: 1a, 2a, 3a, 4a, 5a, 6a, 7a, 8a, 9a.

Reason: the operator asked for removal over addition, systems first, and no flaky or redundant tests. Each pick removes a copy, a second checker or a growth path. 1a and 3a remove the duplicate truths behind #860, #861 and #835. 4a removes misfiring hook layers. 5a adds the missing outflow to the test stock: tests flow in with every leaf and nothing flows out, so suite time and load-driven reds grow. 6a refuses to stack a fix on a cause another repo just removed. 7a keeps every commitment visible without changing what a run buys. 9a works the constraint every other leaf pays first.

Gives up: per-leaf full-suite feedback, migration of live networks, renewal-off safety by default, and fast handoff of merge-timeout fixes before HEAD is measured.

Drops A would make: none.

## Needs

- N1 supplied 2026-11-23: paid model launches. `~/.akrogon/config.yaml` `paid_budget` (30 sessions/day, 20 minutes each) approved 2026-11-23, "operator, door t1xr: do your recommendations". It covers paid charting probes and `by: standing` leaf grants. 16 sessions were used before this door opened.
- N2 pending: Cloudflare read access for the #855 and #853 charting proofs. Purpose: read zone settings, DNS records and registrar state of one existing satellite zone. No writes. Consumers: the satellite live-edge chart's leaves. Holder: the consumer repo's gitignored `.env` that already holds the deploy token (#855 names zone_settings, worker and dns_records edit scopes), read through `bun --env-file`, values never printed. Done looks like: one named network and repo path whose token answers a zone settings GET. If it stays pending, the proofs that need it are cut to recorded responses at that chart's handoff review.
- N3 pending (carried from the 2026-11-22 session, page-data-by-script): the operator's verification of the Buffalo walk's results for #805, #806, #809, #810, #811 and the walk files named there. Human-only. It holds only the leaves that port those fixes. #837-#846 state their own verification in their decision sections and do not wait on N3.
- N4 pending (carried, analytics-port): the three `GOOGLE_OAUTH_*` keys and the live readback grant for #795. Recorded only in this session: handed-off chart.
- N5 pending: this host's permission to launch paid capture sessions from the door. Earlier sessions saw the host deny them (open charts' `wait:` lines). Observed at the first paid charting probe, never assumed.
- N5 correction 2026-11-23 (door t1xr, walk-stop-truth): observed denied. The first paid charting probe of this session (walk-stop-truth stop-refusal probe, one `claude -p` session under `akrogon run-check --sessions 1`) was refused by the host's permission layer before it ran. Status stays pending for the operator: proofs needing a paid launch from the door are cut at their chart's handoff review until the operator allows it.
