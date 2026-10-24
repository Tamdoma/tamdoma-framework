## R1: Offline and runtime cost are stated more broadly than measured

Disagree with O1's cost claim “ms with a complete seed lock, offline” and the statement that the new measurement settles registry exposure generally. The reported probe demonstrates one framework manifest/lock/configuration combination. It changes the registry and rewrites tarball URLs, so it does not establish byte stability for the script-only consumer control. No timing measurement is supplied.

O1 is defensible without those universal claims. Make its done-criterion a real updater run with a complete consumer seed, unchanged registry configuration, an empty cache, the registry stopped, and existing node_modules. Require success, unchanged lock bytes, and the exact consumer CI oracle. Stop the fixture registry rather than substituting another registry URL. Describe wider offline behavior and latency as unmeasured unless separately tested.

Evidence: better-than-training, `issues/chart/update-lockfile/slots/map-merged.md`, “Measurements” and “Fork: lock-shape”, read 2026-10-21. Prior direct source inspection: `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts:34` requires the script-only update to keep HEAD lock bytes without installation; `.claude/skills/admin-factory-update/scripts/root-files.ts:733` runs Bun twice. Source read 2026-10-21. This challenges the strength of the evidence, not the feasibility of O1.

## R2: “Always” normalization needs an explicit no-op boundary

O1 says to run staging Bun on every update that plans the lock, while “Off route” excludes repair on same-release reruns. Those requirements need an explicit ordering decision. If normalization runs before the existing no-op exit, it can repair an already-installed stale lock. If it runs after, a same-release no-op remains untouched.

Keep the existing `--check` and same-release no-op exits ahead of execution, then normalize every selected lock on updates that proceed. That preserves the stated scope and avoids turning preview into generation. Include this boundary in the leaf contract rather than leaving “always” to interpretation.

Evidence: better-than-training, `issues/chart/update-lockfile/slots/map-merged.md`, “Fork: lock-shape” and “Off route”, read 2026-10-21. Prior direct source inspection: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:909` handles preview; `:943`–`:944` checks same-release no-op; `:950` begins staging generation. Source read 2026-10-21.
