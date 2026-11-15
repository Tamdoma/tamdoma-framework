# Rebuttal: build-routes (slot C)

Disagreements only. Lines not named here are accepted.

## Q1: I withdraw (a) as my pick; (d) per-family root rest files beat one dispatcher

Merged line: "(a) one root `src/pages/[...route].astro` (A,B,C)" and differ point 1. My notes missed Check 16's multi-family degradation, which B measured and I verified 2026-11-14 in `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js`, `checkCompositionParity` and its header: a route file serving several families is "checked for presence only, with a [WARN]", and render order comes from `extractRenderOrder(pageContent)` on the route file itself. Under (a) every family's order check degrades on every site, permanently, unless the check is adapted. That is a change to what blocks arriving inside a build leaf (signpost 4a), and B's adaptation (regroup by `template`/`sources`, extract order from renderer files) rewrites a blocking check's internals to restore today's strictness.

Under (d) nothing about blocking changes: one family per route file, render code stays inline in that file as today, Check 16 and 18 untouched, family batches keep writing separate files, and rendering a member with another family's renderer is impossible instead of checked. The only step-2 change is file location (`[collection]/[...slug].astro` to root `[...<family>].astro`) plus step 8's route source, which all slots already agree on. Fewer changed parts than (a) plus check adaptation (signpost 3a).

Two conditions on (d), one measured by me 2026-11-14 in scratch on astro 7.3.3 (`/tmp/claude-1000/astro-perfamily-C`, kit `trailingSlash: 'never'`): three root rest files (`[...service]`, `[...product]`, `[...serviceLocation]`) built their disjoint IA routes with no warning, confirming D; but `[...service-location].astro` fails the build with "parameter name must match /^[a-zA-Z0-9_$]+$/", settling D's untested pitfall. Template types I found in fixtures are single words (`"templateType": "SERVICE"`, `"service"`, grep 2026-11-14), so the leaf still needs one param-naming rule: family name with non-alphanumerics removed, and a build proof with a hyphenated family name. Second, dev-server matching among sibling rest files is untested by any slot; static dist is the deliverable, but the leaf criteria should not claim dev behavior.

## Q2: I withdraw my seeded-pattern shape as settled; B and D are right that it needs its own measured question

Merged differ point 2: "whether its shape is settled now (C) or needs its own measured question (B,D)". My "seed the pattern from `.page-map.json` routes" does not survive the EmDash source, verified 2026-11-14 in the locally installed emdash 1.0.1: `node_modules/emdash/src/schema/url-pattern.ts` `compileUrlPattern` compiles each placeholder to `[^/]+` (one segment), and `node_modules/emdash/src/query.ts` `resolveEmDashPath` looks the entry up by `params.slug` only. One collection holds one pattern, so a SERVICE collection cannot cover both `/<service>` (`/{slug}`) and `/<service>/<town>`; `/{a}/{slug}` ignores the service segment in lookup, and the kit sitemap's `resolveEntryPath` replaces only `{slug}` and drops patterns with other tokens (`.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sitemap-route.ts`). Exact recorded routes therefore do not reduce to one pattern per collection. The EmDash leaf needs its own shape question (two collections, a per-entry route, or another mechanism) measured against a real conversion, per B and D.

On the sitemap fallback, narrow disagreement with B's rejection as merged: not a sitemap-only change, agreed, but the `/${collection}/{slug}` fallback should still die inside that same EmDash leaf. A guessed prefix is the derivation class every slot rejected in Q1, and the sitemap already drops patterns it cannot resolve.

## Q3: Breadcrumbs do not belong in this fork

Merged differ point 4. Taken 4a (rule-shape) already settles the source rule: breadcrumb and link parents come from the IA, never from truncating the URL. The merged A check found no dev-build-astro file naming the trail's source, and no slot produced a producer that truncates URLs today. An unnamed source is a pre-existing gap, not a defect the URL rule creates; widening build-routes to assign it goes past the fork's questions. Seed it separately if a truncating producer is found.

## Q4: kit/README and kit/quickref route notes are Q2 scope, not build-leaf examples

Merged Q4 line includes dev-build-astro `kit/README.md` (B,D) and `kit/quickref.md` (D) route-file notes in the example changes. I grepped both 2026-11-14: their only dynamic-route notes are the EmDash entry-route placement (`kit/emdash/pattern-emdash-entry-route.astro` to `src/pages/<prefix>/[slug].astro` per routable collection, or root for `/{slug}`) and the dedicated-page template, which stays correct under (d). Those lines change only if the EmDash leaf changes entry-route placement. Listing them in the build leaf couples two leaves and risks editing EmDash instructions before the Q2 shape above is settled.

## Q4: Replacement wording stays concrete inside format examples

Merged line: '"the IA route", no new fixed pattern (A,D)' versus concrete root examples (C). Words are fine in prose. They fail inside the copyable spec and manifest formats (`write-content/subroutines/prep/extract-unit-specs.md` route fields, `prep/init-manifest.md`), where the example's job is to show the field's format; writers copy that shape. Taken 1a already allows this: examples carry slugs, the rule prose lives only in arch-create-ia `kit/contracts.md`. A concrete `/bed-bugs` in a route field states a slug, not a pattern, and nothing in those files should add rule prose.
