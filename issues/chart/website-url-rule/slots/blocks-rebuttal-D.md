# Rebuttal: blocks (slot D)

Disagreement only. Paths under `.claude/skills/`. I withdraw my own position on points 2 and 4.

## Point 1, Q1 scope: "The whole URL Rule including required shapes such as no `/services/` prefix (B)"

I keep depth only. The pack has one URL check today, depth. A prefix or shape check at High is a new condition that returns needs-revision, so it is a new block, not a reworded one (signpost 4a). It also needs the kept mark for every `/services/<x>` row, and Buffalo alone has 52 kept 3-segment routes (merged Q2, C). If the operator wants it, it is its own N4 sentence, as C says.

## Point 2, Q3 normalizer: "strip one trailing slash (A,D)"

I withdraw mine and take C's. `_shared/libraries/page-map/index.ts` `normalizeRoute` already exists and is the page map's own key rule (trim, lowercase, leading slash, `.html`, `/index`, trailing slash). A second, narrower rule in `resolveFamilies` would make the two records disagree on what one route is.

Against B's "no case folding": the page map already folds case, so two routes that differ only by case are one key there today. Keeping them apart in `DUPLICATE_ROUTE` lets through a pair the page map then collapses.

## Point 4, Q3 finalize routes: "leave (A,D)"

I withdraw mine and take C's page-map writer throw. It answers the question I left open: `kit/pattern-page-map-writer.cjs` `writePageMap` is the one place every route passes (members, status pages, static pages), so one compare on the normalized route removes the whole silent-drop class measured in build-routes (warn, exit 0, one page wins). It already throws `PAGE_MAP_BINDINGS_INVALID` for bad bindings, so it adds a condition, not a new code.

Two conditions on that:

- It is a new block and goes to the operator as its own N4 item.
- It does not replace the offer change. An offer is reserved on an already built site, after the writer ran, so `routeInBuiltSite` reading the page map is still needed.

I reject B's joined collision check and separate collision leaf. It builds a new check with its own owner model where an existing writer and an existing refusal cover the same cases.

## Point 5, Q4 sequencing: "EmDash compatibility lands before the static producer (B)"

I keep build first.

- The EmDash leaf's proof is a local server run over a rule-built site's seeded routes (emdash-routes Taken, leaf proofs). That input is the static producer's output. Landing EmDash first means proving it on a hand-made stand-in.
- The gap harms no site. Conversion is an extension the operator starts, it refuses before any write (`dev-build-emdash/subroutines/convert.md`: `CONVERT_UNFIT` "exits 1 before any write"), and legacy sites keep today's path.
- B's concern is met by order of use, not order of merge: the chart states that no rule-built site is converted until the EmDash leaf lands. That is a sentence, not a dependency reversal.
