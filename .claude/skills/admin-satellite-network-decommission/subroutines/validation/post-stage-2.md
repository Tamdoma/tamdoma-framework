# Subroutine: validation/post-stage-2

## Purpose

Gate ledger promotion to archived on terminal domain and CF Pages archive outcomes.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `domain_rows` | array | Domain retirement evidence. |
| `project_rows` | array | CF Pages operation evidence. |

## Procedure

1. Confirm every domain has a retirement mode.
2. Confirm every domain cites purchase id.
3. Confirm every auto-renew warning is recorded.
4. Confirm every project has three operation rows.
5. Confirm operation statuses are terminal.
6. Require manual follow-up on not-supported rows.
7. Require operator acceptance where the plan allows it.
8. Treat failed operation rows as retryable failures.
9. Return archived only when all gates pass.
10. Return stage-2-failed when retry is required.
11. Preserve per-domain progress.
12. Do not delete or prune archive data.

## Outputs

| Output | Location | Description |
|---|---|---|
| stage_2_gate | runtime | Archived or retryable failure decision. |

## Verification

- [ ] Failed operations block archived.
- [ ] Not-supported rows need follow-up.
- [ ] Progress is reportable after refusal.

