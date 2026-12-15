# Merged: leaf-review-1

Skipped relabelling (one consultant return). Seat B, address t66y (restarted fresh from t66w for this check), collected 2026-12-13T08:06Z. Return: `slots/leaf-review-1-B.md`.

- F1 (upgrade design, proof order: `upgrade.test.ts` helpers are file-local and importing the file registers the suite): fixed. The proof uses a throwaway copy of the test file outside the worktree with imports rewritten to the worktree, one appended case run alone.
- F2 (upgrade design: the existing recovery setup exits `UPGRADE_BUMP_NO_CHANGE` before the decision): fixed, confirmed at `run-upgrade.ts:1208-1210`. The case uses `commitSha: BUMP_COMMIT`, confirms `UPGRADE_NO_GO`, and criterion 1 is scoped to that run.
- F3 (upgrade brief and design: keys and count do not prove the base value): fixed. The run prints `active_worker_version` and expects `deploy-1` on the base.
- F4 (lint design: "fix the statement" edits outside ownership): fixed. A new hit is reported and the pass ends `failed` for an owner.
