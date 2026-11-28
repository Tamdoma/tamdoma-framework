# Fork notes B: page-status, Q1

Paths are under `.claude/` unless they start with `issues/`. Blind notes. Read: INTAKE, the fork's Question and Carries, the locks, the two related Questions, my own map, and code.

## 1. Pick: (a) Derive

Rule: a stored `complete` record of a satellite page unit is current while the check that granted `complete` still passes on disk and the unit's `input_revision` still matches. The granting check is `domainCheck` in `skills/_shared/scripts/unit-outcomes.ts`: every declared artifact exists and is non-empty, and `checkPageEvidence` (`skills/_shared/libraries/page-evidence.ts`) passes. Byte equality with the stored `artifact_revision` is dropped for this unit kind, for `complete` records only.

Reason:

- R1. It is the only option that meets the done-criterion for every lawful rewriter. Review, repair, swap repair and the operator assemble commands that `finalize-network.ts` `main` prints all end in `assemble-page.ts`. An operator command has no completion hook, so (b) can never record it.
- R2. One edit point serves every reader. `revisionsMatch` is the only currency function. `readOutcomes` and `transferInventory` both call it, and `unitStatus` and `unfinishedUnits` read its result.
- R3. Lock 1a: the page and its evidence file already own the fact "this page is whole". The stored hash is a second home.
- R4. Walks in flight heal on the next read, because stored records stay as they are. The network in #872 would read complete with no migration code (lock 8a).
- R5. The earlier rejection does not apply. `issues/chart/review-copy-cost/forks/writer-outcomes.md` rejected "relaxing revisionsMatch (shared by four batch lanes)" for website pages, which own no binding, so relaxing there meant no check. Here the byte check is replaced by the same check that granted `complete`. The other lanes keep byte equality.

Cost:

- C1. For a page unit the stored `artifact_revision` becomes history: the bytes the last writer attempt produced. It no longer describes disk after a review or repair.
- C2. The content lane loses "something rewrote this page after the writer". Nothing consumes that signal today except the harmful re-dispatch. `forks/review-binding.md` owns it from now on.
- C3. Any assembled body with unchanged inputs reads `complete`, whoever assembled it.
- C4. One branch for one unit kind inside a shared function.

### The three required points

What a reader of `artifact_revision` sees after the change:

- `hooks/infrastructure/verification-gates.ts` `unitArtifactPaths` and `problemRecordContext`: reads only the keys (paths) and rehashes them itself through `hashArtifacts`. Unchanged.
- `transferInventory`: calls `revisionsMatch`, so a reviewed or repaired page now carries across `batch-lane.ts reconcile`. Today it is skipped silently and reads pending under the successor request. The copy keeps the stale hash map verbatim, which is harmless under C1.
- `workflow/scripts/advance-phase.ts` `coverageMissingUnits`: reads `unfinishedUnits`, so a re-entry at `content-writing` sees reviewed and repaired pages as covered.
- `hooks/infrastructure/residue-triage.ts` `evaluatorCurrent`: needs `revisions_current === true` plus the pinned `attempt_id` and `input_revision`. Under (a) all three hold across a review, so an accepted disposition stays current. Under (b) `supersedeReviewedArtifacts` overwrites the top-level `attempt_id` with the review handoff id, which voids every acceptance pinned to the writer attempt.
- `prepare-briefs.ts` `main`, `batch-size-fit.ts` `createBatchItems`, `batch-lane.ts` `sync`, `retirement-retry.ts`, `forecast-content.ts`: read status only. They read `complete`.
- `supersedeReviewedArtifacts`: website only, untouched.
- I found no other non-test reader that compares a stored hash with disk.

Operator hand-assembly reading `complete`: acceptable, and needed. In this lane `complete` answers one question: must the writer run again for this page. A page with a bound evidence file and an unchanged brief does not need the writer. Reading it `pending` is what does harm, because `prepare-briefs.ts` then sends the writer over the operator's text. Review freshness is a separate fact: the hand assembly changes `body_sha256`, so the record in `forks/review-binding.md` makes that page's review due. A hand edit of the page file without assembly fails `checkPageEvidence` (`body_hash_mismatch`) and reads `pending`, and `assertBodyBindings` (`workspaces/seo/satellite-network/lib/body-binding.ts`) refuses it at the build.

Cheapest proof: one deterministic test, no session, no hook, no paid run. It extends the existing describe "unit-complete-by-own-content: page evidence decides the outcome" in `hooks/tests/unit-outcomes.test.ts`, which already has `writeSatellitePage`, a writer `evaluateAttempt` and a `sync` read.

1. Record five page units complete through `evaluateAttempt`.
2. Rewrite pages 1 and 2 as a bound page and evidence pair (the review and the repair).
3. Change the brief bytes of page 3.
4. Edit the body of page 4 without touching its evidence.
5. Leave page 5.
6. Assert `batch-lane.ts sync` writes `complete` for 1, 2 and 5 and `pending` for 3 and 4, and `unfinishedUnits` returns exactly 3 and 4.

Red first on main: pages 1 and 2 read `pending`. The review and the repair need no separate modelling, because under (a) neither writes to the store. Limit of this proof: `writeSatellitePage` builds the pair by hand. `skills/write-satellite-content/test/assemble-page.test.ts` "AC5.2 clean assembly writes contract output" covers the real producer, and I did not read its assertions. If it does not assert that the pair passes `checkPageEvidence`, step 2 runs the real `assemble-page.ts` on that file's fixture.

## 2. Rejected: (b) Notify

- X1. It cannot cover a rewriter that has no completion event: the operator assemble commands, and any future script that assembles. Each new rewriter is a new place to forget.
- X2. The supersede is a chain. `supersedeReviewedArtifacts` acts only when the pre-review hash equals the stored hash. One missed notify (a repair before a rework review, a hand assembly) leaves the stored hash behind, and every later supersede skips that page.
- X3. It grows the completion hook (`hooks/posttool/skill-completion.ts` `supersedeReviewedPages`), against lock 4a.
- X4. The in-review sync runs before the hook. `finalize-network.ts` syncs inside the review session, so "stops writing `pending`" needs a special mode or a second sync after completion.
- X5. Repair attempts record beside the frozen repairs envelope by design (`batch-lane.ts` `repair`, pinned by `hooks/tests/gate-repairs-adapter.test.ts`). Recording them into the content store too is a second write for one fact.
- X6. Walks in flight stay pending. Fixing them needs migration code, which lock 8a rules out.
- X7. It voids accepted triage dispositions (see `evaluatorCurrent` above).
- X8. Its proof needs the hook path, a before record with hashes and a repair completion. More fixture for a weaker guarantee.

## 3. Evidence

- E1. better-than-training, repo code, 2026-11-24. `unit-outcomes.ts` `revisionsMatch`, `readOutcomes`, `transferInventory`, `domainCheck`, `evaluateUnits`: one currency function, and the page-evidence check already gates `complete`.
- E2. better-than-training, repo code, 2026-11-24. `page-evidence.ts` `isSatellitePageUnit` needs `skill`. A stored record has no skill field, and its `kind` is `ordinary` or `satellite-update` (`kindFor`). `revisionsMatch` receives the manifest unit only.
- E3. better-than-training, repo code, 2026-11-24. `residue-triage.ts` `evaluatorCurrent` and `verification-gates.ts` `problemRecordContext`, as described above.
- E4. better-than-training, repo code, 2026-11-24. `finalize-network.ts` `main`: the preflight comment says an assemble "writes page bytes the unit's completion record did not hash" and the sync "would flip the unit back to pending". The defect class was known and guarded in one place.
- E5. better-than-training, repo test, 2026-11-24. `hooks/tests/unit-outcomes.test.ts`: a placeholder evidence overwrite flips a page to `pending`. This still holds under (a), because a placeholder fails `checkPageEvidence`.
- E6. operator, INTAKE #872, 2026-11-24. 80 of 103 pending after a review and two repair rounds. The review worker's log names `finalize-network.ts`.
- E7. practitioner, Kubernetes design docs (resource management proposal and the early design principles), searched 2026-11-24, archived copies. "Resource status must be reconstructable by observation", and edge-triggered behaviour "must be just an optimization". Option (a) is the observed form and (b) is the event form.
- E8. practitioner, Mokhov, Mitchell and Peyton Jones, "Build Systems à la Carte" (ICFP 2018, JFP 2020), searched 2026-11-24. Up-to-date checks compare current values with recorded traces. The condition that flips their advice: the output must not be edited outside the build. Here it is edited by design, so a stored output hash is the wrong trace, and inputs plus a self-check on the output are the right one.

## 4. Pitfalls and what removes each

- P1. Applying the rule to records that are not `complete`. A failed or unresolved page never passes the evidence check, so `revisions_current` would read false forever and its accepted triage disposition could never be current. Removed by branching on `complete` only. Other records keep byte equality.
- P2. Identifying the unit kind at read time (E2). A new `UnitKind` would leave existing records as `ordinary` and walks in flight would not heal. Removed by one exported shape predicate over the manifest unit's own fields (`evidence_path` under `/04-content/evidence/`, `unit_type` not `dilutor_choice`, `chrome` or `display`), imported by both `evaluateUnits` and `revisionsMatch`.
- P3. Two copies of the completion check. Removed by having `revisionsMatch` call the same `domainCheck` that `evaluateUnits` calls.
- P4. The page path. `unitPathOf` needs the manifest and its dir, and `revisionsMatch` gets only the unit. The leaf passes the request's manifest through. It does not take paths from the stored key list.
- P5. A later reader treats the stored hash as disk truth (C1). Removed by the one-line contract at `revisionsMatch` and by `revisions_current` staying the only exported answer.
- P6. The #634 preflight in `finalize-network.ts` and the whole-manifest `sync` warning in `workflow/orchestrator/parallel.md` Selected-page rewrite become stricter than needed for this lane. Leave both. They are a later cleanup and not this leaf.
- P7. A reader takes `complete` to mean reviewed. Removed by `forks/review-binding.md` owning review freshness, and by this leaf's criterion saying `complete` means the writer does not need to run.
- P8. The website supersede stays next to the new rule, so two designs live in one file. Accepted. The website lane is off route in CHART.md.

## 5. Questions the fork does not ask

- Q1. Do `review_only` update units on existing pages (`kind` `satellite-update`) follow the same rule? They pass through the same page-evidence branch in `evaluateUnits`. My answer is yes, with one predicate.
- Q2. Does the repair receipt store stay as it is? My answer is yes. It is the gate's own attempt record, and the content store no longer needs to hear about repairs.
- Q3. Is the manifest `status:` line a second home for status? `create` and `prepare-briefs.ts` ignore it and read the store. It is a display cache written by `sync`. Out of scope here, and the done-criterion is worded through it.
- Q4. Should the leaf's criterion name the reconcile carry (`transferInventory`) as a second observable? An update cycle that shrinks the manifest after a review hits it, and `forks/review-binding.md` Q1 names that same cycle.
