# Brief: contact-form-fact

## What

The satellite contact page brief carries one fact: the page renders a contact form whose messages are not delivered. The contact page-kind instruction tells the writer not to claim the page has no form, nor that a message is sent, stored, received or answered.

## Why

The site-design contract requires a non-sending form on every contact template, but the content writer was never told, so contact pages said "there is no form" directly above the form (#440).

## Done-criteria

1. The contact page brief that `prepare-briefs.ts` writes for a satellite site states that the page renders a contact form whose messages are not delivered, and no other page kind's brief carries it.
2. The contact page-kind instruction states the rule against claiming no form, sending, storing, receipt or reply.
3. The form requirement (`SITE_PACKAGE_CONTACT_FORM`) is unchanged.
