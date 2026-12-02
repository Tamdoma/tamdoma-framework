# Cleared run 6d761bd2-565b-47e9-9eaf-cfe89576b51a (u4-deliberate-break, first attempt)

Cause: the invoking shell hit its own 120-second tool timeout partway through the directory run and the capture never reached the exit trailer. The err log is empty; the out log ends mid-suite with no failures recorded.

Discovery: `ps` shows zero `bun test --isolate` processes from this run on the host (count 0). The run's scratch lives under unique mkdtemp parents in the system tmpdir which the tests' detached cleanup removes; `/tmp/akr-run` is empty.

Cleanup: nothing to stop and nothing to remove beyond ordinary tmpdir scratch; no servers from this run remain listening (the run died before any long-lived boot completed, and test servers bind unique free ports on 127.0.0.1).

Absence read: the deliberate-break file `aaa-lane-coverage-proof.test.ts` was removed after the successful rerun; it is absent from `.claude/skills/dev-build-emdash/test/` (verified with ls, 2026-12-01). The criterion-2 proof was completed by the rerun `check u4-deliberate-break: 1` in `check-u4-deliberate-break-1796173425053-3473608.log` (739 tests across 61 files, the deliberate failure red as designed), so this abandoned attempt carries no evidence the rerun lacks.
