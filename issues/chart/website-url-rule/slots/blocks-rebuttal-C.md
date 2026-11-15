# Rebuttal: blocks (slot C)

Disagreements only. Lines not named here are accepted.

## R1: Q1 stays depth only; B's whole-rule audit is a second, unnamed block change

Merged differ point 1. The rule being edited is the pack's `### URL Depth` (`test-audit-deliverable/libraries/rules/architecture.md`): one depth rule, one count, High. Option (a) as written in the fork cites the contracts URL Rule for the segment count. Extending the audit to required shapes makes a route with compliant depth (`/services/botox`, 2 segments) a new High finding, which changes what blocks beyond anything Q1 names and duplicates the producer rule into a second reader before the producer fix has run once (signpost 4a). If the operator wants the prefix audited, it should arrive as its own N4 sentence naming the prefix, so a no can cut it without cutting the depth fix.

## R2: I withdraw the full `normalizeRoute` for the Q3 compare; slash spelling only

Merged differ point 2 attributes the existing `_shared/libraries/page-map` `normalizeRoute` to me. Q3 asks about slash variants, and only the slash pair is measured to collide at build (build-routes Findings: warn, one page dropped, exit 0). The shared normalizer also folds case and strips `.html` and `/index`; whether Astro drops `/About` against `/about`, or `/about.html` against `/about`, under the kit config (`trailingSlash: 'never'`, file format) is unmeasured, so reusing it would smuggle three unproven equivalences into an operator item priced as a spelling fix. Agree with A, D and B's no-case-folding line: the compare strips trailing slashes (and keeps a bare `/` as root), nothing more. The one-record argument does not override measuring what actually collides.

## R3: Leaving finalize routes (A, D) keeps a silent page loss; my writer throw needs B's one-owner qualifier

Merged differ point 4. Against leave: the collision is measured behavior, not a hypothetical (Astro drops one page, exit 0), and D's reserved-names-in-the-rule answer covers only the default `/thank-you` style names in producer prose. A per-form `thank_you_path` from the build handoff can name any route, including a family member's, and no reserved list sees it. The page-map writer is the one existing code point that reads every binding — batch and `unit_id: null` generated — before the site ships (`kit/pattern-page-map-writer.cjs` `writePageMap`; finalize Step 11, Collect Page Bindings).

Against my own line as merged, B's qualifier is required: Step 11 appends a finalize-owned binding "including project-authored overrides at those targets", so the same physical status page can carry a batch binding and a finalize binding for one route. Throwing on any two bindings sharing a normalized route would fail that legitimate build. The throw must fire only when the duplicate bindings resolve to different `src/pages` sources (the resolver already keys entries to their single page source, `composition-page-map-resolver.js` `routeFileFor`); duplicates naming the same source are one owner and pass. With that qualifier the writer throw and B's joined check are the same mechanism at the same point.

## R4: Build leaf first (A, C, D); B's EmDash-first sequencing holds the main outcome for its extension

Merged differ point 5. A rule-built site is complete and shippable without conversion; conversion is a later, separately invoked extension, and in the interim it refuses at fit time with `TEMPLATE_NO_ROUTE`, before writes. Nothing is silently lost by landing the producer first, while holding it would keep every new site on the old `[collection]` shape solely so a converter that may never run on it stays compatible. The EmDash leaf also gets a truer proof input after the build leaf: a real rule-built site with root rest files and a current `.page-map.json`, not only a hand-made fixture. The interim non-convertibility stays a named limit, as A, C and D state.

## R5: The Q4 item as merged names only `TEMPLATE_NO_ROUTE`; its two sibling findings key on the same folder test

Merged Q4 first line and D's unasked point, verified 2026-11-14 in `dev-build-emdash/scripts/lib/route-families.ts`: `SSR_FAMILY_TEMPLATED` (`ssrFamilyTemplatedFinding`, fired in `classifyFamilies` for a server-rendered dir family with a template) and `STATIC_FAMILY_NO_TEMPLATE` (`staticFamilyNoTemplateFinding`, "a static [slug] family with no template composition") are both produced inside the same `familyDirs` loop the new classification replaces. If the operator item reconditions only `TEMPLATE_NO_ROUTE`, a root-rest family that is SSR-templated or template-less silently stops producing its current finding — a refusal deleted by omission, which is also the operator's under signpost 4a. The one N4 item should name all three codes and state each one's page-map condition, or state that the root-rest branch produces the same two findings from membership and prerender evidence.
