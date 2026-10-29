# Slot B review

Date: 2026-10-28. Phase: check.review, initial blind review.

Base: `867f672f99e92e22e2489c2060563b73a6aecaf0`.
Reviewed head: `723c961575090745db4b1629a6ef7d6f83cb67a7`.
Verdict: **ready**. No Fixes, Nits, unresolved questions or operator actions.

## Scope and contracts

Reviewed the complete one-file diff against brief criteria 1–3, design Q2 and plan D1–D8. The probe and historical read use the same receipt revision, path and repository root. Parsing and probing happen once at module load. The historical extraction and hash comparison remain intact, and both replay cases retain their assertions. The checker, receipt, sidecar and recording inputs are unchanged. No planned test or runner was filtered or disabled.

Opened the checker documentation, `.claude/hooks/AREA.md`, `.claude/hooks/README.md`, `.claude/workflow/AREA.md`, the testing guide and reference index. No documented behavior changed. No AREA.md is in the diff. The unavailable-object path remains explicitly unverified, including framework checkouts that lack the object, as the corrected design requires.

## Verification

- C1, absent object: independently cloned the reviewed branch at depth 1 into a unique `$TMPDIR` directory, installed frozen dependencies and confirmed the exact historical blob was absent. Running the base test in that clone produced `2 pass, 1 fail`, with the historical read exiting 128. Restoring the reviewed test produced `2 pass, 1 skip, 0 fail`. This supplies both fail-before/pass-after and a deliberate break of the skip behavior. The disposable clone was removed and its absence checked.
  `check b-c1-absent-replay: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/receipt-pin-portable/implementation/check-b-c1-absent-replay-1793222236570-2176018.log`
- C2, present object: read back the implementation's current-head run, `3 pass, 0 fail`, including the historical pin.
  `check c2-pin-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/receipt-pin-portable/implementation/check-c2-pin-green-1793222066971-1994717.log`
- C3, hand-patch: read back the current-head proof. The pin alone rejects current hash `958d5c5c…` against recorded hash `d1c34cc4…`, with the sidecar present and both replay tests passing. The proof wrapper succeeds by asserting this expected rejection.
  `check c3-handpatch-red: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/receipt-pin-portable/implementation/check-c3-handpatch-red-1793222072684-1996059.log`

The C2/C3 proof logs postdate the reviewed test commit and show its changed lines. There have been no subsequent test, helper or fixture changes.

The report explains that C1's planned inner run-check invocation cannot resolve an unregistered clone. I accept the command adjustment's equivalence: the same file, cases, clone depth, dependencies and object absence are exercised. I did not rely on its unretained output. The independent C1 run above retains output through run-check from the registered worktree and proves the guard with the base test failing in the same clone.

Read the completed cheap log and the recorded `akrogon verify` receipt `cbd6d704-9709-43d6-8b2f-afc7a9fc0fed`: reviewed SHA, leaf scope, setup exit 0 and cheap exit 0. No missing configured check result and no reason to rerun the suite.
`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/release-hygiene/receipt-pin-portable/implementation/check-cheap-1793222114577-2007612.log`

Review setup used the configured install lock. No live or paid actions or grants were needed. Git diff whitespace checks passed and the implementation worktree remained clean at the reviewed head.

## Test-Change trailers

The only trailer in base..HEAD is in `723c961575090745db4b1629a6ef7d6f83cb67a7`:

> Test-Change: .claude/hooks/tests/gate-receipts-live-replay.test.ts — skip-wraps the source_revision pin where its object is absent (brief criterion 1); no existing expectation changed

The path matches installed `src/test-files.ts`. The cited brief criterion directly authorizes changing the historical test's absent-object result to a visible skip. No existing expectation, fixture or recorded output was changed or deleted.
