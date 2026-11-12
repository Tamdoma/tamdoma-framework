# Merged notes, fork review-facts

A, 2026-11-12, from review-facts-A.md, -B.md, -C.md, -D.md. Tags cite only lines each slot wrote. All evidence is repository code at HEAD 07d7438ba6, read 2026-11-12, unless marked.

## Q1 Envelope home: how the phase close finds the one path

Options:
- O1 `gateReceiptDirs` returns the network's `08-review` dir for the rendered-review-verify gate, built from the handoff's `inputs.network_id` through the exported `reviewEnvelopePath` (A,B). B: return it as the only candidate for this gate, so no stale alias can win; A: put it first. Cost: generic gate code learns one satellite route by import (A,B).
- O2 Add `join(deliverableDir, '08-review')` as a candidate and state in the blueprint row that this gate's `deliverable_dir` is `<network_root>` (C). Cost: relies on a declared value nothing enforces (C states this).
- O3 The verify stamp names the envelope path; `gateReceiptDirs` reads the stamp at `outputs.log_path` first (D). Cost: a stamp field, a stamp reader in generic code, a root parameter (D).
- Rejected by all who weighed it: requiring `report_dir` (locked); a second envelope copy (C,D); relying on `deliverable_dir` happening to be `08-review`, which is how #589's network would have worked by luck (A,B,C,D).

Evidence:
- `inputs.network_id` is filled from the blueprint binding by `handoff-resolver.ts`, and satellite-network-v2's Entry says every handoff carries it (B). C could not prove production handoffs carry it and rejected O1 for that reason (C).
- B ran today's `gateReceiptDirs` on a blueprint-shaped handoff with no report_dir or run_dir: it returned `<network>/_variant-review`, `<network>`, `<log-dir>/<id>`, never `<network>/08-review` (B).
- `validateHandoffOutputs` requires `log_path` always and `deliverable_dir` for artifact-type skills (C,D). advance-phase has no network knowledge today (C,D).
- `gateReceiptDirs` serves both advance-phase and batch-lane (B). The `gate-repairs.ts run-dir` CLI and the orchestrator's repair loop use `gateRunDir` (D, unasked).

Shared parts (A,B,C,D): verify writes through the exported `reviewEnvelopePath`; `gather-network-state.ts`, `discard-update.ts` and the design acceptance `review_record` (kept relative to the network root, B,C,D) derive from it; `satellite-trial-ledger.ts` stops copying the chain and takes a root parameter so it resolves inside a captured consumer checkout (B,C,D). Binding by `gate_handoff_id` stays (A,B,C,D).

Pitfalls:
- `resolve-gate.ts` reads the fixed path with no id binding, so a halted rerun after an accepted round could approve an older envelope; the subroutine says the envelope is absent on HALT, but nobody confirmed the writer removes it (D). Removed by a fixture: accepted round, halted rerun, approve.
- Old envelopes in `08-review/_variant-review` on built networks: id binding skips them; fix forward via the next verify run (A,B,D).
- Today's fixtures always set `report_dir`, which is why tests never saw #589; the fixture must become blueprint-shaped without it (B,C).

## Q2 Halt scope on STATUS

Options:
- O1 Fix the producers: a phase that logs per-site failures logs per-site completions for the sites it covered (network-plan over `affected`), and a site-less pre-pass failure in `render-sites.ts` names its recorded targets; STATUS keeps its per-site filter (A,B). B adds: the state label comes from the ledger row, and a halted or aborted row yields "Resolve halt reason" even with no failed entry. Legacy null entries: B infers scope from site-owned deliverable paths; A applies no legacy rule (fix forward).
- O2 Halt only from the ledger row (`current_state === 'halted'` with `halt_reason`); the phase log is display-only "last error" with null entries treated as covering every site (C). C names the producer fix as the step that removes the remaining scope gap, outside the status leaf.
- O3 One helper `latestPhaseEntries` where a null entry covers every site; halted when the ledger row says so or the latest covering entry is failed (D). D accepts that a subset rerun's null completion clears an excluded site's old failure.
- Rejected: halt from the ledger row alone with no log reading, which loses non-halting pre-pass failures that `render-sites.ts` logs for STATUS on purpose (A,B,D); null covers every site as the halt source (A,B,C); a new `site_ids` field on live ledgers (B,D); comparing timestamps (B,D).

Evidence:
- `network-plan.ts` plans over `affectedSites` and appends one `site_id: null` completion per run whatever the subset; failures name the site (A,B,C,D).
- Only `site-draws.ts` `isPlanRecorded` reads network-plan completions and any completed entry satisfies it (A).
- Null-site writers: `init.ts`, `render-sites.ts`, `audit-core.ts` (D, via a Haiku reader, lines not all opened).
- The ledger sets `current_state: 'halted'` and `halt_reason` together; #614's site-15 was never halted (A,B,C,D). STATUS never reads `halt_reason` today (D).

Pitfalls:
- Old ledgers keep null completions, so #614's own network still shows its stale halt until a rerun under O1 without a legacy rule (A); B's legacy inference parses machine-local absolute paths (C calls it fragile).
- Producer changes reach two more skills (C). The status card shows the action but not the reason (D, unasked).
- Who moves a site out of `halted`, and is `halt_reason` cleared then (C, unasked).

## Q3 Account source

Options:
- O1 Extract the `sites` builder of `purchaseApprovalFor` into one exported function (D: `plannedPurchaseSites`, returning label and account id); approval and STATUS both call it (D; A floated the same extraction as open for the plan).
- O2 STATUS calls `assignedHostingAccounts(config, ledger, sitesNeedingPurchase(...) ids)` in the same order as approval (B,C).
- O3 STATUS calls `purchaseApprovalFor` itself (A). Rejected by B,C,D: it needs a gate handoff id and stamps a time, so STATUS would fake an approval.
- Rejected by all: simulating all sites or a different order, because round robin counts earlier picks, so the pairs could differ from what approval records (A,B,C,D); moving the resolver to `_shared` (A,C).

Agreed parts (A,B,C,D): sites outside the purchase set show a recorded label (ledger `cf_hosting_label`, then the `per_site_overrides` label, C) and are never simulated; deployed sites read the deploy contract's real fields (`cf_hosting_label`, `_deployment_id`, B adds `cf_account_id`); the gatherer's local deploy type and schema go and the contract type is imported (C,D); show the account id next to the label so the operator compares the same `domain@account` strings approval prints (C,D).

Empty pool and other pick halts: show the code in the account cell and warnings, never fail the verify gate, because STATUS renders inside the gate run and a throw becomes a new block (A,B,C,D). How: B branches on the empty pool before calling the resolver and lets other halts surface through the existing partial-render path with their code; C,D catch the named halt types only (`PURCHASE_ACCOUNT_UNASSIGNED`, and the `pick-hosting-account` halts `EMPTY_HOSTING_POOL`, `INVALID_HOSTING_LABEL`, `POOL_ACCOUNT_DRIFT`, `STICKY_REQUIRES_LABEL`, D).

Pitfall: domain-lane may edit `purchase-approval.ts` this session. D: order status-facts after domain-lane, or domain-lane carries the extraction. C: import only, no move.

## Q4 Test wiring

Options:
- O1 Add the file's path to the existing `test:audit-satellite-network` script, which `framework:verify:core` runs; a change to what blocks, so an N4 item; if declined, the leaf still fixes and runs the file (B,D).
- O2 O1 plus a kind-parity test reading the schema the parser imports (C).
- O3 Neither in this chart; record the class (A, by signpost 4a: the producer is correct and a stale unit test reaches no production).
- Rejected: parity without wiring (B,C,D); a new dedicated script (C,D).

Evidence: 11 of 16 `*.test.ts` files directly under `skills/_shared/libraries/` are in no script; six run 60 pass, 0 fail (D). `framework:verify` runs with `--no-exit-on-error` (C).

Where slots differ: Q1 O1 vs O2 vs O3; Q2 producer fix vs ledger-only halt vs null covers all; Q3 extraction vs direct call; Q4 wire (B,C,D) vs not (A).
