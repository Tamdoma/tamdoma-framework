# Focused check 4, purchase-command, round 1, slot D

Defects only. Read 2026-11-12.

- D1 (U4, the named step dead-ends for the account case). When the live log's domain equals the planned name and only the account differs, moving the log to `superseded-*` leaves the site with no live log. The site then takes the normal path, and domain-check on the new account reports the name not registrable, because the old account owns it or is registering it. That halt names no step. The operator has followed the instruction and is stuck, with the purchase counted but unusable. The step for this case should be the opposite: keep the log and restore the assignment to the log's account (the assignment precedence is ledger label, then config override, per the comment at `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:87-93`, read by me at HEAD 1ade05db39), then rerun. Moving the log aside is right only when the planned name changed, or when the log's status is `failed`. Evidence for "not registrable": tier 1, Cloudflare OpenAPI domain-check text (`domain_unavailable` = already registered), read 2026-11-12.

- D2 (U4, scope wording). "Before any reconcile read" covers only `registering` logs, while "any status" and Q4 mean every live log of a work-set site (`registered`, `zone_ready`, `domain_ready`, `failed` too). A `domain_ready` log for another name would otherwise reach "ledger write only" unchecked. Say "before any use of a work-set site's live log".

- D3 (U8 against T1, small). The log schema requires `registration_response.terminal_status` whenever that object is present, with the values `succeeded`, `failed`, `action_required`, `blocked`, `timeout` (reader agent quote of `.claude/skills/dev-cf-domain-purchase/data/purchase-log.schema.json:51-63`, not opened by me). When success comes from the registration resource alone, because the workflow is no longer readable, the shape does not say what that field holds. State it: `succeeded`, with the resource read stored in `attempts`. Otherwise the leaf either invents a value or fails its own schema.

No defect found in U1, U2, U3, U5, U6, U7.
