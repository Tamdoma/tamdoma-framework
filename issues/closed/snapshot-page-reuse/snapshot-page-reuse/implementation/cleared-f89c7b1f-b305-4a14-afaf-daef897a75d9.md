Cleared 2026-11-18 for run f89c7b1f-b305-4a14-afaf-daef897a75d9 (capture-repro-content-forecast).

Discovery: the capture pair holds only the bun test banner and two schema warnings — the run was killed by the 120s shell timeout mid-test, not by a test failure. The rerun (capture-repro-content-forecast2, run f55bd0c5) completed the same test in 185s and passed all four cases.

Cleanup: pgrep for prepare-briefs / f89c7b1f finds no live process; the test's shared fixture /var/tmp/akrogon-content-run-baseline-repo does not exist and its flock /var/tmp/akrogon-content-run-baseline.lock is an old empty file from 2026-11-11, not this run. Other `bun test` processes live on the machine belong to different worktrees (verify-history-free, dev-cf-workers-deploy, arch-plan-satellite-network suite) and are untouched.

Absence read: nothing this run created remains; no state to restore. The pair is retained beside this note.
