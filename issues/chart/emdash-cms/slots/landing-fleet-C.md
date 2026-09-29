Slot C. Paths under the EmDash clone, `.claude/` or `forks/`.

### 1 · One EmDash site per offer, or one per client?

EmDash has one `siteUrl` per deployment and no multi-site mode. Passkeys reject other origins, and `allowedOrigins` only adds its subdomains (reference/configuration.mdx:475-503). A seed applies once (deployment/cloudflare.mdx:107). Today each landing project is its own repo, Worker and domain (advertising-landing-page.md:811-818, 839-844). Per site, the Taken forks add an OAuth app checkpoint, an Access gate, a setup claim, a client invite with passkeys, and one D1, R2 and cron trigger.

- **1a (recommended)** One EmDash site per client for all its offers, on one landing domain. Each offer is one `pages` entry at `/{offer-slug}` with the scope 3a blocks. Variants stay code routes under the offer path and read the entry. Legal pages are one shared set per client. Forms keep provider wiring in code, one `forms.yaml` per client repo. One GTM container per client, and each new offer adds its routes at the next `analytics-apply-execute`. A new offer runs the blueprint up to client review in the client's repo, then the conversion script creates the entry through `POST /_emdash/api/content/pages` and proves the served page. Content-authority 1a uses `PUT` for fixes, so create is one added verb and a probe.
- **1b** One site per offer. Per offer: repo push, OAuth app, Access gate, setup claim, domain cutover, invite and passkeys. Six offers means six admins and six logins.
- **1c** One site per client with one subdomain per offer. Passkeys only work on `siteUrl` plus listed subdomains (configuration.mdx:503), and host routing is new code.

Pitfalls: 1a moves the blueprint from one repo per project to one per client. `[project]` deliverables stay per offer, deploy config becomes per client (advertising-landing-page.md:149-175). The first offer pays the full setup, later offers skip it. Ad URLs must use the offer path from day one, because the slug is the URL.

### 2 · Plan, cost and offer end

Free allows 5 cron triggers, 10 D1 and 100 Workers per account. Paid is $5 per account with 250 cron, 50,000 D1 and 10 million requests (developers.cloudflare.com/workers/platform/limits, /d1/platform/limits, /workers/platform/pricing). R2 free is 10 GB (developers.cloudflare.com/r2/pricing). Images Paid is locked per account (media Q1).

- **2a (recommended)** One Workers Paid account for the fleet. Under 1a cost follows clients: 3, 10 or 30 offers across 2, 5 or 10 clients is 2, 5 or 10 sites, inside the $5 plus Images. Under 1b it is 3, 10 or 30 sites, still inside $5, but 30 setups.
- **2b** Free accounts, five sites each. Every sixth site is a new account, registry entry and token set.

Offer end: unpublish the entry, which keeps an editable draft (guides/working-with-content.mdx:129-130), redirect it to the current offer or mark it 410 on the Redirects page (guides/seo.mdx:179), and drop its routes at the next analytics apply. Trash after the campaign report closes. Under 1b an ended offer holds a cron slot until its Worker is removed.
