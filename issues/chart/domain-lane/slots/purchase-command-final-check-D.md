# Focused check, purchase-command, round 1, slot D

Defects only. Read 2026-11-12. Code facts marked "agent" come from my reader agent's quotes at HEAD 1ade05db39, not opened by me.

- D1 (Q2 against code, pays then fails). "Sites ... that are not domain_ready" read literally includes sites in `deploying`, `live` and `handed_off`. HEAD uses `DOMAIN_READY_STATES` = those three plus `domain_ready` (`purchase-approval.ts:67`, read by me). Say "not in `DOMAIN_READY_STATES`".

- D2 (Q5 against code, pays then fails). Only `planned`, `audited`, `approved`, `deploying` and `halted` may move to `domain_ready`. `built`, `building`, `awaiting_approval` and `live` cannot, and an illegal move throws `SATELLITE_ILLEGAL_SITE_TRANSITION` (agent, `satellite-network/lib/site-state.ts:17-37`, `satellite-ledger.ts:362-375`). The shape writes the ledger last, so a site in such a state is bought first and then the write fails. Check the transition is legal before the status read and the POST, as a per-site halt.

- D3 (C3 against Q4 and C4). "No workflow -> marked `failed`" is safe at the start of a run. It is not proof inside the run that sent the POST: a no-workflow read seconds after a network-error POST may only mean the workflow is not visible yet. State it: within the run that sent a POST, no-workflow keeps waiting and ends `CF_REGISTRATION_PENDING` with the log still `registering`. Only a later run marks it `failed`. Evidence: tier 1, Cloudflare OpenAPI create-registration text (do not re-submit, poll `links.self`), read 2026-11-12. No recorded reply shows how soon the workflow becomes readable.

- D4 (Q4 against C3). "A rerun whose log already records that same failed workflow takes the normal path" covers a failed workflow only. A log marked `failed` from no-workflow has no workflow to match. Add the second case in words: log `failed` and live no-workflow -> normal path. Otherwise C3 and Q4 can be read as a permanent halt.

- D5 (C4, missing case). `succeeded` at the status read with no local log, or with a log that has no cost. This is real: logs written by hand before this leaf, and adoption logs, which carry no `approval` (agent, `domain-purchase-core.ts:802-817`). The status reply carries no price (tier 1, OpenAPI status examples, read 2026-11-12). Say what the sum does: a log without `approval.registration_cost` counts as 0 and the run output names it.

- D6 (C1 against C4, unit). C1 computes in integer cents. The schema field `approval.registration_cost` is a number in currency units, and existing consumer logs hold `11.17` (tier 2, cosmediclasermd `site-2/08-domain/purchase_log.json`, read 2026-11-12). State that the file keeps currency units and cents exist only in memory. Writing cents into the same field would make old and new logs differ by 100 in the cap sum.

- D7 (C5, no way forward). `PURCHASE_LOG_OCCUPIED` names no next step, which signpost 7a requires for a halt on the billable path. If the operator moves the old log aside to proceed, its spend leaves the C4 sum. Name the step and say whether the old purchase still counts.

- D8 (C5 and C6, incomplete removal lists). Rename-on-halt is renderer step 8 in `per-network.md`, and the per-account lock sentence is in `per-network.md` as well as `preflight.md` (agent, `per-network.md:37`, `:50-51`). `PURCHASE_LOG_OCCUPIED` and `CF_REPLY_UNREADABLE` also have to join `HALT_CODES` with the two codes already named.

- D9 (C8 against schema). The index schema allows site status `pending`, `domain_ready` or `failed` only (agent, `S/data/purchase-index.schema.json`). The rebuild needs a stated mapping: `registering` and `registered` -> `pending`.

- D10 (C4, reading old logs). The purchase-log schema forbids extra keys (agent, `purchase-log.schema.json:5`), and existing consumer logs were written by hand with varying shapes (tier 2, cosmediclasermd site-1 and site-2 `propagation_check` differ, read 2026-11-12). If the spend sum validates every log against the schema, one old log can halt a whole run. Say that the sum reads `status` and `approval.registration_cost` only, and that an unreadable file halts naming it.

No defect found in C2, C6 (mechanism) or C7.
