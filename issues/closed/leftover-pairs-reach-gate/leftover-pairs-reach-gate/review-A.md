# Review A: leftover-pairs-reach-gate

Base: `4582ea625b` (origin/main at implement end). Reviewed head: `6f0d43ef23`. Blind initial review; no contact with the peer seat.

## Verification evidence read

- `implementation/report.md` — full, links every done-criterion to its proof log.
- `implementation/check-c1-leftover-pairs-1796214664782-2305591.log` — 298 PASS / 0 FAIL, including `a leftover pair with no holder passes verify and approval` and `a design finding on a spent site halts DESIGN_REPAIR_REQUIRED`.
- `implementation/check-c2-status-variety-1796214585613-2304849.log` — 69/69 PASS incl. all four VARIETY cases.
- `implementation/check-c5-blocked-surface-1796213807061-1818797.log` — scan test green.
- `implementation/check-c5-prep-record-1796213856058-1819677.log` — design-prep 89/89.
- `implementation/check-merge-units-1796214578640-2304539.log` — all-kind 35 + verify-rendered-review 30 green.
- `implementation/check-rendered-pairs-1796214674342-2343124.log` — RENDERED_PAIRS PASS.
- `implementation/check-rebind-ignore-1796214689798-2343348.log` — 2+14+4 green.
- `akrogon verify` green receipt on `6f0d43ef23` (setup + cheap).
- Planning-time red evidence confirms failure propagation through the harness runner: the planning red run of the same fixture harness exited 1 with FAIL lines, so the green exit 0 here is not vacuous.

## Diff inspection notes

Read in full: `verify-rendered-review.ts`, `design-prep.ts`, `gather-network-state.ts`, both replay readers, `runbook.md`, `rendered-review-verify.md`, and every test diff. Traced these scenarios concretely against the merged code:

- No-holder pair, outside-only pair, halting-group pair: all three write nothing (the three `continue`/fall-through paths verified line by line).
- Mixed spent/fresh pair: the pick prefers the open holder, then the in-scope count holder; the spent member never blocks the pair. Matches locked decision 1a's rescue reading.
- Spent finding-site: `DESIGN_REPAIR_REQUIRED` pushed with `site=<id>` + findings + the `operator_named_sites` route; alone it keeps its code; combined it collapses with the other classes. Detail string verified against the T1b assertions.
- design-prep: ignore branch prints the exact line, writes nothing, leaves the request unconsumed; operator redesigns never pass through the allowance re-check (they are `repair = null`), so the ignore line cannot swallow a redesign. `gate_reasons` = live review reasons only. Prep JSON carries no `blocked` key.
- STATUS gather: absent file → zero effect; unparsable → exactly one `variety_findings_unparsable` attention risk, never partial; each `same_design` row → one risk + per-member warnings. No version bump, validateState passes.
- The pairs tuple shape (`[left, right]`) in requests predates the leaf — verified in the pre-leaf source; not a regression.
- `second-design-verdict.test.ts` deletion justified: its sole expectation pinned the deleted surface; the kept behavior is covered by the rescue test and the rewritten spent-finding unit test. Trailers present and cited.
- spine-test deletion of the blocked-file absence assertion: the writer no longer exists and the scan test globally proves absence; deleting the now-uninformative line is consistent with the outcome.

## Fixes

### F1 — `rendered-satellite-variety.md` still teaches the deleted blocked-row routing as the live system behavior

`.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` line 29: "verify turns same-design pairs into design-review requests **or blocked rows** and routes a converged home-photo group to photo repair."

- Realistic source: this document is the variety unit's dispatch prompt — it ships inside every `network-variety` batch dispatch on every real network walk, and it is the primary doc an operator reads to understand where same-design pairs go. Verified live: the file exists at the cited path with the quoted sentence on the reviewed head (`grep` output above).
- Consequence today: anyone tracing a same-design outcome — exactly the #1000 scenario this leaf exists to fix — is sent looking for `homepage-design-blocked.json` rows that verify can never write again. The operator-facing narrative of the routing contradicts the system in the leaf's own domain.
- Gap it hits: implement's standing rule to update every doc the diff makes stale, and the leaf's outcome that the blocked path disappears from the system's description of itself (criterion 5's letter covers only the literal names, which this sentence avoids — the behavior it narrates is the deleted one).
- Repair: rewrite the clause to the live routing (requests for holder pairs; pairs with no holder or outside scope stay in `variety-findings.json` and surface through the pre-gate STATUS variety entries; photo convergence to photo repair). One line.

## Nits

### N1 — Proof commands as run deviate from plan.md's named commands, with no correction recorded

plan.md names `bun <file> --only "<case>"` for T1a/T1b and `--test-name-pattern` for the design-prep proof; implement ran `bun test --isolate … -t '<name>'` (a no-op filter on a case-runner, so whole-file runs) and full files. Substance is unaffected — every run was a superset of the planned proof and the criterion cases pass in kept logs, and failure propagation through `bun test` on the harness is proven by the red planning runs. Deferred because verification is not weakened. Promotes to a Fix if a future pass treats the planned command as the contract or the deviation hides a narrower failure.

### N2 — The optional `halts` parameter silently drops DESIGN_REPAIR_REQUIRED entries for callers that omit it

`mergeVarietyFindings(..., halts?)` pushes with `halts?.push` — a caller without the array (all unit-contract callers) observes findings on spent sites vanish entirely (no request, no halt, nothing). Today's only production caller passes the array, so no consequence yet. Promotes to a Fix when a second production caller appears or a test pins the unit contract as production behavior.

### N3 — The halt collapse counts entries, not classes, so two spent finding-sites collapse the sole design class into REPAIR_REQUIRED

`collectedHalts.length === 1 ? … : "REPAIR_REQUIRED"` — two sites with design findings in one round produce two entries, losing the `DESIGN_REPAIR_REQUIRED` code even though only one class collected. The doc says "one class keeps its own code". Deferred because the pre-existing classes (`page_content`, `photo`) aggregate per-site identically, so the implementation is consistent with the system's established reading, and the full detail still names the class. Promotes to a Fix if the per-class code is ever required for single-class multi-site rounds (e.g. by an operator tooling consumer of the halt code).

## Docs check

Behavior-changing docs in the diff (`rendered-review-verify.md`, `runbook.md`) read and verified accurate against the merged code. Doc sweep for stale blocked-row narrative found F1 (above) as the only remaining live claim. No `AREA.md` files in the diff. `design-prep` skill docs carry no stale blocked-key claims.

## Verdict

`fix` — one Fix (F1, one-line doc correction), three Nits recorded.
