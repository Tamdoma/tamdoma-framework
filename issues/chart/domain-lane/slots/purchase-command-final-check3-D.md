# Focused check 3, purchase-command, round 1, slot D

Defects only. Read 2026-11-12, code at HEAD 1ade05db39 read by me unless marked.

- D1 (T10, wrong name). `LEDGER_ILLEGAL_TRANSITION` does not exist, so it cannot be "reused". The ledger throws `HALT: SATELLITE_ILLEGAL_SITE_TRANSITION` as a plain `Error` (`.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:368`), and that code is not in the purchase `HALT_CODES`. Either use that name, or call the code new. The check itself should use `canTransitionSiteState` (reader agent quote, `lib/site-state.ts:34-37`), not catch the throw.

- D2 (T6 against T7, three site sets). T6 defines pending over all network sites by state. `checkPurchaseApproval` (kept by T7) iterates `sitesNeedingPurchase`, which is the sites of the open update cycle with a `new` or `existing` domain, ready ones included (`purchase-approval.ts:80-85`, `:141-146`, `update-cycle.ts:135-140`). The gate builds the approval from that same set. So the three sets differ:
  - A site outside the open cycle that is not in a ready state (for example `halted`) is pending under T6. If the gate wrote no approval because every cycle site was ready, the command halts `PURCHASE_APPROVAL_MISSING` on a network that needs no purchase. T6's "no pending site -> success, matching the gate" then fails.
  - T7 says "any pending site whose name, mode or account differs". The kept function checks every planned site, ready or not. One of the two sentences is wrong about the code.
  Fix: pending = the carried planned-sites function (the status-facts carry) filtered by `DOMAIN_READY_STATES`. Then the gate, the staleness check and the command share one set.

- D3 (T2, sending run). "Not found plus no workflow ... in the sending run or any later one: halt" removes the wait that shape 2 had. Right after a POST that timed out on the network, both reads can be empty only because the workflow is not visible yet. An immediate halt then sends the operator to the dashboard for a purchase that is in progress. In the run that sent the POST, read within the Q1 bound first, then halt `CF_REGISTRATION_PENDING`. Later runs may halt at once. Evidence: tier 1, Cloudflare OpenAPI create-registration text (bounded server wait, then poll `links.self`), read 2026-11-12. No recorded reply shows the delay, so this is a precaution, not an observed failure.

- D4 (T2, operator step has one branch). The step says "confirm in the dashboard that no registration exists, delete the log, rerun". It does not say what to do when the dashboard shows the registration. State it: leave the log and rerun, and the reconcile read finds it. Without that line an operator who deletes the log of a bought domain lands on "owned name without a log halts at domain-check", which has no step either.

- D5 (T1 against Q5, leftover). Q5 still says "`context.registration.status` is recorded". That field lives in the `succeeded` envelope that T1 stopped relying on. Record `status`, `expires_at` and `auto_renew` from the registration resource GET, the shape the N2 proof records.

No defect found in T3, T4, T5 (`CF_BILLING_CURRENCY_MISMATCH` exists, `domain-purchase-core.ts:179`), T8, T9, T11 or the withdrawal of S5. `site_id` is a declared input (`SKILL.md:29`).
