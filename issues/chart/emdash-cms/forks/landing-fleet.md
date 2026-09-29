# Landing fleet

## Question
Q1. A client runs several landing pages at once for different offers, and every one must be editable in EmDash. Today each landing project is its own repo, Worker and domain. Does each offer get its own EmDash site (own admin, login, Access gate, OAuth app, D1, R2, cron), or does one EmDash site per client host all its offers?
Q2. What account plan and per-offer setup cost follows, and what does the client see when an offer ends?

### Carries
- Locks: runtime-shape Taken, deploy-runtime Taken (one Worker, D1 and R2 per site, site URL switched at go-live), editor-access Taken (per-site OAuth app at an operator checkpoint, Access gate, email invites), scope 3a (variants from one entry).
- Operator 2026-09-29, verbatim: "3a - but remember that we can be running multiple landing pages at the same time for different offers. They all need to be editable by EmDash"

## Findings
- Each landing project has its own `[project]` deliverables and its own deploy (advertising-landing-page.md:149-175).
- Free accounts fit five EmDash sites (5 cron triggers). Workers Paid is $5 per account.
- Round 2026-09-29: `slots/landing-fleet-merged.md` (A,B,C with rebuttals). Split: B per offer, C per client.
- EmDash has one site URL per install and no multi-site mode. `allowedOrigins` covers subdomains of the site URL (reference/configuration.mdx:473-503).
- Each landing project has its own design system and components (advertising-landing-page.md:491-492,620-621), so a shared site needs namespacing.
- Workers Paid: $5 per account, 250 crons, 50,000 D1. Access free to 50 users, 500 apps.
- A custom domain's redirect or 410 needs its Worker. Deleting a Worker leaves D1 and R2 billing.
- Q3 added: offer end.

## Taken
Operator 2026-09-29, verbatim: "1b | 2a | 3a"
- 1b: one EmDash site per client holds all of that client's EmDash landing offers, on one landing domain, each offer at `/{offer-slug}`. The client has one login. Accepted costs: one client repo instead of one per offer, namespaced offer design tokens and components, and an add-offer path that adds an offer to a live site without touching running offers. Details go to fork `landing-hub`. Foreclosed: 1a site per offer, 1c subdomain per offer.
- 2a: Workers Paid on every account that hosts EmDash sites, next to Images Paid. A human-only operator prerequisite per account, checked at the bringup preflight. Foreclosed: 2b free accounts.
- 3a: an ended offer is unpublished, its path redirects through the chosen redirect paths (EmDash for on-site, the Worker table for off-site) or returns 410, legal pages stay reachable, data stays. Deletion is a separate agency retention decision. Foreclosed: 3b teardown, 3c live "offer ended" page.
