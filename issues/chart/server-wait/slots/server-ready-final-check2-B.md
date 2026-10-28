Defect: item 1's correction says Astro has already killed the server when the launcher exits 1. On its timeout path, installed Astro 7.3.3 `cli/server.js:background` sends `SIGTERM`, removes the lock and exits 1 without awaiting the child's exit. Launcher completion therefore does not prove daemon termination. Removing the fixture root immediately can race a still-exiting server, and the removed lock cannot serve as evidence that it stopped.

Correct the termination guarantee and require the failure-cleanup validation to cover this timeout path. Do not justify skipping shutdown handling by treating a sent termination signal as a completed exit.

Evidence: better-than-training, installed Astro 7.3.3 `node_modules/astro/dist/cli/server.js:background`, timeout branch inspected during B's opening map on 2026-10-27. It calls `process.kill(childPid, "SIGTERM")`, then `removeLockFile(...)` and `process.exit(1)`, with no child-exit await.
