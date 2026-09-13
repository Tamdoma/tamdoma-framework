# Subroutine: connectors/deploy-link-removed

## Purpose

Build a surgical link-removal deploy handoff for each live or halted-with-prior-deploy site and record deploy evidence.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `site_root` | path | Site folder. |
| `link_plan_path` | path | Per-site link plan. |
| `deployer_entrypoint` | path | Peer deploy script; defaults to `dev-cf-pages-deploy/scripts/run-per-site.ts`, env override for fixtures. |
| `log_path` | path | Per-site deploy log path. |

## Procedure

1. Load the link plan.
2. Reject unknown `link_plan_schema_version`.
3. Read exact link-bearing URL and payload signature locations.
4. Build a peer handoff with link-removal-only mode.
5. Invoke the peer entrypoint through Bash.
6. Keep the original site source folder immutable.
7. Record `link_removed: true` only when the deployer reports success.
8. Record `link_removed_at` from the deploy result timestamp.
9. Record a deployed-tree hash.
10. Preserve the peer response body for debugging.
11. Halt on missing deploy evidence.
12. Do not fall back to a full content pass.

## Outputs

| Output | Location | Description |
|---|---|---|
| deploy_log | `09-deploy/deploy_log.json` | Link removal deployment evidence. |

## Verification

- [ ] Unknown schema versions halt before deploy.
- [ ] The deploy handoff uses only documented peer fields.
- [ ] Original content folders are not rewritten.

