# Merged notes: page-status Q1

Sources: A's notes (below, written before reading B and C), page-status-B.md, page-status-C.md.

## Options

- (a) Derive (A,B,C). A stored `complete` record of a satellite page unit is current while the check that granted `complete` (`domainCheck`, including `checkPageEvidence`) still passes on disk and `input_revision` still matches; byte equality with `artifact_revision` is dropped for this unit kind, for `complete` records only (B). Covers every rewriter that ends in `assemble-page.ts`, including operator commands with no completion event (B R1, C). One edit point: `revisionsMatch`, which `readOutcomes` and `transferInventory` call (B R2, C). Walks in flight heal on the next read with no migration code (B R4). Preserves the writer `attempt_id`, so accepted triage dispositions (`residue-triage.ts` `evaluatorCurrent`) stay current (B). The in-review `finalize-network.ts` sync reads complete because assembly stamped evidence first (C).
  - Cost: `artifact_revision` hash values become writer-time history for page units (A,B,C); "something rewrote this page after the writer" leaves the content store and moves to forks/review-binding.md (B C2); any assembly with unchanged inputs reads `complete`, whoever ran it (A,B,C), acceptable because review freshness is a separate fact and hand edits without assembly fail `checkPageEvidence` (B,C).
- (b) Notify (rejected A,B,C). Misses rewriters without a completion event (B X1, C); a chain that breaks on one missed notify (B X2); grows the completion hook against lock 2a/4a (A,B,C); the in-review sync runs before the hook (B X4, C); needs repair handoffs to dual-write into a second store while `advance-phase.ts` and `gate-repairs-adapter.test.ts` pin the receipt store (A,B,C); walks in flight stay pending (B X6); overwrites the writer `attempt_id` and voids triage acceptances (B X7).

## Earlier rejection (signpost 3a)

`review-copy-cost/forks/writer-outcomes.md` rejected relaxing `revisionsMatch` for website pages, which own no binding, so relaxing there meant no check. Here the byte check is replaced by the check that granted `complete`, scoped to satellite page units; other lanes keep byte equality (A,B,C).

## Evidence

- better-than-training, repo code 2026-11-24: `unit-outcomes.ts` `revisionsMatch`, `readOutcomes`, `transferInventory`, `domainCheck`, `evaluateUnits`, `kindFor`; `page-evidence.ts` `isSatellitePageUnit`, `checkPageEvidence`; `verification-gates.ts` reads `artifact_revision` keys only and rehashes disk; `residue-triage.ts` `evaluatorCurrent` (A,B,C).
- better-than-training, recorded fixture: `hooks/tests/fixtures/unit-outcome/satellite-update/.../write-satellite-batch/2026-10-08-...-r1-b1.md` lists body, evidence and page in `units[].outputs[]` (C).
- practitioner: Kubernetes design principles (status reconstructable by observation, edge triggers only an optimization); Mokhov, Mitchell, Peyton Jones, "Build Systems à la Carte" (stored output hashes are the wrong trace when outputs are edited outside the build by design) (B).

## Binding parts of (a)

- K1 Branch on `complete` records of satellite page units only; non-complete records and every other lane keep byte equality (B P1, C P6).
- K2 One exported predicate over the manifest unit's own fields (`evidence_path` under `/04-content/evidence/`, `unit_type` not in `NON_PAGE_UNIT_TYPES`), imported by `evaluateUnits` and `revisionsMatch`; no new `UnitKind`, so stored records heal (B P2, C P1).
- K3 `revisionsMatch` calls the same `domainCheck` `evaluateUnits` calls; `readOutcomes` and `transferInventory` pass the request manifest and its dir; paths resolve through `resolveDeclaredPath` (B P3-P4, C P1, P5).
- K4 Fail closed: absent manifest unit, unreadable page or evidence, or a failing check reads not current (C P2).
- K5 `run-satellite-cadence-capture.ts` `dropStaleOutcomeRecords` re-implements the raw hash comparison and would delete valid reviewed or repaired records; it switches to `readOutcomes` currency (C P3, one contract per lock 2a).
- K6 The repair receipt store stays as it is (B Q2, A).
- K7 Proof: one deterministic boundary test, no session or paid run: five page units recorded complete through `evaluateAttempt`; two rewritten through real `assemble-page.ts` (review and repair), one brief changed, one page edited without assembly, one untouched; `batch-lane.ts sync` and `unfinishedUnits` report exactly the brief-changed and hand-edited units pending; red first on main (B, C). The reconcile carry (`transferInventory`) is observed in the same test (B Q4, C).

## Open points (A's reading, for rebuttal)

- O1 `dilutor_choice` units (C Q1): a `dilutor_choice_stale` repair rewrites a non-page unit whose currency stays byte-based, so it still reads pending after a repair. A's reading: out of this leaf; #872 observes page units only, and a choice repair is an update-cycle path neither report reached. Recorded under Off route.
- O2 Brief byte stability on a `content-prep` rerun (C Q2): affects both options equally; not this fork.
- O3 `finalize-network.ts` #634 preflight and the `parallel.md` whole-manifest sync warning stay (B P6).
- O4 Website `write-batch` repair outcomes (C Q3): Off route.
