# Review A: reviewed-pages-stay-complete

Base `7556d9d9b87339faf32d317eaeb876aaab4a84d1`, reviewed head `0f8d20de919a58fce3a3d599b1e088ec32cd298e`.

## Verification

- Criteria 1-3: `bun test --isolate ./.claude/hooks/tests/reviewed-pages-stay-complete.test.ts` on `0f8d20de9`: `check criterion-proof: 0 …/implementation/check-criterion-proof-1795098846461-1522997.log` (11 pass). The test is unchanged since its red-first commit `6fb1f5a3a`.
- `checks`: `akrogon verify` on `0f8d20de9` is green (report).
- Specific concern, existing review and gate tests on the head: `check review-A-gates: 0 …/implementation/check-review-A-gates-1795098947681-1551639.log`. This ran `verification-gates`, `check-review-edit-selection` and `review-copy-edit`.
- Criterion 4: `parallel.md:114` now says that a passing website review keeps the writer record current for pages it edited. Edits outside the review, a hash mismatch and spec drift still read pending, and a non-passing review supersedes nothing. This matches the brief.

## Live contract checks

- Real shapes from the committed rewrite recording (`fixtures/client-voice-spine/website/rewrite`):
  - The review handoff has `outputs.deliverable_dir: /.spec/…/pages/hollow-brook/`, with leading and trailing slashes.
  - The writer `unit-outcomes.json` sits in that same dir.
  - Its `artifact_revision` keys are `/.spec/…/hollow-brook/service-pages/sports-injury.md`.
  - The before-file keys are relative (`service-pages/sports-injury.md`).
  - A probe showed `path.join(resolveRepoPathField(dir), page)` equals `resolveRepoPathField(<store key>)` for these spellings. So the D4 match holds on real input, not only the fixture's.
- Slot dispatch: `resolveDispatchIdentity` returns `handoff.skill`, so a review run through `meta-batch-slot-N` still matches `write-review-copy`.
- Deferred effort recheck: the first completion blocks `EFFORT_UNVERIFIED`, so nothing is superseded. The later passing recheck supersedes once, and a repeat is skipped by `(attempt_id, log_fingerprint)`.
- No existing test drives a `write-review-copy` completion through the hook. `grep` across tests found only the pretool rule in `verification-gates.test.ts`, which passed above. So D7's block on a missing before file changes no existing expectation.

## Plan conformance

D1-D9 are implemented as written. D3 places the call after the final verdict, a placement noted for review in the plan. It is correct: the brief requires "completes and passes", and the plan's V3 violation showed that a call beside `evaluateAttempt` supersedes on a FAILED review. Exclusions held: `revisionsMatch` unchanged, `check` writes nothing, c2 and recordings untouched. No `AREA.md` in the diff. No documented behavior other than `parallel.md:114` changed: `write-review-copy/SKILL.md` Step 3 and `lanes/website.md` name the command, not the record's fields. No `Test-Change` trailers: the only test is new. No grants or paid activity.

## Findings

### Nits

- **N1** `check-review-edit.ts` `websitePage` hashes the page text after it is decoded as UTF-8, while `artifact_revision` hashes raw bytes. They agree for valid UTF-8, which every writer page is. A non-UTF-8 page would only fail to match and supersede nothing, so it fails safe. Deferred because no realistic source writes non-UTF-8 markdown. A real writer page with invalid UTF-8 would promote it.
- **N2** The test checks "batch-lane create does not re-emit" through `createBatchItems`, not the `batch-lane.ts create` CLI. `batch-lane.ts:233` calls that same helper, so the rule observed is the CLI's. Deferred because no divergence exists. A create path that bypasses `createBatchItems` would promote it.

## Verdict

nits
