# Merged map: satellite-ops-fixes

Sources: slots/map-A.md, map-B.md, map-C.md (main 34b0efd19, 2026-11-19). Tags name the slots that hold a line. A spot-checked the cited lines its picks rest on: link-allocator.ts:191-210, republish.ts:96, record-fixture-weave.ts:618, design-prep.ts:706-729, 780-786, 847-850, check-design-instructions.ts:25, verify-rendered-review.ts:1307-1327.

## Q1 · #725 where the binding fix sits

- 1a reader binds only open entries that carry a `new_article` idea; writers unchanged (A,B). Reason: fits are read only by `new_article` idea id (network-plan.ts:1423-1430, site-draws.ts:1304-1305) and only drip writes `new_article` ideas; one rule covers republish, swap, rebalance, fixture-weave and the stale-proposal case, and fixes the consumer's already-open cycle f53f2515 with no ledger edit (6a). Cost: one function, two callers, tests. Later risk: the field keeps two meanings on disk (B).
- 1b 1a plus writers store null and the schema allows null (C). Reason: 3a, wrong state at creation. Cost: schema type, four writers (republish, dilutor-opener via swap and rebalance, record-fixture-weave), republish.test.ts pin, about 20 fixtures (B count). Already-open cycles still need 1a's reader rule.
- 1c per-entry origin field (none). Breaks every 0.4.0 ledger (`additionalProperties: false`, C) or needs a schema bump; reported cycle stays blocked.
- Writers: four non-drip writers, not two (A,B,C); record-fixture-weave.ts:618 is a fifth hash source in test machinery (C).
- Mirror case cannot occur: drip apply refuses UPDATE_CYCLE_OPEN (A,B,C). Real mirror: drip-proposal.json is never removed, so a later non-drip cycle refuses (A,B,C). Archiving the file at cycle close: rejected, the status report reads it (B).
- Pitfalls: a bound drip entry with an edited proposal must still refuse (A,B,C), removed by a negative done-criterion; preview path uses a simulated ledger (B), removed by proving through `network-plan.ts --preview`; existing tests list one site only and no test covers the refusal (B,C).

## Q2 · #726 where the redesign reason comes from

- 2a both: operator text per site in the request file plus pending gate reasons prep already reads and today consumes unused (A,B,C). Blocked rows only at the package's current revision (B,C).
- 2b operator text only; 2c gate reasons only (none).
- Shape: sibling map beside `operator_named_sites` so network-plan.ts:925-938 and run-satellite-live-replay.ts:1017-1021 keep reading the list (B,C); A named a per-site `reasons` map without placing it.
- Bad request shape (non-object, blank entry, key outside the named list) refuses loud (C).

## Q3 · #726 a named site with no reason at all

- 3a refuse naming the site (A,B). Reason: the reported failure is an unreasoned redesign that changed nothing; 6a no old-shape fallback. Cost: about ten fixtures write the old shape (B).
- 3b allow, with a "replace from scratch" signal (C). Reason: an operator may want a fresh take with no gate finding. Cost: the reported no-op round stays possible.
- Middle reading (A): refuse only when operator text and gate reasons are both empty.

## Q4 · #726 how the redesign reaches the worker

- Carry a `redesign` object in the spec on every fresh unit over a saved package: operator-named and moved-plan-inputs paths alike (B,C); fields like `{replaces_revision, operator_reason, gate_reasons}` (B) or `{trigger, previous_revision, reasons}` (C).
- Objective: spec only (B) or also a one-line summary in the objective (C). The reporter's jq workaround edited the objective.
- site-design.md says a present `redesign` means the saved package is replaced and the reasons say what must differ (A,B,C).
- SITE_KEYS in check-design-instructions.ts:25 must declare the key or spec validation refuses it (C, confirmed).
- Same-id handoff is not rewritten (design-prep.ts:783-786), so a reason edited before dispatch is ignored (C, confirmed).
- Runbook and skill text name the request file and field; today no doc names it (B).
- No script compares old and new package bytes; the designer's choice is read, and the rendered-review gate judges later runs (A,B,C).
- Recording and split: no recording of the site-design unit exists (homepage-chain uses a fixture for it) (A,C). B split a worker-text leaf for a paid re-record under N1; C proposed an optional paid proof leaf. A: one leaf, no paid run, because nothing is re-recorded and a model choice never buys a paid call alone (standing-design).
- Destructive prep (delete the package first): rejected, breaks prep idempotency and leaves no package on failure (B,C).

## Q5 · #727 which side is right

- Fix the doc frontmatter line to `<network_root>/STATUS.html` and `<network_root>/08-review/logs/status-report.log.json` (A,B,C). No `.status-report.json` exists. Moving the render breaks five consumers (B,C).
- New test: C adds an assertion; B notes test-audit-satellite-network/test/run-fixtures.ts:5283 already proves the root path.

## Q6 · #728 the post-registration command

- New companion script; purchase-domains.ts stays the only billing command (B,C; A implied). Folding into purchase-domains.ts: rejected, it holds the purchase lock during waits and its stop point was a decision of leaf domain-lane/purchase-command (B,C).
- Zone: no create; a missing zone halts CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT (A,B,C). POST /zones has no code anywhere and is a live mutating call the hard limits forbid.
- Activation: one check per run, pending sites reported and rerun later (A,B); bounded poll (C). No bound has a named source (B).
- Existing-mode adoption in the same script (A,C) or recorded only (B, scope).
- Pitfalls: index clobber by a one-site `writeTerminalPurchaseState` call, removed by `rebuildPurchaseIndex` (B,C); keep `approval` and `registration_response.attempts` or `sumPriorSpend` halts later (C); existing mode writes `configured`, not `purchased` (C); log ownership between the two commands (C); prose pin purchase-domains.test.ts:743-760 and env-file list check-domains.test.ts:297-331 (B,C); verify-activation.md promises TTLs nothing records (A,B,C); lock held, partial-network outcome, idempotent rerun (C).
- Proofs: GET /zones?account.id&name with the hosting pool's `CF_<acct8>_API_TOKEN` needs one real read-only observation, N3 pending (A,B,C). The 2026-10-27 zones proof (issues/closed/emdash-convert-parity/setup-doctor-truth/readiness.yaml) used a different token and query, so it does not count (A). NS resolution through `cloudflareTransport().resolveNs` observed free on 2026-11-19 (A).

## Split

- A,C: four free leaves (#725, #726, #727, #728). B: five (#726 in two). C: optional fifth paid proof leaf.
- No blocked-by between seeds (A,B,C). #728 waits on N3 for its charting proof (A,B,C).

## Open questions

- B: check operator-network-spread map for overlap with network-plan.ts or the purchase lane.
