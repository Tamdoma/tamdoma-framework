# Design: satellite-pages-derive-currency

## Binding decisions, verbatim

Copied from the chart `issues/chart/satellite-batch-state/`. A's picks are A's under the operator's full-autopilot grant (signposts reply 1a, 2026-11-24), never operator words.

### Satellite page status (issues/chart/satellite-batch-state/forks/page-status.md, Taken)

A's pick under full autopilot, 2026-11-24, not operator words: 1a Derive. Signposts 2a (status from the content a unit owns, one contract, hooks keep hard safety only, no migration) and 4a (fix at the producer: `revisionsMatch` is where the false pending is made).

A stored `complete` record of a satellite page unit is current while the check that granted `complete` (`domainCheck`, including `checkPageEvidence`) passes on disk and `input_revision` matches. Byte equality with stored `artifact_revision` is dropped for every key of such a record, the body file included. Body-file consistency with the page stays the build's `assertBodyBindings` check. "Complete" means the writer need not run again for this page; review freshness is forks/review-binding.md's fact.

Binding decisions:

- K1 Only `complete` records of satellite page units take the derived rule; other records and every other lane keep byte equality.
- K2 One exported field predicate over the manifest unit (`evidence_path` under `/04-content/evidence/`, `unit_type` not in `NON_PAGE_UNIT_TYPES`), exported from a module with no load-time work. `page-evidence.ts` imports it; `isSatellitePageUnit` keeps its `skill === 'write-satellite-batch'` guard and calls it; `revisionsMatch` calls it and loads `page-evidence.ts` only after it matched. No new `UnitKind`, so stored records heal.
- K3 `revisionsMatch` calls the same `domainCheck` `evaluateUnits` calls; `readOutcomes` and `transferInventory` pass the request manifest and its dir; paths resolve through `resolveDeclaredPath`.
- K4 A page unit whose page or evidence is unreadable, or whose check fails, reads not current. A record with no manifest unit keeps byte equality, as today (the repair receipt store depends on this).
- K5 `run-satellite-cadence-capture.ts` `dropStaleOutcomeRecords` keeps its raw hash comparison (Off route).
- K6 The repair receipt store stays as it is.
- K7 Proof: one deterministic boundary test, no session or paid run, red first on main. Five page units recorded complete through `evaluateAttempt`, with writer logs listing body, evidence and page in `units[].outputs[]`; two rewritten as the review and the repair (body edited, the evidence draft's `anchor_judgments_body_sha256` (and `disclaimer_body_sha256` when present) set to the new body hash, then real `assemble-page.ts`); one brief changed; one page file edited without assembly; one untouched. `batch-lane.ts sync` and `unfinishedUnits` report exactly the brief-changed and hand-edited units pending. No `transferInventory` assertion.
- Accepted triage dispositions on a rewritten page are voided by `runArtifactsCurrent` under either option; that stays.

Rejected: 1b Notify (misses rewriters without a completion event such as operator assemble commands; a supersede chain that breaks on one missed notify; grows the completion hook against 2a; the in-review sync runs before the hook; repair handoffs would dual-write while `advance-phase.ts` and `gate-repairs-adapter.test.ts` pin the receipt store; walks in flight stay pending).

Earlier rejection re-decided (signpost 3a): review-copy-cost/forks/writer-outcomes.md rejected relaxing `revisionsMatch` for website pages, which own no binding. Here the byte check is replaced by the check that granted `complete`, scoped to satellite page units.

Standing dissent: none.

### Signposts (issues/chart/satellite-batch-state/forks/signposts.md, Taken)

Operator reply, door t1xr, 2026-11-24, verbatim: "1a | 2a | 3a | 4a | 5a | 6a | 6a | 8a | N1 no | n2 skip". Applies here: 2a (carried 1a one home per fact, status from content a unit owns; 3a one executable contract every side imports; 4a hooks keep hard safety and spend guards only; 5a a test only as a done-criterion's proof, the leaf deletes tests it makes redundant, and a limit, timeout or wait raise is never a fix; 8a new walks only, no migration code); 3a re-decide an earlier rejection against its recorded reason; 4a fix at the producer, a check only where the producer cannot prevent the miss; 6a a review verdict holds only for the exact text it read, and a later rewrite makes only that page's review due again; 7a the page is the content lane's unit. N1 declined: fixtures are synthetic; consumer client files are never copied.

Excluded: forks/review-binding.md and forks/review-loop.md (the review-after-rewrite issue). "Complete" here says nothing about review freshness.

/home/ivan/.akrogon/releases/b39da300b2be6fcfe818016f280bf8b0c228d2c7/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: currency has one right answer per record, proven by one deterministic boundary test on a synthetic network using real `assemble-page.ts`, `evaluateAttempt` and `batch-lane.ts sync`, red first on main (byte equality reads the rewritten pages pending today). Each not-current and byte-equality case is a deliberate break with one right answer. No model or outside stage runs, so nothing is recorded or paid. Tests the change makes false (expectations that a rewritten satellite page reads pending) are rewritten or deleted with their reason.

## Leaf architecture

Owned surfaces: `.claude/skills/_shared/scripts/unit-outcomes.ts` (`revisionsMatch`, `readOutcomes`, `transferInventory` and the manifest and dir they pass on); `.claude/skills/_shared/libraries/page-evidence.ts` (`isSatellitePageUnit` calls the new predicate); one new module with no load-time work exporting the field predicate (location: Open for the plan, under `_shared`); the unit-outcome tests that pin satellite page byte equality.

Interfaces: `revisionsMatch` keeps its call sites. `domainCheck` is the function `evaluateUnits` calls, unchanged. `NON_PAGE_UNIT_TYPES` and `resolveDeclaredPath` are reused as they are. No new `UnitKind`, so stored records heal without migration (8a).

Exclusions: `run-satellite-cadence-capture.ts` `dropStaleOutcomeRecords` keeps its raw hash comparison (CHART.md Off route). The repair receipt store beside `<gate>.repairs.json` stays as it is (pinned by `advance-phase.ts` and `gate-repairs-adapter.test.ts`). `skill-completion.ts` `supersedeReviewedPages` and the website lane are unchanged. The review record belongs to `review-after-rewrite`.

State changes and consumers: a complete satellite page record now reads current after a rewrite that keeps its evidence check passing. Consumers: `unitStatus` and `unfinishedUnits` (unit-outcomes.ts), `batch-lane.ts sync` and `rewrite --units`, `transferInventory` in update cycles. `runArtifactsCurrent` still voids accepted triage dispositions on a rewritten page (kept). A record whose manifest unit is absent keeps byte equality, which the repair receipt store depends on (K4). `readOutcomes` and `transferInventory` already load each request's manifest through `resolveDeclaredPath` and pass it only to `manifestUnitIndex` today. They now also pass it and its dir to `revisionsMatch`, so no caller signature changes (C). A complete page whose frontmatter alone was hand-edited reads pending today and current after this change, by design: `checkPageEvidence` hashes the page body only (B). Open for the plan: which test file holds the K7 boundary test.
