# Final-shape check: emdash-routes (slot D)

No objection to either [C] line.

Serving [C]: I withdraw my rebuttal point 2. I re-read `dev-build-astro/scripts/verify-href-gate.js` `routePattern`: every segment starting with `[` becomes `.+`, and `.+` matches slashes, so today's root `[slug].astro` already yields `^/.+$`. A root `[...route].astro` reports the same as today. The gate loses nothing.

Q2 [C]: matches the condition in my rebuttal point 3. The record is the one source for the seeded pattern, the handler and the sitemap.

Minor, not an objection: an editor who changes a collection's pattern in the admin changes EmDash's own redirect and preview URLs, while the handler and sitemap keep the record's path. One sentence in the leaf's limits naming that closes it.
