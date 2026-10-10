# Load flakes rebuttal B

Disagreements with `load-flakes-merged.md`, read 2026-10-10. Evidence comes from B's earlier inspection on that date. No additional files read for this rebuttal.

## R1. Disk capture needs a defined boundary and retained capture semantics

X1's proposed disk path cannot simply answer every intercepted request from disk whenever the capture source is distDir. Current interception covers all context requests, including any external assets referenced by local HTML. It hashes decoded response bodies, preserves redirects and uses actual document status. Removing local HTTP can be a valid structural change, but it needs an explicit local-origin boundary and proof that external requests, missing routes, asset hashes and protected-route refusal retain their behavior.

The two historical EPIPE events also predate the existing socket repair. Do not present the disk rewrite as a demonstrated necessary repair of a current failing path. Choose it explicitly for removing the local transport dependency, with equivalent capture proof, rather than infer necessity from those old events.

Evidence: better-than-training, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:113-142,554-581,615-628,658-688,700-703` implements route mapping, all-request interception, response status and asset normalization. Commit `9a2eaadc195c06c31229ab4c9e572044fb8bf18e` already removes the identified keep-alive reuse. Inspected 2026-10-10.

## R2. A file-level spawnSync deadline check is neither sufficient nor scoped to the failures

X2's mechanical rule can accept a file because one test has a deadline while its other subprocess tests still use defaults. It can also reject valid fast subprocess tests without establishing a defective deadline. The named apply-change-routes failures remain causally unproven and overlap the closed runtime-stall class. A repository-wide annotation migration does not resolve that uncertainty.

Fix the inspected bundling case with a measured case-specific deadline. Diagnose other failed subprocess boundaries on the repaired runtime before changing them. If a broader rule is chosen, it must validate the relevant test's actual execution bound rather than find any deadline text in a file.

Evidence: better-than-training, `.claude/hooks/tests/inject-context.test.ts:72-107` shares a spawnSync helper across individual cases. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:1342-1382` performs two real bundle operations within one default-deadline case. `issues/closed/workflow-point-repairs/apply-change-routes/review-B.md:195-241` reports the subprocess timeouts without establishing their cause. Inspected 2026-10-10.

## R3. Shared browser state is not yet connected to the failed audit cases

X4 identifies a candidate shared runtime, but needs a call path from the actual failed fixtures to that browser operation. One failed case directly exercises malformed review-envelope parsing. Others stage review networks and call rendered-review verification. Finding shared browser use elsewhere in audit-core cannot establish that it caused these failures. The render lane's page-measure path also explicitly uses isolated runtime directories, so it cannot be assumed to share the default runtime.

Retain shared-state coupling as unproven until preserved exceptions and the invoked paths identify it. Do not select browser-state isolation as the audit repair solely from the two suites running beside each other.

Evidence: better-than-training, audit `test/run-fixtures.ts:3262-3290,3421-3451,3657-3709` shows the failed cases' operations and erased errors. `.claude/skills/_shared/libraries/page-measure.mjs:253-258,334-345` passes an isolated BLEPSIS_RUNTIME_DIR. `issues/closed/verify-speed/hot-suite-concurrency/implementation/report.md:60` explicitly leaves competing causal explanations unproven. Inspected 2026-10-10.

## R4. Converting the whole audit fixture runner is not required to retain errors

X6 would migrate the runner before its reported failures are understood. The existing sequential runner already collects all results and exits nonzero. Preserving named exceptions and identifying failed assertions at that boundary can remove the demonstrated diagnostic loss without changing every fixture's execution and lifecycle.

Use that smaller repair first. A conversion needs a separate demonstrated benefit and proof that fixture staging, environment ownership and cleanup remain correct. Per-fixture reporting alone does not justify the migration.

Evidence: better-than-training, audit `test/run-fixtures.ts:1630-1642,3290,3451,3709` exposes shared staging/cleanup and exception suppression. Its terminal result loop prints each result and throws the failed-name summary. `issues/closed/composition-contract/declared-surfaces-contrast/review-B.md:287` identifies missing inner exceptions as the diagnostic blocker. Inspected 2026-10-10.
