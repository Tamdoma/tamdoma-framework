# Brief: contact-route

## What

New network plans give every site's contact page the route `/contact/` and an honest title. The contact slug pool, its discovery search, its provisioning count and its network-wide exclusivity are removed for new plans. Sites already built keep their contact routes.

## Why

Contact slugs are drawn from a pool built from the client's contact-area URLs, so sites get pages like `/parking/` or `/billing-finance/` that then say the site offers no such service (#412).

## Done-criteria

1. Planning a fresh hand-written network that has no contact slug pool succeeds and gives every site's contact page the route `/contact/` and the title "Contact".
2. The pools session instructions no longer ask for contact-area pages, and `build-pools.ts` provisions no contact slugs.
3. The site-draws preview shows `/contact/` for each new site's contact page.
4. An update cycle over a fixture site whose sitemap already holds a pooled contact slug keeps that route and title.
