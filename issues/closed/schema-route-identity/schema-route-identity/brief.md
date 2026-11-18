# Brief: schema-route-identity

## What

`verify-schema-conformance.js` keys built pages to plan routes through `readUrlPolicy` and `fileUrl` from `dist/.build-origin.json`, and resolves tokens in the injector's order with build defaults for `site-url` and `home-url` only. An id or relationship endpoint that still holds a token after that merge is a recorded unproven skip, not a failure. Literal ids compare as URLs when both sides parse as absolute URLs.

## Why

Seeds #655 and #660. On a `format: 'file'` build every planned route is reported missing, and a plan that relies on the global `site-url` fails every `[site-url]` id on a correct build.

## Done-criteria

1. On a fixture built with `format: 'file'` and `trailingSlash: 'never'` whose plan keys use the `/x/` form, a correct build passes and each route's planned content is checked (#655).
2. With no URL token bound in the plan, `[site-url]#organization` resolves to `new URL('/', record.site).href`, and both a `https://host#organization` and a `https://host/#organization` emit pass (#660).
3. An explicit route `site-url` on a different origin from the record `site` overrides the default, and its ids pass while ids built from the record origin fail (B).
4. An id or a `required_relationships` endpoint holding a token that is bound nowhere in the plan (such as a route-fact-only `[current-url]`) prints one skip line per token name with its route count, counted in the summary, and the run exits 0.
5. A wrong resolved id still fails `SCHEMA_MISSING_ID`, a broken relationship whose endpoints resolve still fails `SCHEMA_PLANNED_CONTENT_MISSING`, and wildcard id patterns match as today.
6. A `[site-url]locations/...` id emitted against a record `site` with no trailing slash is reported.
7. Every fixture under `.claude/skills/dev-build-astro/scripts/fixtures/schema-conformance/` has a dist whose file shape and `site` match its `.build-origin.json` (C), and each keeps its intended verdict: the pass fixtures pass, and `planned-route-missing`, `planned-content-missing`, `missing-entity` and `noindex-planned` still report the finding they exist for (B).
