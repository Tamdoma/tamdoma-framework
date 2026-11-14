# EmDash Add Offer

Operator-selectable extension for a later landing offer on an EmDash hub that already launched: it checks the hub, writes the offer's schema and draft entry, commits the offer routes, joins the deploy through the existing prep and bring-up actions, compares the preview with the approved static build, and publishes with served proofs.

It attaches after `deployment-bringup` in `advertising-landing-page` only when the walk's hub is a launched EmDash site, and is skipped otherwise. The sequence is unchanged when it is not selected. The on-demand `end-offer` route runs when the operator asks to end one EmDash offer.
