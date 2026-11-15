# Final-shape check: build-routes (slot D)

Q2 [C] and Q3 [C]: no objection. Both say what the rebuttals agreed.

Q1 [C]: one objection, to one sentence. The rest matches.

- Sentence: "Duplicate routes, including a member route equal to a static page route, are caught by the existing `family-membership.ts` `DUPLICATE_ROUTE` before the build, no new check."
- It overclaims in two ways:
  - Scope. `resolveFamilies` builds `byRoute` only from writer-manifest units (`loadWriterManifest`, `units[].route`). A static page that is not a writer unit is not in that set. Landing-page offers live at root `/<slug>` and write no member list (build-routes-merged, Q1 other pitfalls, slot C), and `reserve-offer.ts` `routeInBuiltSite` sees static page files only, so it will not see a family member emitted by a rest route.
  - Spelling. The compare is on the raw string with no normalization (`byRoute.set(u.route, ...)`), so `/about` and `/about/` are different routes to it (A's own check in the merged notes).
- Why it matters: the measured Astro behaviour is a warning and exit 0, with one page silently winning. A leaf criterion written from this sentence would promise a guarantee the code does not give.
- Fix that adds no check: narrow the sentence to what is true, "two writer-manifest units with the same route string are refused by the existing `DUPLICATE_ROUTE`". Leave slash-variant duplicates and offer-versus-member collisions as named open items for fork blocks, where any new refusal is the operator's (signpost 4a).

Minor, not an objection: the `<param>` rule (non-alphanumerics removed) can map two family names to one param. One sentence saying family names must stay distinct after that mapping closes it. A clash fails loudly anyway, as two files with one name.
