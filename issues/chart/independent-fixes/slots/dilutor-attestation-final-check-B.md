# Final check B: dilutor-attestation (#706)

Checked 2026-11-19 at HEAD 682e96b9e.

- X1 (item 4, wrong as written). "The render pre-pass halt classification is unchanged" does not hold once rows keep the observed outcome. `render-sites.ts:807-813` picks `DILUTOR_LIVENESS_UNVERIFIED` when any failing site has any row with outcome `challenge` or `unverified`. A site with one attested challenge row and one dead row fails the check, and the pre-pass then reports `UNVERIFIED`, which item 6 routes to attestation. The right remedy is the swap. The pre-pass must ignore attested rows when it picks the code.
- X2 (item 4, same cause). `render-sites.ts:818` lists every row whose outcome is not `live` in the halt message. An attested row would be printed as a failing URL beside the dead one. The filter must skip attested rows.
- X3 (item 4, trap). `audit-core.ts:1236` runs the `UNVERIFIED` test before the `dead` test, on raw outcomes. Both tests must read "not covered", or an attested row plus a dead row halts `UNVERIFIED` in the audit too.
- X4 (item 1, missing part). The ledger schema is closed at the root (`.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json:6`, `"additionalProperties": false`). The new list must be added there, or the first ledger write with an attestation fails validation.
- X5 (item 9, missing case). Add the mixed case to the proof: one attested challenge row plus one 404 row halts `DILUTOR_LIVENESS_FAILED` in both the audit and the pre-pass, and the message names only the 404 URL.

No defect in items 2, 3, 5, 6, 7, 8.
