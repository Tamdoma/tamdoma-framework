# Rebuttal: emdash-routes (slot D)

Disagreement only. Framework paths under `.claude/skills/`.

## Point 1, Q1 (b) slash slug: "one record of the route at seed, request and sitemap" (A,C)

I keep (a). The reason given for (b) holds only for framework code.

- emdash keeps a second route record of its own, the collection pattern. Under (b) that record says `/{slug}` and is wrong for every nested entry: `interpolateUrlPattern` emits `/botox%2Fsummit-nj` (merged probes, C,D). So (b) has two records that disagree, and (a) has one.
- The merged notes list the result as "known limits": auto redirects, preview, hreflang and content-reference menus. Auto redirect on slug change is a function the converted site has today. The operator lock allows removing only what is redundant.
- (b) stores a value nothing validates. `validateSeed` checks an entry slug only for being a string (`node_modules/emdash/src/seed/validate.ts`, content block), and the admin's own slugify removes the slash (C). An emdash update that adds slug validation breaks every nested page. (a) uses literal-prefix patterns, which emdash's own WordPress import writes (`/blog/{slug}`).

The cost "no IA segment frozen into schema" is real for (a). It is a collection name and a pattern, both written by the conversion from the page-map route, so it is not a derivation from a type name.

## Point 2, serving files: one root handler (B), one root dispatch `[...route].astro` (C, A)

Both are one server-rendered root route that matches any path. My objection in the merged line applies to both, not only to the option I rejected myself.

- `dev-build-astro/scripts/verify-href-gate.js` `routePattern` turns a dynamic segment of a non-prerendered page into `.+`. A root rest route makes every internal href match, so a missing link reads `unproven` instead of broken. Today `[slug]` routes limit that to one segment under a known parent.
- That is a change to what a check reports. If either root form is taken, the href gate must learn the served routes from the generated record, and that change is the operator's (signpost 4a). Per-parent `[slug].astro` files need no change to the gate.

If B's handler is `src/pages/[slug].astro` plus per-parent files, we agree and this point closes.

## Point 3, Q2: "Leave the entry out, since ... a null one has no route file (A,D)"

I withdraw my reason. C's case breaks it: an editor clears the pattern on a collection the conversion gave a route file, the page is still served, and my option drops it with only a log line.

I accept C's record-first order with one condition: the record is the same generated list the entry routes are filled from (collection and parent path), not a second source written separately. Under (a) that list already exists as the conversion's group list. I still reject B's throw, for the reason in the merged notes.
