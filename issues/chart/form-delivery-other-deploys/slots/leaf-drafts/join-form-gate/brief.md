# Brief: join-form-gate

## What

Join prep (`runJoinPrep` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`) runs the shared form-delivery check over the candidate build it already makes. This covers a landing offer joining a static hub, before the operator's push that ships it. The check covers every form in the candidate build. A failure halts `FORM_DELIVERY_FAILED`, and each finding names the offer that owns the failing page (or `hub`). A passing check records its policy status and page count in the join prep evidence. Dry-run join prep and EmDash-runtime hubs are not checked. Join bring-up and go-live are unchanged.

## Why

Join bring-up runs after the operator's push, once Workers Builds has already deployed it. So the last point before a joining offer's form goes live is join prep. Join prep today proves only that the offer's Formspark receipt is ready, not that the shipped CSP lets each form submit. A shared `_headers` or layout change in the candidate can also break a running offer's form, so the check covers the whole build.

## Done-criteria

1. A non-dry-run join prep on a static-runtime hub whose candidate build has a form finding halts `FORM_DELIVERY_FAILED`. The unchanged-output gate result file is still written. The prep evidence file and done marker are not written. The halt detail carries the candidate sha, the policy status and every finding with its owning offer (A,C). The owner is the offer whose `routes` or `optional_routes` match the page exactly. Failing that, it is the offer with the longest route that is a path prefix of the page (A,C). Failing that, it is the offer whose `folders` hold the page as a URL prefix. Otherwise it is `hub`.
2. When the unchanged-output gate fails, or leaves running-offer routes uncompared, its own halt (`UNCHANGED_OUTPUT_FAILED`, `UNCHANGED_OUTPUT_NOT_COMPARED`) is raised and not the form halt, whatever the form check found.
3. The check receives the candidate commit's build directory while that directory still exists, and the directory is discarded afterwards on success and on failure.
4. A passing check writes prep evidence with `form_delivery` holding `policy_status` and the page count, and that evidence validates against `data/deploy-log.schema.json`. Prep evidence without `form_delivery` still validates and is still read by join bring-up and go-live.
5. Dry-run join prep and join prep on an EmDash-runtime hub never run the check. This leaf does not change the create-route form gate or the receipt halts (`FORM_RECEIPT_MISSING`, `FORM_RECEIPT_NOT_READY`). (A,D)
6. The landing blueprint's join-mode prep steps say that join prep checks every form of the candidate build and halts `FORM_DELIVERY_FAILED` naming the owning offer. (A,D)
