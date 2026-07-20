# Subroutine: connectors/archive-cf-pages-project

## Purpose

Record the three CF Pages archival operations for every deployed site and preserve terminal status evidence for retry or operator follow-up.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `site_id` | string | Site whose Pages project is being archived. |
| `project_name` | string | Current CF Pages project name. |
| `archive_contract_path` | path | `data/cf-pages-archive-contract.json`. |
| `report_path` | path | Mutable tear-down report path. |

## Procedure

1. Load the archive contract.
2. Execute or fixture-substitute `unbind_custom_domain`.
3. Execute or fixture-substitute `suspend_deploy_hooks`.
4. Execute or fixture-substitute `rename_project`.
5. Record every operation even when an earlier operation fails.
6. Use `failed` for retryable API failures.
7. Use `not_supported_by_api` only with manual follow-up text.
8. Attach operator acceptance when a not-supported operation is accepted.
9. Never promote a project to archived while an unaccepted operation remains.
10. Write the operation rows into the report payload.
11. Keep the snapshot folder untouched.
12. If peer execution is unavailable, use the fixture mock only in fixture mode.

## Outputs

| Output | Location | Description |
|---|---|---|
| operations | report | Per-op terminal statuses. |

## Verification

- [ ] The three operation names match the data contract.
- [ ] Failures preserve structured context.
- [ ] No snapshot file is edited.

