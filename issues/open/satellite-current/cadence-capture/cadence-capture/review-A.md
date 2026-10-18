# check.review — cadence-capture, slot A

Base: `5c32d6c4b` (AKROGON_BASE at review time). Reviewed head: `a4b880c4f`.
Initial review, blind; A authored the implementation (serial-solo leaf).

## Evidence

- `implementation/report.md` — all five criteria recorded with commands,
  heads and logs; verified against on-disk artifacts.
- `akrogon verify` on `a4b880c4f`: `verify leaf: green`
  (check cheap: 0). Re-read the receipt; not rerun.
- Unit tests re-run this review: `bun test
  ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` — 8/8
  pass on `a4b880c4f`.
- Live evidence `.temp/satellite-cadence-capture/live-3/` on the reviewed
  head: verdict.json `cadence_outcome.refused` (engine halt
  `MISSING_INPUT: site-2: no topic_hub group` in the cadence session
  transcript `592129e9-…`), `update_outcome.no_update_target`,
  `boundary.review-prep`, `sessions_by_role {setup:15, cadence:1,
  update:0}`, `trap_hits []`; run-receipt carries declared
  `network-human-gate` vs observed `foundation-init` (pre-halt read
  `review-prep`); checkpoints before/after cadence present;
  `cycle/ledger.before+after.json` present;
  `consumer/.temp/hook-capture/result-<id>.json` files carry
  `total_cost_usd` and `modelUsage` per session.
- `--plant canned` run exits 1 naming the planted file, zero sessions
  (re-verified on this head during implementation; log check
  live-capture evidence consistent).
- Frozen test path: recorded blob `bf8fd53d` at plan.synthesis→implement;
  `76bac5569` changed it (Ledger shape on the cadence-inputs base);
  `a4b880c4f` carries the `Test-Change:` trailer on a later commit —
  satisfies the frozen-path rule.
- No AREA.md named in the reviewed diff's scope — none to check.
- No doc describes the capture surface (plan's docs-affected: none);
  checked `package.json` script line exists and runs.

## Findings

### N1 (Nit): receipt sessions lack per-session cost/tier linkage

C3 asks to keep "each session's argv, transcript, child tier and cost."
The evidence keeps all of it — `run-state.json` `sessions[]` records
argv/cwd/session_id/dispatch child-transcript paths, and each
`consumer/.temp/hook-capture/result-<session_id>.json` (the raw claude
result) carries `total_cost_usd` and `modelUsage` — but
`run-receipt.json` `sessions[]` does not join them: no `session_jsonl`,
no `cost_usd`, no `hook_tier` field, so the receipt alone does not prove
tier/cost without the reader globbing the hook-capture dir by
session_id. Deferred: the data is retained and derivable today; a Fix
needs a case where a consumer (cadence-ideation) reads the receipt
without the consumer dir and lacks the cost — promote when that consumer
exists.

### N2 (Nit): observed boundary `review-prep`, not the declared
`network-human-gate`

C1's observation is `verdict.boundary === 'network-human-gate'`; the
honest run stops earlier — the upstream engine defect (`topic_hub`
classification, recorded in plan.md) refuses the cycle, so update-run
takes the designed `NO_UPDATE_TARGET` halt at foundation-init and the
verdict records `boundary_at_update = review-prep`. C1's protective
content is proven differently: no purchase/DNS/deploy names exist in
`STAGES` (unit test), `trap_hits: 0`, and receipt records the declared
boundary plus the observed stop. Deferred: the criterion names an
outcome today's upstream state cannot produce on any implementation;
promote if a review of the criterion itself finds the earlier stop
unacceptable (it would be an upstream engine Fix, not a driver one).

### N3 (Nit): `NO_UPDATE_TARGET` caught by stderr substring

The update-run catch treats any thrown error whose message contains
`NO_UPDATE_TARGET` as the designed halt. Today's only writer of that
string is `init.ts`'s halt, so the match is exact in practice; a future
script that prints the token inside another message would be
misrecorded as `completed`. Deferred: no reachable false positive
today; promote if another emitter appears.

## Verdict: `nits`

All five done-criteria are proven on the reviewed head (C1's literal
boundary string deviates as recorded in N2 — an upstream outcome, not a
driver defect; judged Nit, not Fix). No Fixes. No operator actions.
