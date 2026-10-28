# Brief: client-link-save-rule

## What

The client-link payload rule exists once, as a pure function over the link plan, sitemap and route HTML. network-build's audit calls it on dist, and `check-site-design` calls it on the pages it has just rendered, so a package that cannot render its planned client link fails at design save. The site-design unit tells the designer where the link plan places the client link.

## Why

A footer-placement site's package omitted `{{{client_link}}}`, passed `check-site-design`, and network-build then halted `CLIENT_LINK_PAYLOAD_MISSING` on all 50 routes (#436). The binding is only allowed, never required, and the designer is never told the placement.

## Done-criteria

1. `check-site-design` exits non-zero naming the client-link rule for a footer-placement site whose package chrome omits the client link, and exits 0 once the chrome carries it.
2. Home-placement and rank-placement sites pass `check-site-design` without a chrome client link, as today.
3. network-build's per-site audit reports the same pass or failure for the same built pages as before the change, for footer, home and rank placements.
4. The site-design unit's spec or instructions given to the designer state the site's link-plan placement.
