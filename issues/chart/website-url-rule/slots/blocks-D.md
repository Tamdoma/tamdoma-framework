# Fork notes: blocks (slot D)

Blind. HEAD `7dcdb4aa23`. Paths under `.claude/skills/` unless stated. All files read 2026-11-14.
Tiers: T1 inspected file (some through a read-only helper that returned quoted lines, marked T1h), T1m measured in an earlier fork of this chart, MK model knowledge. No probe and no web search run for this fork.

Each recommended change below is one N4 late item for the operator (signpost 4a).

## Q1 Audit pack URL Depth rule

- Pick: (a). The rule points to the IA's URL Rule.
  - Wording:
    - Rule: "URLs follow the URL Rule in arch-create-ia `kit/contracts.md`: at most 2 non-empty path segments. Rows the IA's decisions mark as kept are exempt."
    - Check: "Count non-empty path segments per route. Skip kept rows."
    - Severity: "High if exceeded." Unchanged.
  - Reason:
    - The pack is the only place that still states the old rule as a check. Its text allows 3-level combo pages, which the rule forbids.
    - Its check counts slashes. `/a/b/` has 3 slashes and 2 segments, so the check and the rule disagree on every compliant 2-level URL.
    - Pointing at the one rule section adds no second copy of the rule.
  - Cost: one changed check text. It tightens combos (3 levels no longer pass) and loosens kept URLs.
  - A no cuts: this one file edit. The pack then contradicts the IA on any audit of a rule-built IA.
  - Leaf that waits: only the rule-shape leaf's audit-pack line. The rest of that leaf does not wait.
- Rejected:
  - (b) remove the rule. No website blueprint dispatches the audit, but the orchestrator and mini-blueprints do route to it. Removal drops the only depth check on those runs. That is a function, not a redundant part.
  - (c) leave it. An audit of a correct IA can return needs-revision, and an IA with 3-level combos passes.
- Evidence:
  - T1h `test-audit-deliverable/libraries/rules/architecture.md` section URL Depth (rule, check, severity as quoted in the fork).
  - T1h `test-audit-deliverable/SKILL.md` verdict table: High findings above 0 give `needs-revision`.
  - T1h dispatchers: none in `workspaces/website/blueprints/`. `admin-design-mini-blueprint/SKILL.md` and `workflow/orchestrator/delegation.md` route to it.
  - T1 rule-shape Taken Q7 (level = non-empty segment, cap 2) and Q8 (kept rows marked in the IA's decisions).
- Pitfalls:
  - "Marked in the IA's decisions" has no fixed syntax. An auditing agent may not find the mark. Removed by the rule-shape leaf naming one spelling for a kept row in the URL Rule section. The pack then cites it.
  - The pack is scoped by `target_skill`, so national and e-commerce IAs hit the same rule. The pointer covers them, because the URL Rule section carries their shapes.
- Unasked: none.

## Q2 The IA's script step

- Pick: (a) add nothing.
  - Reason:
    - Exact duplicate routes are already refused by `DUPLICATE_ROUTE` at composition.
    - Depth and `/services/` are stated once in the URL Rule, which every IA route receives.
    - A depth or `/services/` refusal needs a machine-readable kept mark, which does not exist. Adding it is a new format plus a new block.
    - Signpost 4a says fix the producer before adding checks.
  - What changes instead (producer text, no block):
    - arch-create-ia `kit/quickref.md` says "Run uniqueness check before finalizing" and `subroutines/structure/url-design.md` URL Uniqueness shows a JS block. No script exists behind either. The rule-shape leaf rewrites both to say what the agent does: each route appears once in the tree.
  - Cost: a duplicate route is found at composition, after content is written for both rows.
  - A no: nothing to cut, because nothing is asked.
  - Leaf that waits: none.
- Rejected: (b) four new refusals.
  - Exact duplicates: `parseIaRows` drops a repeated route and TYPE before the script sees it, so the refusal would also need a parser change. A later check already covers it.
  - Over 2 segments and `/services/<x>`: both need the kept mark.
  - Reserved roots: a service slug equal to a hub or standard page is an exact duplicate, which `DUPLICATE_ROUTE` refuses. Offer slugs are Q3.
- Evidence:
  - T1h `arch-create-ia/scripts/check-keyword-duplicates.ts`: reads the IA through `parseIaRows`, one code `KEYWORD_DUPLICATE`, routes used only as owner labels.
  - T1h `write-content/scripts/map-unit-types.ts` `parseIaRows`: `if (seen.has(key)) continue` on route plus TYPE.
  - T1h `arch-create-ia/SKILL.md` Keyword Duplicate Check (BLOCKING, every route). No line there about URL uniqueness.
  - T1h `kit/quickref.md` item 6, `kit/process-local.md`, `process-national.md`, `process-ecommerce.md` checklists ("No duplicate URLs"), `url-design.md` URL Uniqueness.
  - T1 map-merged M6.
- Pitfalls:
  - Two rows with one route and different TYPEs pass the IA and map to one content file (M6, B probed). Not removed by (a). `DUPLICATE_ROUTE` refuses it at composition if both are writer units. I did not confirm that both reach the writer manifest.
  - Late detection costs writer work. Accepted as the price of no new block. If the operator wants it earlier, the smallest form is the exact-duplicate refusal alone.
- Unasked: should `parseIaRows` stop dropping a repeated row silently? That is a silent skip in a parser, separate from any refusal.

## Q3 `DUPLICATE_ROUTE` open items

Three items, three answers.

- Slash variants: change. The compare strips one trailing slash before keying (`/about/` and `/about` are one route).
  - Reason: both spellings build to the same file and Astro drops one page with exit 0.
  - Cost: one normalized key in `resolveFamilies`. It widens an existing refusal.
  - A no cuts: this line. The build leaf's claim stays "exact-string duplicates".
- Finalize-generated routes (`/404`, `/thank-you`, `/form-error`, per-form `thank_you_path`): leave.
  - Reason: these are a short fixed list created after the writer manifest exists, so `resolveFamilies` cannot see them without a new input. A page named like one of them is unlikely, and the URL Rule section can list them as reserved names at no cost.
  - Cost: a collision would still build with one page dropped.
- Offer routes against family members: change, in the offer producer, not in `DUPLICATE_ROUTE`.
  - Wording: `reserve-offer.ts` `routeInBuiltSite` also answers true when the route is in the built site's `.page-map.json`.
  - Reason: this chart creates the exposure. Members now sit at root, where offers sit, and `routeInBuiltSite` sees literal page files only, so it calls a member's route free. `OFFER_ROUTE_COLLISION` already exists for this case. Its input is incomplete.
  - Cost: one extra read in an existing refusal. It widens the refusal.
  - A no cuts: this line. The limit is then named in the build leaf: an offer slug equal to a root member builds with one page dropped.
- Leaf that waits: none. The build leaf lands with its narrowed claim. The two yes items join it or follow as one small leaf.
- Rejected:
  - (a) leave all. The offer case is a new silent failure caused by this chart.
  - (b) widen the `DUPLICATE_ROUTE` set to finalize and offer routes. `resolveFamilies` runs at composition, before those routes exist. It would need two new inputs.
- Evidence:
  - T1h `_shared/scripts/family-membership.ts` `resolveFamilies`: `byRoute.set(u.route, ...)` on the raw string, null routes skipped. `loadWriterManifest` unit fields `unit_id`, `route`.
  - T1h `dev-build-astro/subroutines/finalize/page-assembly-finalize.md`: finalize appends bindings with `unit_id: null` to `.page-bindings.json`.
  - T1h `dev-build-astro/scripts/generate-status-pages.mjs`: writes the status pages.
  - T1h `dev-build-astro/scripts/reserve-offer.ts` `routeInBuiltSite` and `OFFER_ROUTE_COLLISION` ("already present in built site").
  - T1m build-routes B4: a duplicate path warns, exit 0, one page wins.
- Pitfalls:
  - Order. An offer reserved first and a member added later is not seen by `reserve-offer.ts`. Removed only if the IA writer reads reserved offer slugs. I did not check whether it does. Low frequency, named as a limit.
  - `verify-page-map.js` compares route sets, so a repeated route in the page map would not show. Read by grep only, low confidence.
- Unasked: is the page-map writer the one place every route passes? If a later need for a full duplicate refusal appears, that is where one compare would cover members, status pages and static pages.

## Q4 `TEMPLATE_NO_ROUTE`

- Pick: change the condition. Recommend yes.
  - Wording:
    - Condition: "a template composition whose family has no member in `.page-map.json`".
    - Detail: "`<template>` declares templateType `<type>` but no page-map entry uses it".
    - Fix: "bind at least one page to the template or remove `<template>`".
  - Reason:
    - The refusal's job stays the same: a template nothing serves. Only its evidence moves from a folder name to the route record.
    - One condition covers legacy folder-family sites too, because their pages are also in the page map.
  - Cost: the refusal no longer fires for a template whose route file is missing but whose members are bound. That case is a build failure before conversion.
  - A no cuts: the EmDash leaf. Every rule-built site's conversion refuses with `CONVERT_UNFIT`, and the needs sheet says rule-built sites cannot be converted.
- Which leaf waits: the EmDash leaf only.
- Sequencing while pending:
  - The build leaf lands first and does not wait.
  - The EmDash leaf is planned and held at handoff until the answer.
  - In between, a conversion of a rule-built site stops loudly with `TEMPLATE_NO_ROUTE` before any write. That is a stop, not silent damage. Already converted sites are untouched.
- Rejected:
  - Keep the old condition and make rule-built sites write `src/pages/<family>/[slug].astro`. That reverses build-routes Taken Q1.
  - Delete the refusal. A template with no served member would convert into an empty collection with no warning.
- Evidence:
  - T1h `dev-build-emdash/scripts/lib/route-families.ts` `templateWithoutRouteFindings` (condition, detail, fix).
  - T1h `dev-build-emdash/subroutines/convert.md` finding table row `TEMPLATE_NO_ROUTE`, and "Any finding prints one `CONVERT_UNFIT` error ... exits 1 before any write".
  - T1h `dev-build-emdash/scripts/lib/convert-fit.ts` `FitFinding`: no severity, any finding refuses.
  - T1 emdash-routes Taken Q1. T1 slot `build-routes-B.md` Q2 (zero families, two findings, measured).
- Pitfalls:
  - Two classifiers during the gap. Removed by the EmDash leaf changing the classifier and the finding together, never one alone.
  - `convert.md` documents the old condition. The leaf changes that row with the code.
- Unasked: do `STATIC_FAMILY_NO_TEMPLATE` and `SSR_FAMILY_TEMPLATED` also key on `src/pages/<family>/[slug].astro`? If so their conditions move with the classifier and belong in the same N4 item.

## Collected

- N-A (Q1): URL Depth rule points to the URL Rule. Recommend yes. Holds one line of the rule-shape leaf.
- N-B (Q3): `DUPLICATE_ROUTE` compare ignores a trailing slash. Recommend yes. Holds nothing.
- N-C (Q3): `routeInBuiltSite` reads `.page-map.json`. Recommend yes. Holds nothing.
- N-D (Q4): `TEMPLATE_NO_ROUTE` new condition. Recommend yes. Holds the EmDash leaf.
- No item for Q2 and none for finalize-generated routes.
- U1 Kept rows need one fixed spelling in the URL Rule section, or Q1's exemption cannot be checked.
- U2 `parseIaRows` drops repeated rows silently.
- U3 Sibling EmDash findings may share the folder-name condition.
