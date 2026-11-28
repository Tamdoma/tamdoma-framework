# Slot B review

**Verdict** `fix`

- Base `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8`
- Reviewed head `2b6d9ba729211bf70df7ef449e59b9a1c4984c1d`

## Fixes

1. **F1. Rewritten update pages still read pending.** The update-cycle producer emits existing pages with `review_only: true` through `prepare-briefs.ts:490–507` and `unitFor` at lines 325–335. The recorded satellite-update fixture also carries this flag alongside a page and evidence path. At completion, `unit-outcomes.ts:346–351` classifies the dispatch as `satellite-update`, while lines 549–584 still run the satellite page evidence check. The reader's `ordinary` restriction at lines 715–722 then leaves the page on byte equality. With only `review_only: true` added to the first rewritten page in the planned boundary fixture, real assembly succeeded but sync returned that page pending. This can re-dispatch a completed page in a real update cycle and violates K1/K3 and the currency outcome in criterion 1. Exercise the producer's review-only shape in the boundary proof and pass the resolved page path to the granting check where that kind requires an artifact path.
2. **F2. A non-satellite completion can skip byte equality.** The public `batch-lane.ts create` command accepts a manifest and chosen worker independently (lines 297–332), and `evaluateAttempt` applies the satellite page check only for a `write-satellite-batch` handoff. Both satellite and non-satellite workers can produce `ordinary` records. The reader at `unit-outcomes.ts:715–718` treats both as satellite whenever the manifest unit has page-shaped fields. In the boundary proof's existing `dev-extract-batch` case, changing only the published title changed the recorded page bytes and preserved the page body. The reader returned complete, allowing consumers to skip a changed artifact. This violates K1 and criterion 2. The existing case adds body text, causing the unintended satellite check to fail and masking the missing worker distinction. A bytes-only change in that case discriminates the two rules.
3. **F3. Unreadable page or evidence aborts the status read.** If a saved artifact path becomes unreadable, the derived branch calls `fileBytes` before the content check (`unit-outcomes.ts:729,745`). The helper converts ENOENT to null and rethrows other read failures (lines 225–231). Replacing either previously recorded file with a directory produced EISDIR and aborted `readOutcomes`, which also prevents `batch-lane sync` from reporting the affected unit pending. K4 and criterion 2 explicitly require a not-current result for unreadable artifacts. The planned deletion cases exercise ENOENT only.

## Verification

- Read back `check implement-criterion-proof-final: 0 implementation/check-implement-criterion-proof-final-1795565376301-2128761.log`. The committed head ran the planned `bun test ./.claude/hooks/tests/satellite-page-currency.test.ts` with three passing tests after the final product edit. The command and selected cases match the plan. The planning test blob matches the reviewed test, and the branch diff changes no runner configuration. The plan's standalone proof is separate from the configured cheap run.
- Read back `check plan-red-on-main: 1 implementation/check-plan-red-on-main-1795565200388-2060292.log`. Its only failure is the two ordinary rewritten rows reading pending. The planning violation logs show failures when evidence or artifact checks are disabled. They leave the worker distinction and non-ENOENT read errors unproved.
- Read back `check review-b-currency-edges: 1 implementation/check-review-b-currency-edges-1795565567390-2188777.log`. Four temporary variants of the committed boundary test independently exercised the review-only row, the non-satellite title-only edit, and the two EISDIR cases. Each failed as described above. The probe files were cleaned up. An earlier wrapper invocation that did not receive its script on stdin produced an empty log and supplies no proof.
- The implementation recorded a green configured `akrogon verify` receipt on this head. Read back `implementation/check-cheap-1795565400997-2129570.log`. The review ran no paid or outside stage. `git diff --check` passed and the worktree remained clean.

## Docs and test trailers

Read the reference index, the skills area summary, the satellite prep/finalize and review instructions, and the batch and log contracts. No documented behavior changed. No AREA file is in the diff. No `Test-Change:` trailers in `origin/main..HEAD`. The sole test file was added during planning, its frozen blob is unchanged, and no existing test was changed or deleted.

## 2026-11-25 check.repair

Both initial reviews cover head `2b6d9ba729211bf70df7ef449e59b9a1c4984c1d`. A's Fix 1 and B's F1 describe the same defect. Read back `check review-b-currency-edges: 1 implementation/check-review-b-currency-edges-1795565567390-2188777.log` and checked the planned boundary proof and adjacent outcome tests. Each finding needs a product change plus a case that fails on this head. The existing green proofs miss all three. No B repair commits or new proof runs were needed for the handoff.

### Handed to A

- **F1 (also A Fix 1)** needs code and proof together. The boundary's two rewritten units are ordinary, and the existing satellite-update replay checks status only on the recorded artifacts. Exercise a valid rewrite of a `review_only` unit in the existing boundary proof and preserve the granting check's artifact-path requirement.
- **F2** needs code and proof together. The current non-satellite fixture's body edit fails both the byte comparison and page evidence checking. The title-only edit preserves the body and exposes the missing distinction. Preserve byte equality for non-satellite completions and prove it with that input.
- **F3** needs code and proof together. The current page/evidence negative cases delete the files and exercise ENOENT. The read error escapes for a directory at either path. Prove that a non-ENOENT read failure for each makes the satellite page pending without aborting the status read.

## 2026-11-25 check.review after check.fix

**Verdict** `fix`

- Base `32ce6d03d3e19726e3c4ad1733a4389f4db22cb8`
- Prior reviewed head `2b6d9ba729211bf70df7ef449e59b9a1c4984c1d`
- Reviewed repair head `35c7dffc45b1f5146ad2ef79aa9a2b9df8f285f3`

F1 is resolved. The test assembles and rewrites a `review_only` page, and the reader rechecks that `satellite-update` record with a non-null artifact path. F3 is resolved. A directory at either saved path yields pending while the status reader still evaluates the healthy rows.

**F2 remains open.** The repair infers that the satellite writer granted completion from the evidence key in `artifact_revision` (`unit-outcomes.ts:729–735`). The public batch dispatcher can choose a worker independently of the manifest (`batch-lane.ts:297–332`). The completion hook passes that worker's resolved log to the evaluator (`skill-completion.ts:277–285`). The log contract accepts files listed in any worker's `units[].outputs` (`log-facts.ts:143–147`), and the evaluator records each such file's hash regardless of the worker (`unit-outcomes.ts:537–553,243–252`). The hash therefore exists both when the satellite check added the path and when another worker reported it. That second route still lets the non-satellite record stay complete after its page bytes change, which can skip work at sync or dispatch and violates K1 and criterion 2. The repair needs reliable provenance for the granting attempt and a regression case that includes the evidence file in the non-satellite log.

- Read back `check checkfix-cases-red-before-repair: 1 implementation/check-checkfix-cases-red-before-repair-1795565780332-2262362.log` and `check checkfix-criterion-proof-final: 0 implementation/check-checkfix-criterion-proof-final-1795565848875-2281842.log`. The planned command ran the repaired test after the product edit on the recorded head. It went from three suites red on the test commit to three green on the repair head. The neighbor run recorded 451 passes, and the configured cheap verify receipt was green on the repair head.
- Read back `check recheck-b-non-satellite-reported-evidence: 1 implementation/check-recheck-b-non-satellite-reported-evidence-1795565961415-2314950.log`. A temporary variant of the boundary test added the manifest's exact evidence path to the existing non-satellite worker's output list. The real evaluator recorded an ordinary complete outcome and the evidence hash. After the existing title-only edit, the row read complete where pending is required. F1 and F3 stayed green in that run. The temporary test was cleaned up.
- `0666a82c4b` carries the only `Test-Change:` trailer, for `.claude/hooks/tests/satellite-page-currency.test.ts`. The cited brief criteria justify the added update and unreadable cases and the title-only revision of the non-satellite fixture. The expected statuses and runner configuration are preserved. No AREA file changed and no documented behavior changed. `git diff --check` passed.

## 2026-11-25 check.repair after re-check

Repaired repeat F2 on `35c7dffc45b1f5146ad2ef79aa9a2b9df8f285f3`. The prior repair missed because the artifact revision includes paths declared by any worker in its log. The same key can also come from the evaluator's satellite check, so its presence cannot identify which worker granted completion.

Searched the shared evaluator, page-evidence predicate and outcome readers for the same inference. Artifact membership was used as worker identity only in `revisionsMatch`. Both `readOutcomes` and `transferInventory` call it. The writer-side predicate already uses the handoff skill. The separate website review path still records its own byte revisions.

- `d9fb18b42ee69454b4e3547748ddd7786e889012` adds the red-first case using the existing evaluator and status boundary, with the non-satellite worker reporting the page evidence as an output and a title-only edit changing the saved bytes. `check repair-b-f2-red: 1 implementation/check-repair-b-f2-red-1795566124686-2339840.log` fails only the added case. The test trailer cites the log contract and criterion 2.
- `52f3f686f4eed1ac1e9bf8ae4f2405f28d7e9164` fixes the source of the classification. The existing `satellite-update` kind identifies its writer. For an ordinary page-shaped outcome, the reader uses the winning attempt's parsed log skill only when the saved fingerprint matches. If that log is unavailable or has changed, the ordinary outcome uses byte equality. No outcome format change or migration is required.
- `check repair-b-criterion-proof: 0 implementation/check-repair-b-criterion-proof-1795566175501-2349463.log` runs the same planned command on the committed repair, with all four tests passing. The update rewrite and unreadable-file cases still pass. `check repair-b-outcome-consumers: 0 implementation/check-repair-b-outcome-consumers-1795566178776-2349468.log` records 159 passes across seven unchanged consumer and outcome suites.
- `akrogon verify` recorded green on the repair commit, with `implementation/check-cheap-1795566197365-2349653.log`. Diff whitespace check passed and the branch is clean.
