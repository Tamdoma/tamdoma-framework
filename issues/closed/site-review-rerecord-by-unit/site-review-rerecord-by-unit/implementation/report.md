# Implementation report — site-review-rerecord-by-unit

## Outcome (check.fix round 2, 2026-11-23 ~16:40)

B's re-check on `4c02f0d3` handed back one F1 residual on `25899708`:

the status-page operator search (pinned `/404.html` + `status-page`) and
the service-template binding search (pinned `missing-action` on
drain-clearing) still demanded two reviewer choices, and the unacceptable
replay required operator presence plus a positive disposition count.
All now derive from the record: `site-review:<cause>` synthetic units
bind `operator` (mechanical disposition on whatever causes exist),
`unit_id: service` findings carry the template fields when the record
has them, producers are checked against the admitted set only, and the
replay asserts `batch + dispositions` covers the recorded findings
rather than requiring both lanes non-empty. 33/33 green; verify green.
Zero paid sessions.

## Outcome (check.fix, 2026-11-23 ~16:00)

Repaired the two items B's check.repair handed to A on `4c02f0d3`:

- F1 — the replay no longer pins the reviewer's discretionary choices:
  the `SEEDED` table and `expectSeeded` are replaced by `expectRecorded`,
  which asserts schema, route scope inside the looked-at set and valid
  producers on every recorded finding, derived from the record itself
  (a future valid run may omit a borderline seed or mint a different
  cause slug — `e80c4b10` already showed the borderline miss). The
  acceptable test no longer pins `jetter-hero-unsized` and instead
  asserts the pass-verdict invariant (every finding producer `operator`).
  `replayEmitAndRepair` derives its expected staged units from the
  emitted batch rather than a pinned list.
- F2 — the acceptable emit test now drives the emitted operator-only
  `run/repairs.json` through `batch-lane.ts repair` for real: byte-equal
  envelope vs the recording, OPERATOR_DISPOSITION lines for every
  recorded cause, no staged handoffs.

33/33 green on the repaired head; `akrogon verify` green. Zero paid
sessions this pass.

## Acceptable recording provenance

Run `19d3c46a-46a0-464d-a28e-1d8d74180b22` used this command from the
leaf worktree at `0ec642e76181130a962a473690398cb1c6fab3e2`:

```sh
akrogon run-check --sessions 1 --name capture-acceptable-r3 -- env SITE_REVIEW_CASE=acceptable bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
```

The session command and the run ID in `detached-capture-acceptable-r3.log`
identify the same capture. Its committed `meta.json` preserves the
original metadata and omits the case selector. The command above supplies
it without editing the recording.

## Outcome (pass 5, 2026-11-23 ~15:15)

Operator correction (brief.md criterion 2, 2026-11-23): the carry
recording is dropped from this leaf. No paid session launched this pass.
The carry replay assertions in finished-site-review.test.ts were
removed (f6dd662208) and the free replay of the two committed
recordings runs green: 33/33 pass, including the unacceptable findings
through gate-repairs emit and batch-lane repair into staged assembly
units (index, services, products-drain-jetter) plus operator
dispositions, and the acceptable pass-verdict finding routed to
operator_dispositions.

Unproven (stated per criterion): the carry half of criterion 2 — that
in a carry round the reviewer re-judges only the changed page and
carries the rest — has no recording. The carry driver path stays
committed (restoreCarryLane, checkCarryManifest, the free CLI test that
refuses carry without a complete base recording). To record it, run
once paid_budget allows:

  SITE_REVIEW_CASE=carry \
    bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts

under akrogon run-check --sessions 1. Expected outcome: the manifest
shows fresh == ['/products/drain-jetter'] and carried == ['/', '/404.html',
'/services/drain-clearing', '/thank-you'] (drain-clearing re-judged in the
capture-carry-r2 attempt only because restoreCarryLane then recopied
the kit dist, a driver bug fixed at 3adfe86f24).

## Outcome (pass 4, 2026-11-23 ~14:30)

Grant N2 dropped the session/launch counts; paid_budget is the only
limit, and it refused: capture-carry-r3's run-check returned "30 of 30
sessions per day, fits at 2026-11-24T07:32Z". Per the grant a
paid_budget refusal returns to the operator.

What landed this pass:

- capture-acceptable-r3 (run 19d3c46a) COMPLETE and committed
  (b60f5a5a27): verdict pass, one cosmetic image-delivery cause
  (jetter-hero-unsized, producer operator, marked not-worth-a-repair-
  round in the recorded item), five-route looked-at set, unobserved
  lazy seed preserved by the collapsed details figure. Replay accepts
  the recording; the two test expectations that assumed an empty
  findings list on a pass verdict were corrected to match the recorded
  output (825bf84fe8, Test-Change trailer in the commit).
- capture-carry-r2 (run 4afb7b29) surfaced a real driver bug:
  restoreCarryLane recopied the kit's unacceptable dist over the
  restored lane, undoing the flattened prices paragraph; drain-clearing
  then re-judged fresh. Fixed at the carry-restore commit — the
  restored dist is the judged site already; only the drain-jetter
  weight edit and the build_id bump run. The bad recording was
  discarded before commit.
- Remaining: re-run capture-carry once a paid_budget slot opens
  (~2026-11-24T07:32Z). With the restore fixed, drain-clearing's render
  key is unchanged, so only the edited drain-jetter page should come
  back fresh.

## Outcome (pass 2, 2026-11-23 ~13:00)

## Outcome (pass 3, 2026-11-23 ~13:30)

Grant N2 widened to 9 sessions / 10 launches. Sessions 8 and 9 spent,
none remain; the 10th session returns to the operator.

Session 8 (capture-acceptable-r2, run ffc15a87): complete recording,
9 findings-free run except two real findings the model kept asserting
on the product page (related-card-default-link-color — it flagged the
anchor, not the h3 my first CSS touched — and gallery-hero-oversized
on the oversized-pointer variation). Verdict fail. THE RECORDING WAS
LOST: git restore + clean reverted it before its commit — recordings
must be committed at collection before any lane surgery.

Session 9 (capture-carry, run d5969987): pretool hook denied the Skill
dispatch — log-collision: restoreCarryLane restored round one's DONE
test-verify.log.md onto the declared log path. The collection retry
never fired because the error message ('none produced a dispatch
receipt') did not match the retry regex. Both fixes committed
(0ec642e761): the restored DONE log is dropped, and the retry regex
now covers the denied-dispatch error shape.

Banked driver work this pass: SITE_REVIEW_SALVAGE collection mode
(2b88e896a1) — the salvaged acceptable run assembled free and replayed
but is superseded; the acceptable lane dist repairs (cb410af61f,
details-collapsed lazy figure keeps the unobserved seed without the
blank gap; link color on the anchor itself); the carry log-collision
and retry-regex fixes (0ec642e761).

Needed sessions after this pass: capture-acceptable (one rerun on the
repaired lane; the details variant preserves the unobserved seed and
both flagged surfaces are repaired) and capture-carry (one rerun; the
lane restore now drops the DONE log and a denied dispatch retries
free). 2 sessions, 2 launches.

## Outcome (pass 2, 2026-11-23 ~13:00)

Blocked on grant N2 again, now at the widened bound. The operator raised
the session bound to 6; all 6 sessions reached a paid launch and a
seventh was launched in error before the count was re-checked (run
74e2773b, capture-acceptable, still in flight when the pass stopped).
The stop_line fires: acceptable needs one rerun and carry still needs
its session.

Session ledger (every entry reached a paid launch):

| # | run-check | run | outcome |
|---|-----------|-----|---------|
| 1 | capture-unacceptable | d9575928 | PAIRING_UNMATCHED_FILE halt (data_file claims); no review |
| 2 | capture-unacceptable-r2 | a9fc4d19 | full review ran, NOT_REPAIRS_GATE (mode: direct); no findings.json |
| 3 | capture-unacceptable-r3 | seat-killed at 120s | capture manifest only; seat timeout killed the driver mid-review |
| 4 | capture-unacceptable-r4 | e80c4b10 | COMPLETE — 9/10 seeds (shape-fit on drain-clearing judged borderline by the model); superseded by the lane-local dist fix, recording overwritten later |
| 5 | capture-unacceptable-r5 | seat-killed at 120s | same seat-timeout kill; capture manifest only |
| 6 | capture-unacceptable-r6 | 60632d77 | detached under systemd-run; COMPLETE — findings.json + repairs.json under run/_variant-review, 10/10 seeded causes over the 5 looked-at routes, committed `30f6a373c3` |
| 7 | capture-acceptable | 74e2773b | launched over the bound in error; session completed orphaned (verdict fail, two real fixture defects: 4200px blank gap + unstyled card link); raw transcript + run/ salvaged to implementation/orphaned-capture-acceptable-74e2773b/ |
| 8 | capture-acceptable-r2 | ffc15a87 | COMPLETE recording, verdict fail (related-card-default-link-color + gallery-hero-oversized); recording LOST by git restore+clean before commit |
| 9 | capture-carry | d5969987 | Skill dispatch hook-denied (log-collision on the restored DONE log); collection retry regex missed the error shape; both fixed at 0ec642e761 |
| 10 | capture-acceptable-r3 | 19d3c46a | COMPLETE, committed b60f5a5a27; verdict pass with one cosmetic operator cause; replay accepts |
| 11 | capture-carry-r2 | 4afb7b29 | drain-clearing re-judged fresh: restoreCarryLane recopied kit dist, undoing the flattened paragraph; fixed, recording discarded pre-commit |
| 12 | capture-carry-r3 | refused | paid_budget refusal: 30 of 30 rolling 24h sessions, fits 2026-11-24T07:32Z |

Sessions needed after this pass: capture-acceptable (1 rerun) and
capture-carry (1) — 2 more capture.ts sessions. The committed
unacceptable recording is exactly the lane the carry round restores.

The seat-kill pattern recurred: a tool-call timeout kills the driver
while the detached claude -p child keeps running orphaned. For the next
pass: always launch captures via `setsid nohup akrogon run-check …`
detached (as r6 and the acceptable run were) — never in a foreground
tool call — and poll the run-check log.

## What landed (committed on the leaf branch, both passes)

- `30f6a373c3` — NEW unacceptable recording under the looked-at +
  cause contract: 10 findings (assembly seeds per-route, the
  'templates/service' family row, writer + 404 redirected to operator),
  looked-at set the 5 covered routes, /services/water-main-repair
  light-measured only; findings.json + repairs.json written through the
  repairs epilogue into run/_variant-review.
- `c9a214b13e` — every case reviews a lane-local dist copy; the
  unacceptable copy flattens the prices section to one paragraph
  (unambiguous shape-fit seed) with build_id bumped in both records.

- `19c11678bc` — replay assertions in `finished-site-review.test.ts`
  (looked-at set, cause-keyed findings, carry block, driver CLI guards);
  committed pre-implementation, was the planned red.
- `95a27858dd` — driver rewrite: real src/pages sources in the fabricated
  page map, `[service].astro` + `services` shared unit under the `service`
  template composition (`pages` member list), per-case handoff ids and
  objective, SEEDED table on `(judgment, route)` with producer sets
  accepting the Step 4 operator redirect, `SITE_REVIEW_CASE=carry` restore
  (same `site-review-unacceptable` lane, lane-local dist rebuild with the
  `products/drain-jetter.html` spec-value edit and a new build_id,
  `SITE_REVIEW_BASE_REC` seam), `checkCarryManifest` hard post-check.
- `ae211e2e24` — `data_file: null` fix: fabricated map claimed
  `src/data/*.json` that the tree never writes; render-paragraph-coverage
  halted `PAIRING_UNMATCHED_FILE` (launch-1 root cause). Free repro passed.
- `e50cb089b1` — `mode: blueprint` handoff + fabricated `.spec` state:
  `run-dir` printed `NOT_REPAIRS_GATE` under the old `mode: direct`
  handoff so findings.json/repairs.json were never written (launch-2 root
  cause). Root state selects `workspace: website`; workspace state carries
  `mode: blueprint`, `blueprint: local-business-website`,
  `phase: development-render-verify`. `run-dir` added to preflight so a
  broken resolution fails free before any paid launch.

## Paid launches (grant N2 ledger)

| # | run-check | launch | outcome |
|---|-----------|--------|---------|
| 1 | capture-unacceptable (d9575928) | paid, reached launch | review never ran: `HALT: PAIRING_UNMATCHED_FILE` at render-coverage; no site-review.json |
| 2 | capture-unacceptable-r2 (a9fc4d19) | paid, reached launch | full review ran, site-review.json with 9 cause-keyed findings written, but `run-dir` → `NOT_REPAIRS_GATE` under `mode: direct`; no findings.json/repairs.json |
| 3 | capture-unacceptable-r3 (timed out at 120s from this seat) | paid, reached launch | capture manifest + tile JSONs written; seat killed the driver mid-review (missing `timeout` parameter on the launch command); no site-review.json |

Two `run-check` calls exited before launch with `DirtyWorktreeError`
(uncommitted capture.ts edits; uncommitted recording leftovers) — no paid
launch, not counted. Free repros ran after each repair (scratch tree +
pairing halt, scratch tree + run-dir); launch 3's preflight `run-dir`
passed, proving the launch-2 fix.

Sessions used: 3 of 3. Remaining for criteria 1+2: unacceptable,
acceptable, carry = 3 more sessions — impossible inside the bound.

## Blocker (current)

None. The leaf is done under the corrected criterion 2: both committed
recordings replay green through emit and repair, the carry round's
driver code stays committed, and the carry half of criterion 2 is
stated unproven above with its capture command. The pass ends for
check.review.
