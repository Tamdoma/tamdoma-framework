# Brief: site-client-target

## What

A satellite network config can give any site an optional `client_target_url` on the same origin as `client.primary_site`. Each site's planned and rendered client links go to its own target, or to `client.primary_site` when it has none. Client identity (JSON-LD client and author, provider discovery and dossier) stays on `client.primary_site`. The audit fails a rendered client link whose full URL differs from the site's planned target.

## Why

Tamdoma/tamdoma-framework#304: a network has one client link target, so a 10-site network cannot send 2 sites to each of 5 client location pages, and `package.size` (5, 10 or 15) rules out splitting it. Multi-location clients are blocked or pay 2.5x for separate networks.

## Done-criteria

1. A 10-site config whose sites carry `client_target_url` values for the five #304 location pages (`https://www.cvva.care/locations/des-plaines-il/`, `.../milford-oh/`, `.../new-baltimore-mi/`, `.../oak-lawn-il/`, `.../columbus-westerville-oh/`), two sites each, passes the shared config readers, and the network plan writes each site's link plan with `client_url` and every client link URL equal to that site's own target; on the base commit the schema rejects the field.
2. In a second planned network where some sites carry `client_target_url` and others omit it, each omitting site's link plan uses `client.primary_site`; in both networks the JSON-LD client and author tokens, the provider discovery client website and the dossier client website equal `client.primary_site` for every site. (A,B)
3. A `client_target_url` on another scheme, host or port than `client.primary_site`, or an empty or non-absolute value, refuses at the shared config readers, naming the site, before the plan writes anything.
4. Through the existing deterministic stage fixtures from plan to the audit's rendered link check, a site whose rendered client link points at its planned location passes, and the same site rendered with another location URL on the same host fails the link check naming the planned and rendered URLs.
5. Configs without any `client_target_url` produce the same link plans and hash as on the base commit.
6. Adding or changing a `client_target_url` in a copy of a config whose network is already bound makes the network plan refuse the ledger's bound config hash. (A,B)
