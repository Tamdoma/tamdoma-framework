# Brief: receipt-pin-portable

## What

The gate-receipts provenance test "receipt epilogue_sha256 matches the epilogue recorded at source_revision" in `.claude/hooks/tests/gate-receipts-live-replay.test.ts` runs wherever the file it reads at the receipt's `source_revision` is available, and is reported as skipped, not passed, where it is not. This removes its missing-object failure from snapshot consumers' `hooks:verify` (B F8).

## Why

Tamdoma/tamdoma-framework#460: consumers updated by the snapshot updater can lack framework commit efe5dad5e, so `git show` exits 128 and `hooks:verify` stays red after every update. The test is the only guard against hand-editing the receipt's hash (the 2026-10-27 B-F1 move, 3ab005ff2). It stays enforced wherever the recorded object is available, which includes the full framework checkouts the merge lane uses; where the object is absent, including shallow or partial checkouts, it is unverified (B F8).

## Done-criteria

1. Where the receipt's recorded `test-verify/SKILL.md` object is absent, the historical-hash check is reported as skipped and its file reports no failure from it.
2. Where the object is present, the committed receipt's captured hash is accepted.
3. Where the object is present, a receipt whose `epilogue_sha256` is set to the current epilogue hash (the B-F1 hand-patch) is rejected by the historical-hash check, even with the declared drift sidecar in place.
