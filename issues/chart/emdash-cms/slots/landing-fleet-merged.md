This round settles how many EmDash sites a client's running landing offers use, which account plan that needs, and what happens when an offer ends. It follows the operator's scope note that several offers run at once and all must be editable. Paths under the EmDash clone, `.claude/` or `forks/`, read 2026-09-29.

### 1 · Does each offer get its own EmDash site, or does one site hold all of a client's offers?

Today each landing project has its own copy, design system, components, repo, Worker and domain (advertising-landing-page.md:454-458,491-492,620-621,149-175). EmDash has one site URL per install and no multi-site mode. Passkeys only work on that URL and listed subdomains (reference/configuration.mdx:475-503, B,C). Per site, the Taken forks add an OAuth app, an Access gate, an admin claim, agency acceptance, a domain cutover and client invites (B,C).

Research: better-than-training · sources above, api/content/[collection]/index.ts:41-49 (create entry, B), deployment/cloudflare.mdx:107 (a seed applies once, C) · B picked one site per offer, C one site per client.

- **1a (recommended, A,B)** One EmDash site per offer. Every offer runs the same extension as a website, so nothing new is built. Each offer keeps its own design, forms, legal pages, analytics and variants. Cost: about five human steps per offer (OAuth app, admin claim, acceptance, domain cutover, client onboarding) (B). The client has one login per offer and registers two passkeys on each offer's domain, so four offers mean four logins and eight passkeys (editor-access Taken, guides/authentication.mdx:23, C).
- **1b (C)** One EmDash site per client, one landing domain, each offer at `/{offer-slug}`. The client has one login, and later offers skip setup. It needs new work:
  - The blueprint moves from one repo per offer to one per client.
  - Each offer's design tokens and components must be namespaced so offers don't clash in one Astro codebase (A).
  - An add-offer path creates entries in a live site with `POST` and deploys templates without touching running offers (B,C).
  - Legal pages and the analytics container are shared per client.
- **1c** One site per client with a subdomain per offer. `allowedOrigins` already lets passkeys work on subdomains of the site URL (B), but routing each host to its offer and its canonical URL is new code (B,C).

Pitfalls: under 1b, ad URLs carry the offer path from day one, and any client Editor can edit every offer (auth/src/rbac.ts:21, B). Under 1a, the per-offer human steps grow with every campaign.

### 2 · Which Cloudflare plan does a fleet of offers need?

Free allows 5 cron triggers and 10 D1 databases per account. Workers Paid is $5 per account per month with 250 crons and 50,000 D1 (developers.cloudflare.com/workers/platform/limits, /d1/platform/limits, /workers/platform/pricing, B,C). Access is free up to 50 users and 500 apps (B).

Research: better-than-training · sources above · both peers chose Workers Paid.

- **2a (recommended, A,B,C)** Workers Paid on every account that hosts EmDash sites, next to the Images Paid already chosen. 3, 10 or 30 offers fit inside the $5 base. Usage for D1, R2, Images, domains, email and form providers is extra and measured (B).
- **2b** Free accounts, five sites each. Every sixth site needs a new account, registry entry and token set (C).

Pitfall: fitting the limits doesn't prove Free CPU time is enough (B). Workers Paid becomes a human-only prerequisite per account, like Images Paid.

### 3 · What happens when an offer ends?

Unpublishing keeps an editable draft (guides/working-with-content.mdx:129-130, C). A redirect or 410 needs a running Worker to answer it, because a custom domain invokes its attached Worker (developers.cloudflare.com/workers/configuration/routing/custom-domains, B). Deleting a Worker doesn't delete its D1 or R2, which bill separately (B). An ended offer's Worker keeps its cron slot, which matters on Free and not on Paid (Workers limits, C).

- **3a (recommended, A,B)** Stop the ads, then unpublish the offer page and keep the site and its data. The offer's URL redirects to a chosen page through the redirect paths already chosen (EmDash redirects for on-site targets, the Worker table for off-site ones), or returns 410 when nothing fits. Legal pages stay reachable. A seasonal return is a republish. Deleting the site is a separate agency retention decision, not part of ending the offer (B). Under 1b, the same happens per offer path inside the client's site (C).
- **3b** Full teardown: export as the record, move the redirect to a Cloudflare zone redirect rule so no Worker is needed, then delete the Worker, D1 and R2 as three separate steps. It frees resources but loses legal pages unless they're hosted elsewhere (B).
- **3c** Keep the ended offer live with an "offer ended" message the client edits. A page nobody visits keeps getting upkeep.

Reply `1a 2a 3a`, or a numbered free-text answer.

Challenge check
- 1a vs 1b is the open split. A,B: per offer, no new mechanism, more logins, passkeys and setup steps. C: per client, one login and cheap later offers, but it changes the landing blueprint's repo model and adds an add-offer path. C accepts the namespacing cost.
- Rebuttals (`landing-fleet-rebuttal-{B,C}.md`) corrected: a redirect needs a live Worker, D1 and R2 outlive the Worker, and retained data as the default end (B), subdomain passkeys already supported (B), passkey repeat per offer (C), cron citation (C).
