# Final shape: page-status Q1 (A's pick 1a, round of 2026-11-24)

Corrections from the rebuttals are marked [corr].

Pick (a) Derive: a stored `complete` record of a satellite page unit is current while the check that granted `complete` (`domainCheck`, including `checkPageEvidence`) passes on disk and `input_revision` matches. Byte equality with stored `artifact_revision` is dropped for every key of such a record, the body file included [corr C2]. Body-file consistency with the page stays the build's `assertBodyBindings` check.

Binding parts:

- K1 Only `complete` records of satellite page units take the derived rule; other records and every other lane keep byte equality.
- K2 [corr C3] One exported field predicate over the manifest unit (`evidence_path` under `/04-content/evidence/`, `unit_type` not in `NON_PAGE_UNIT_TYPES`). `isSatellitePageUnit` keeps its `skill === 'write-satellite-batch'` guard and calls the field predicate; `revisionsMatch` calls the field predicate. No new `UnitKind`, so stored records heal.
- K3 `revisionsMatch` calls the same `domainCheck` `evaluateUnits` calls; `readOutcomes` and `transferInventory` pass the request manifest and its dir; paths resolve through `resolveDeclaredPath`.
- K4 [corr B D1] A page unit whose page or evidence is unreadable, or whose check fails, reads not current. A record with no manifest unit keeps byte equality, as today (the repair receipt store depends on this).
- K5 [corr B D2, C2] Off route: `run-satellite-cadence-capture.ts` `dropStaleOutcomeRecords` keeps its raw hash comparison. Switching it needs a consumer repo root, `revisions_current` and its own proof; it does not affect #872. Recorded only.
- K6 The repair receipt store stays as it is.
- K7 [corr B D3, C2] Proof: one deterministic boundary test, no session or paid run, red first on main. Five page units recorded complete through `evaluateAttempt`, with writer logs listing body, evidence and page in `units[].outputs[]`; two rewritten (body edited, then real `assemble-page.ts`) as the review and the repair; one brief changed; one page file edited without assembly; one untouched. `batch-lane.ts sync` and `unfinishedUnits` report exactly the brief-changed and hand-edited units pending. No `transferInventory` assertion.
- [corr C1] Removed claim: (a) does not keep accepted triage dispositions current on a rewritten page; `runArtifactsCurrent` voids them under both options, which is wanted.

Off route additions: `dilutor_choice` repair currency (O1), website `write-batch` repair outcomes (O4), cadence-capture drop (K5).
