# EmDash Add Offer

Operator-selectable extension for a later landing offer on an EmDash hub that already launched: it checks the hub, writes the offer's schema and draft entry, commits the offer routes, joins the deploy through the existing prep and bring-up actions, compares the preview with the approved static build, and publishes with served proofs.

It attaches after `deployment-bringup` in `advertising-landing-page` only when the walk's hub is a launched EmDash site, and is skipped otherwise. The sequence is unchanged when it is not selected. The on-demand `end-offer` route runs when the operator asks to end one EmDash offer.

## Phase Contracts

### Coverage

| produced_by | consumed_by |
|---|---|
| emdash-add-offer-check | emdash-add-offer-schema |
| emdash-add-offer-schema | emdash-add-offer-routes |
| emdash-add-offer-routes | emdash-add-offer-prep |
| emdash-add-offer-prep | emdash-add-offer-bringup |
| emdash-add-offer-bringup | emdash-add-offer-publish |

The check phase refuses unless the hub check passed, the runtime is EmDash, and setup is complete. The schema phase creates the offer's block types, collection, fields, media, and draft entry. The routes phase writes the entry ID and commits the offer routes. The prep phase is the join prep of `dev-cf-workers-deploy` and holds the operator push checkpoint. The bring-up phase is the join bring-up of the same skill, bound with `join_stage: draft` so the joining offer's routes must answer 404 while every other join-set route keeps its rule, and confirms the pushed build. The publish phase compares the preview with the approved static build, publishes, and proves the served routes of this offer and every running offer.
