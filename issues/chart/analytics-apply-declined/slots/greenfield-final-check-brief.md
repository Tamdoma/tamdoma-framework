# Focused final-shape check: greenfield IDs, publish step removed

Chart: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined
Fork: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/forks/greenfield-ids.md (read its Taken 1 and the last Findings bullet, the 2026-10-17 proof)

## Correction

Operator, 2026-10-17, choosing "1a" on: "Should we drop the 'publish the empty container' step at intake? 1a Drop it. At intake you only create the container and paste its ID. Publishing happens later anyway: the apply run publishes it, or the client publishes after importing the decline file."

Reason: the proof in the fork's last Findings bullet. The build gate `dev-build-astro/scripts/verify-script-execution.js` passed with exit 0 on the unpublished container `GTM-WM22RG2N`, and also on a made-up ID `GTM-ZZZZZZZZ9`. Google serves `gtm.js` with status 200 for any well-formed ID.

## Proposed final shape of Taken 1 (only the changed parts)

- "a web GTM container, published even while empty" becomes "a web GTM container, left unpublished".
- "The empty published container passing the build gate ... is owed as a live proof" becomes "The unpublished container passing the build gate is proven (Findings, 2026-10-17 proof)".
- New accepted cost: the build gate passes any well-formed GTM ID, so a mistyped ID passes the build. Apply catches it with `TARGET_NOT_FOUND` (`arch-create-analytics-config/subroutines/api/resolve-target.md:121`). Decline does not, since it makes no Google call.

Everything else in Taken 1 and Taken 2 is unchanged.

## Task

Check only this change. Does anything in the repo rely on the container being published before the apply run or before the client imports the decline file? Look at apply (`subroutines/api/`, `subroutines/apply/`), the decline import and its instructions to the client, the build and its gates, and go-live or deploy checks. Is the accepted cost stated correctly?

Do not grep, list or open `.env` or `.env.*` files. Pass `--exclude='.env*'` to every grep. Do not read `.spec/orchestrator`.

## Return

Write to exactly this path, and do not overwrite any other file:
- Slot B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/slots/greenfield-final-check-B.md
- Slot C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/analytics-apply-declined/slots/greenfield-final-check-C.md

List disagreements only, each with the file:line evidence and the change you would make. If there are none, write "No disagreement" with the files you checked.
