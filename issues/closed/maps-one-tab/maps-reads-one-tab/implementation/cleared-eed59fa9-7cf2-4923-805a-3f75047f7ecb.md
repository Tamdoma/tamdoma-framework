# Capture recovery for eed59fa9-7cf2-4923-805a-3f75047f7ecb

Read both capture logs on 2026-11-29. They show the merge suite ending with exit 1 after the local Formspark parallel-port test timed out. The timing ledger has a check start and no check end for this run. The verify pass was 0b802c67-5f6c-4b23-b999-dff6ddaba78e.

The leaf readiness record declares empty grants and retained resources, and the plan declares no live fixtures. The Cloudflare fixture URL in the capture is served by the test's fixture fetch. No grant-based discovery, cleanup or authenticated read applied.

As the local run user, verified that the capture's exclusive lock was available, the run scope, guard and verify pass service were inactive and unloaded with no cgroups, the admission record and detached worktree were absent, and no wrapper-owned leaf scratch, verify evidence directory or /tmp/akr-run/run-VLbHoA remained. No cleanup action was needed. The capture pair is preserved.
