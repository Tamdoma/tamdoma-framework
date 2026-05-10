# Subroutine: connectors/retire-domain

## Purpose

Record domain retirement decisions from purchase evidence while keeping Cloudflare auto-renew settings read-only.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `purchase_log_path` | path | Per-site purchase log. |
| `retirement_mode` | string | `let_expire`, `retain`, or `transfer_out_pending`. |
| `report_path` | path | Mutable report path. |

## Procedure

1. Load the purchase log.
2. Extract domain, purchase id, hosting account, and zone id.
3. Resolve the requested retirement mode.
4. For `let_expire`, record the decision without a mutation call.
5. Read auto-renew evidence when present.
6. Emit a hard warning when auto-renew is on.
7. For `transfer_out_pending`, write operator instructions only.
8. For `retain`, document that the domain is decoupled from archive retirement.
9. Preserve purchase id traceability in the report.
10. Do not infer cancellation or refund semantics.
11. Do not edit registrar account state.
12. Halt if the purchase log is missing terminal domain evidence.

## Outputs

| Output | Location | Description |
|---|---|---|
| domain_report | report | Retirement decision with purchase id. |

## Verification

- [ ] Auto-renew is never mutated.
- [ ] Every domain row cites a purchase id.
- [ ] Transfer-out remains operator-directed.

