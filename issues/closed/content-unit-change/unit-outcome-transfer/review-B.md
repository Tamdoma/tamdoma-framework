# Review B: unit-outcome-transfer

Date: 2026-11-03
Phase: check.review
Base: `77206757568c265027fca044f970fc0e40d700df`
Reviewed head: `a6afdb27713bdb43f375e715fb3a605dd229977f`
Verdict: **ready**

## Findings

No Fixes, Nits or operator actions. Reviewed the whole two-file diff independently against the brief, binding design, plan and implementation report. No code or tests changed during this review.

## Criteria

- **C1:** The locked transfer admits only live, complete predecessor records with matching artifact/input revisions, equal unit entries minus status, and no rewrite-set membership. The recorded transition retires two units, adds one, excludes rewritten and changed units, preserves carried history and provenance, and exercises `unitStatus`, `unfinishedUnits` and the real `batch-lane.ts sync` after publication.
- **C2:** Optional generation participates in canonical request identity. Publication at the existing manifest path makes predecessor records non-current. The three-generation retirement/re-add proof keeps the re-added unit pending. Existing literal request-id regression expectations remain unchanged for manifests without generation.
- **C3:** Both writers share the existing flock and atomic store rename. The transfer appends only to the successor request and leaves existing successor records intact. The pre-publication rerun proof produces byte-identical store contents, keeps the predecessor current before publication and retains predecessor records afterward. Interruption safety is supported by the unchanged atomic-write mechanism and those observable pre-publication assertions.

## Verification

Read the retained logs with `akrogon log` rather than rerunning unchanged proofs:

- `check transfer-tests: 0 implementation/check-transfer-tests-1793714122475-3670570.log` — all five criterion tests pass, 59 assertions.
- `check outcome-regressions: 0 implementation/check-outcome-regressions-1793714126775-3671901.log` — all 28 evaluator/consumer regressions pass. The combined invocation retains both planned files and `--isolate`.
- `check typecheck: 0 implementation/check-typecheck-1793714132280-3675801.log` — planned hooks typecheck passes.
- `check cheap: 0 implementation/check-cheap-1793714174113-3689973.log` — configured check passes. Verify receipt `ad1a637c-ca3e-4bfd-9edc-7495470d63d1` records setup 0 and cheap 0 on the reviewed head, completed `2026-11-03T13:56:14.119Z`.
- `check plan-tests-red2: 1 implementation/check-plan-tests-red2-1793713931487-3637205.log` — deliberate pre-implementation failure: missing transfer export and generation-insensitive identity. These are the expected planning reds, followed by the green criterion proof.
- `check review-b-receipt: 0 implementation/check-review-b-receipt-1793714310448-3757556.log` — receipt read-back, unchanged HEAD, clean worktree, and no test/helper edits after the test commit. No later edit invalidates the proof logs.

The report uses the planned proof commands without filtering or disabling tests. No proof-command correction was needed. The configured receipt and current criterion evidence are sufficient, so no suite was rerun.

## Test-Change trailers

`77206757568c265027fca044f970fc0e40d700df..HEAD` contains no `Test-Change:` trailers. The only changed test path, `.claude/hooks/tests/unit-outcome-transfer.test.ts`, is newly added in `0065c0f7c35c4648777aa696cebbd9d868d92ffe` and unchanged by the product commit. No existing test, assertion, fixture, expected output or runner configuration was changed or deleted. The installed `src/test-files.ts` path rule therefore requires no existing-test change justification.

## Documentation and scope

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, and the write-content init/sync manifest procedures. No documented caller behavior changed: rewrite bookkeeping still leaves identity unchanged, and sync still derives status from current outcome proof. The additive transfer export stays within this leaf's scope. No `AREA.md` is changed, so the changed-area path-listing requirement does not apply.

The cited attempt-idempotency lesson history was checked against the live implementation. Transfer preserves attempts, fingerprints and predecessor history; it changes no existing deduplication behavior and retires no lesson. No reusable Nit remains to record.
