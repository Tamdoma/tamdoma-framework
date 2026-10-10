# Stub recordings final check B

Only missing pieces. Read `stub-recordings-final-shape.md` on 2026-10-10. Repository evidence comes from B's earlier inspection on that date. No additional files read.

## R1. Assert the pin in each executable context, including the restored worktree

Taken 2 checks the pin before the first Wrangler call at each entry point. Restore uses two project-local binaries within one entry point: the consumer repository and the restored worktree. An initial check of the consumer binary cannot establish the restored binary's version. Require the assertion before the first call in each distinct project root, using the same root that the runner will execute in.

Evidence: better-than-training, `.claude/skills/admin-emdash-fleet/scripts/run-restore-drill.ts:338-339` constructs runners for `repoRoot` and `worktree`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:19-21,34-41` resolves the binary from that supplied project root. Inspected 2026-10-10.

## R2. Record scenario conditions as well as argv

Taken 1 needs scenario preconditions and relevant non-secret invocation context. Taken 4 should cover the reported failure cases as well as every command name. The same export command can succeed on an ordinary database and fail on one containing FTS5 tables. Replay must distinguish those cases, including after dynamic database names are normalized. Record the FTS5 refusal explicitly and select cases by their declared scenario, without a handwritten success for uncovered conditions.

Evidence: better-than-training, `.claude/skills/admin-emdash-fleet/scripts/backup-site.ts:148` issues a full remote export. [Cloudflare D1 import/export documentation](https://developers.cloudflare.com/d1/best-practices/import-export-data/), updated 2026-04-21 and read 2026-10-10, documents refusal for databases containing virtual tables. The command alone does not describe this condition.

## R3. Define sanitization before committing captured streams and files

Taken 1 records stdout, stderr and file outputs but does not explicitly require removal of secrets, presigned URLs and private data before saving the corpus. Add that requirement to capture and normalization. Use disposable synthetic data and preserve consumed output structure and correlated IDs. Raw private captures must not enter committed recordings. An identity label without credentials does not sanitize command output.

Evidence: better-than-training, `.claude/skills/dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts:15,57-58` substitutes discarded export output rather than recording raw streams. `.claude/skills/admin-emdash-fleet/test/backup-site.test.ts:365-371` checks that invocation records exclude presigned export URLs. Inspected 2026-10-10.
