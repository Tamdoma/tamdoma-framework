# Fork notes: blocks (slot C)

Blind notes, written before reading any other slot's blocks file. Every item below is a recommendation to the operator as an N4 late item (signpost 4a: the operator decides every change to what blocks). For each recommended change I give the exact wording, what a no cuts, and which leaf waits. Items I recommend against get no N4 row.

Evidence tiers: T1 = ran it locally 2026-11-14. T2 = read the named source 2026-11-14 (path plus function or section). T3 = carried chart record I already held (map-merged, rule-shape Taken, build-routes Findings and Taken, emdash-routes Taken, signposts Taken). No web search run, no outside claims used.

## Q1: test-audit-deliverable URL Depth rule

### Pick: change, option (a), scoped to depth only

Exact replacement for the `### URL Depth` block in `test-audit-deliverable/libraries/rules/architecture.md`:

```markdown
### URL Depth
- **Rule:** URL depth follows the URL Rule in arch-create-ia `kit/contracts.md`: count the non-empty path segments of each route, at most 2. Routes the IA's decisions mark as kept (existing live URLs on a rebuild) are exempt.
- **Check:** Count non-empty segments per route in the Site Tree; skip routes marked kept in the IA's decisions.
- **Severity:** High if exceeded
```

Reason: the current text ("URLs max 2 levels (except combo pages = 3 levels allowed)", "Count forward slashes", T2) is wrong in both directions after the rule leaf lands. It passes a non-kept 3-segment combo the producer now forbids, and slash counting cannot express the taken count: `/bed-bugs/amherst-ny/` has three slashes for two segments, so the check confuses trailing-slash spelling with depth. Pointing at the one URL Rule keeps the number in one record (signpost 7a, rule-shape Taken Q1). Severity stays High, so the verdict mapping (High > 0 makes `needs-revision`, T2 `subroutines/reporting/qa-report.md` verdict table and `libraries/rules/testing.md`) is untouched. The depth scope is deliberate: this rule does not gain a `/services/` prefix check. The whole URL Rule is cited for the count definition, but the check line counts segments only. Flagging new `/services/<x>` routes would be a second, larger change to what blocks, and if the operator wants it, it should be its own N4 sentence, not smuggled in under "depth".

Cost: IA audits run from then on report High for non-kept 3-segment routes that the old combo exception passed, including any national or ecommerce IA shape the old text tolerated. That is the change being asked for. Nothing runs differently on days the orchestrator does not route this audit (T3 map M9: no website blueprint dispatches it).

N4 item wording: "test-audit-deliverable `architecture.md` URL Depth: cite arch-create-ia `kit/contracts.md` URL Rule for the segment count (non-empty segments, at most 2), drop the combo exception and the slash count, routes marked kept in the IA's decisions exempt, severity stays High. Depth only; no new prefix check." A no cuts this one file's edit. The rule-shape leaf's audit-file criterion waits for the yes; no other leaf waits.

### Rejected

(b) Remove the rule because no blueprint dispatches the audit: the pack still runs when the orchestrator routes to it (T3 M9), and removing a check is also a change to what blocks, for less benefit than aligning three lines. It also deletes the only reader that verifies a written IA after the producer, which is the audit's whole job.

(c) Leave it: a stale exception that certifies the exact producer violation this chart removes, plus a counting method that misreads trailing slashes. Every future audit run would either pass forbidden routes or argue with the contracts rule.

### Evidence

- T2 `.claude/skills/test-audit-deliverable/libraries/rules/architecture.md` section URL Depth (rule, slash-count check, High), inside the `target_skill = arch-create-ia` scope. Read 2026-11-14.
- T2 severity mapping: `subroutines/reporting/qa-report.md` and `SKILL.md` verdict tables, `libraries/rules/testing.md` (High > 0 gives needs-revision). Grep 2026-11-14.
- T3 rule-shape Taken Q1 (one URL Rule section in arch-create-ia `kit/contracts.md`; downstream skills never restate a number), Q7 (non-empty segments, home = 0, at most 2), Q8 (kept rows marked in the IA's decisions); map M9 (pack scoped by `target_skill`; no website blueprint dispatches it; national 3-level IAs already break the current text).

### Pitfalls

- Kept marking unreadable by the auditor: removed by rule-shape Q8, which puts the kept marking in the IA's decisions, inside the same deliverable the audit already reads for the Site Tree (T2 architecture pack reads the tree from the deliverable). If an IA lacks the decisions marking, its 3-segment kept routes report High, which is the correct prompt to mark them.
- Scope creep into a prefix audit: removed by the check line counting segments only (above). The rule's name stays URL Depth.
- An audit of a pre-rule IA recording (fixtures, old deliverables) now reports High where it passed: intended; fixture records stay untouched per build-routes Taken Q4, and a rerun verdict change on old material is information, not a regression of shipped code.

### Question the fork does not ask

Should any audit rule flag a new (non-kept) `/services/<x>` route at all, in this pack or elsewhere? My Q1 and Q2 answers leave prefix compliance to the producer only. If the operator wants a second reader for the prefix, that is a separate N4 item, and this fork never prices it.

## Q2: Refusals in the IA's existing script step

### Pick: no change, option (a); propose no N4 item

Reason: each of the four proposed refusals either cannot work in this script as it stands, or needs a record that does not exist yet. The script (`arch-create-ia/scripts/check-keyword-duplicates.ts`, T2 read in full) parses the IA through the shared `parseIaRows` and receives only `IaRow` values (name, route, type, keyword).

1. Exact duplicate routes: `parseIaRows` dedupes on route plus TYPE before the script sees the rows (T3 map M6; T1 below), so an exact duplicate row never reaches any check added here. Catching it means changing the shared parser's output for every consumer of `map-unit-types.ts`, a much wider edit than "the existing script step gains a refusal". Duplicate routes are already refused downstream for writer units by `DUPLICATE_ROUTE` (Q3), later but by code.
2. Over-2-segments and `/services/<x>` not marked kept: rows carry no kept marking. The exemption lives in the IA's decisions prose (rule-shape Q8). Reading it means either heuristic prose parsing (fragile, will both miss and misread markings) or first designing a machine-readable kept marker on the row itself. Neither exists; inventing the marker is a producer-format change that belongs to rule-shape's leaf if anywhere, not to a check bolted on after.
3. Reserved root names: no single machine-readable list exists to read. The candidates are scattered (T3 map M6: `URL_RULES` exact routes, hub names across templates, non-indexable archetypes, offer slugs which are per-site and unknowable at IA time). Hardcoding a list in the script creates a second record of the rule, which rule-shape Taken Q1 expressly forbids downstream ("keep no number or pattern"), and it still cannot see offer slugs, so it would be incomplete on day one.

Signpost 4a's direction is fix the producer before adding checks; the producer fix is the rule leaf, whose proof already includes written IAs following the rule (paid IA sessions in the chart's external operations, T3). There is no measured evidence yet that the fixed producer still produces these routes. Adding four refusals now prices a second system before the first one has run.

Cost of (a): a violating IA still reports done at the IA step and is caught later or not at all, route by route: duplicate routes at composition time by `DUPLICATE_ROUTE`, depth and prefix violations only by the Q1 audit when the orchestrator routes it, plus the IA's own uniqueness step in producer text (`url-design.md` URL Uniqueness is an illustrative throw, not a run check, T2). That is today's posture plus a correct producer, and it is the honest cost to state to the operator.

### Rejected

(b) Add the four refusals as one bundle: rejected whole, for the three reasons above (parser dedupe, no kept record, no reserved list). Bundling also forces one operator answer over four unrelated mechanisms; if the operator later wants one of them, it should return as its own item after the missing record exists (a row-level kept marker for depth and prefix; a contracts-published reserved list the script reads instead of copies).

A middle option, refusals without the kept exemption: strictly worse. It would refuse every legitimate kept URL on a rebuild (52 three-segment kept routes in the Buffalo record alone, T3 map M10) and teach writers to fight the tool or un-keep real URLs.

### Evidence

- T1, ran the real script 2026-11-14 on a scratch IA (`/tmp/claude-1000/blocks-C/ia.md`, deleted) containing a duplicated `/bed-bugs` SERVICE row, `/services/ants`, `/services/ants/amherst-ny` and `/search`, with distinct keywords: exit 0, no output. The script today refuses keyword duplicates only, and the duplicate row was already removed by the parser.
- T2 `.claude/skills/arch-create-ia/scripts/check-keyword-duplicates.ts` (`keywordParts`, `findKeywordDuplicates`, imports `parseIaRows` from write-content's `map-unit-types.ts`) and `arch-create-ia/SKILL.md` section Keyword Duplicate Check ("Do not return DONE until it exits 0", every route). `subroutines/structure/url-design.md` section URL Uniqueness (illustrative JS, not executed). Read 2026-11-14.
- T3 map M6 (`parseIaRows` drops a second same-route same-TYPE row silently; reserved root candidates and their sources; `reserve-offer.ts` sees static page files only), signposts Taken 3a and 4a, rule-shape Taken Q1 and Q8.

### Pitfalls

- Under (a), the failure the operator may picture (junk IAs sail through) is bounded by the producer recording the chart already plans: if a paid IA run after the rule leaf still emits a forbidden route, that is fresh evidence for a later, single refusal, priced with its missing record. Removed by sequencing, not by adding the check blind.
- The IA skill's blocking step name (Keyword Duplicate Check) invites future refusals to gather in one script whose input is keyword rows. Removed by naming the constraint here: route-shape refusals need row-level route facts (kept marker, reserved list) published with the IA first.

### Question the fork does not ask

Should the IA row format gain a machine-readable kept marker (for example a decisions-published route list the IA scripts already parse)? Q1's auditor reads the decisions as an agent and copes; every script-side consumer (this check, `mapRows`, targeted edits) currently cannot see kept-ness at all. That record decision gates more than this question and is not priced anywhere in the chart.

## Q3: `DUPLICATE_ROUTE` slash variants, finalize-generated routes, offer routes

### Pick: change, but split. Two N4 items, rejection of widening the resolver's set as worded

**Item 3a (recommend yes): normalize the existing compare in `family-membership.ts` `resolveFamilies`.** Exact wording of the change: "In `resolveFamilies`, group writer-manifest routes for `DUPLICATE_ROUTE` by `_shared/libraries/page-map` `normalizeRoute(route)` instead of the raw route string; the error names both raw routes." Reason: `/about` and `/about/` are one served route (the Astro build drops one of the pair, T3 build-routes), and the refusal's intent is already "two units at one route". The framework already owns exactly one route normalizer used by page-map readers (T2 `_shared/libraries/page-map/index.ts` `normalizeRoute`: lowercase, leading slash, `.html` and trailing slash and `/index` stripped), so this adds no second normalization record. It does widen the refusal beyond slashes (case and `/index` and `.html` spellings of the same route also collide), which is precisely the served-route equivalence the build applies. Cost: manifests that mix spellings and rely on the later silent drop now stop at family resolution with both spellings named. A no cuts this one compare change; the build leaf's resolver line waits for the yes, nothing else in the build leaf depends on it.

**Item 3b (recommend yes): refuse duplicate routes where the complete binding set first exists, not in the resolver.** Widening `resolveFamilies` is the wrong layer for the other two sets. Its inputs are fixed (compositions, writer manifest, secondary list, or the offer census; T2 read in the build-routes round): finalize-generated routes (404, thank-you, form error, per-form `thank_you_path` from the build handoff) do not exist when it runs, and an offer run resolves its own census separately from the site run, so neither cross-set pair is ever visible inside one resolver call. The two places that do see complete sets already exist and already refuse in kind:

- Finalize set: `kit/pattern-page-map-writer.cjs` reads the complete `.page-bindings.json` (family, custom, secondary and `unit_id: null` generated bindings together) and today sorts and writes duplicate routes silently (T2 `writePageMap`, `assertEntryShape`, read in full 2026-11-14). Exact wording: "`writePageMap` throws `PAGE_MAP_BINDINGS_INVALID` when two bindings share a `normalizeRoute` key, naming both raw routes." It runs at `astro:build:done` (T2 grep of `pattern-astro-config-template.mjs`), so the page is already dropped by then, but the build fails loudly instead of shipping a site missing a page. Same refusal class, correct record.
- Offer set: `dev-build-astro/scripts/reserve-offer.ts` already refuses `OFFER_ROUTE_COLLISION` for routes "already present in built site", but `routeInBuiltSite` only probes `src/pages` files (T2, 2026-11-14), so a root-rest family member at `/bed-bugs` is invisible and the same-named offer reserves cleanly, then one of them drops at build. Exact wording: "`routeInBuiltSite` also returns true when the route appears (normalized) in the project's `.page-map.json` when that file exists." Same error, same message, complete input. The reverse order (offer built first, family added on a later rebuild) is then caught by the page-map writer item above, since the offer pages' bindings are in the same bindings file on a full build.

Cost: one throw added to a kit writer copied byte-identical into future builds (existing built sites keep their copied writer until rebuilt) and one input added to an existing refusal. A no cuts both; each waits only inside the build leaf (writer and reserve-offer parts), and the static build shape from Taken Q1 ships without them.

### Rejected

(a) Leave all three: each is a measured silent page loss with exit 0 (T3 build-routes Findings: Astro warns, static wins, build passes). Silent loss of a built page is exactly the failure class this session exists to remove (signpost 1a harm order, 7a late halts over silent wrong output).

(b) As worded (normalize and widen the resolver's set): the normalize half is item 3a; the widen half cannot see the sets it is asked to compare, so as a single instruction it either ships dead code paths fed by new plumbing through prep handoffs (more parts than the two existing meeting points) or quietly still misses finalize routes invented from per-form `thank_you_path` values that no prep step enumerates today.

### Evidence

- T2 `_shared/libraries/page-map/index.ts` `normalizeRoute`; a second local normalizer with the same spelling rules exists in `dev-build-astro/scripts/extract-template-family.ts` `normalizeRoute` (lowercase, fragment and trailing slash stripped). Read 2026-11-14.
- T2 `dev-build-astro/kit/pattern-page-map-writer.cjs` in full: `readBindings` validates shape only, `writePageMap` sorts by raw route and writes duplicates through; `kit/pattern-astro-config-template.mjs` runs it at `astro:build:done`. `dev-build-astro/scripts/generate-status-pages.mjs` already keys bindings by trailing-slash-stripped route in a `Map` (grep 2026-11-14), so duplicate bindings are collapsed there today as well.
- T2 `dev-build-astro/scripts/reserve-offer.ts` `routeInBuiltSite` (file and directory probes under `src/pages` only; a grep for "page-map" in the file returns nothing) and `reserveOffer` `OFFER_ROUTE_COLLISION` returns; `_shared/scripts/offer-routes.ts` `offerRoutes` (the offer route set is pure from slug plus variants). Read 2026-11-14.
- T3 build-routes Taken Q1 and its carries into this fork (exact-string only; the three open items; warn-and-drop measured by A, C, D probes in Findings).

### Pitfalls

- `normalizeRoute` also folds case, so `/About` and `/about` become a refused pair: that matches how the writers of record already normalize (both precedents above lowercase), and routes in every producer are written lowercase kebab by the slug rules. Named in item 3a's wording so the operator sees the full width, not only slashes.
- The writer throw fires after `dist` is written, so a hand-run build could still be deployed by ignoring the failure. Removed by where it runs: it is inside the build's own hook, so the build command exits non-zero, and the build leaf's verification runs the build. Earlier detection would need the finalize binding assembly, which is agent prose today, not a script; converting that assembly into a script is a bigger step than this item prices.
- `.page-map.json` absent when reserving an offer on a site never yet built through finalize: `routeInBuiltSite` keeps its file probes and treats an absent map as no additional collisions, identical to today. First full build then backstops through the writer item.

### Question the fork does not ask

Should `parseIaRows` stop silently dropping a second row with the same route and TYPE (T1 in Q2, T3 M6)? It is the earliest silent-loss point for duplicate routes and it sits under both the keyword check and write-content mapping, but changing it alters what every consumer sees, and no question here prices it.

## Q4: `TEMPLATE_NO_ROUTE` new condition and leaf sequencing

### Pick: change; one N4 item; the EmDash leaf waits, the build leaf does not

Exact wording of the change: "In `dev-build-emdash/scripts/lib/route-families.ts`, `TEMPLATE_NO_ROUTE` fires when a template's family resolves to no member in `.page-map.json` bindings (composition membership), replacing the `src/pages/<family>/[slug].astro` file test in `templateWithoutRouteFindings`, including its `detail` and `fix` text (which today literally instruct to add that file, T2). Static storefront families stay exempt; kept-SSR and template-less outcomes are unchanged."

Reason: under emdash-routes Taken the classifier itself stops reading route files and reads composition membership and page-map bindings; the finding's condition is the classifier's negative space, so the two cannot be sequenced apart. Once `classifyFamilies` accepts a root-rest family, `family.template` is set and the template counts as routed; keeping the old detail text would instruct users to create the file the converter is deleting. The refusal's intent is unchanged (a template with no routed members must not become a phantom collection; the code comment in `classifyFamilies` says exactly this, T2), only its evidence moves from a file to the binding record that emdash-routes Q2 already made the one route source.

Sequencing while the answer is pending, and what a no cuts: only the EmDash leaf waits. The rule leaf and build leaf ship on their own proofs; a rule-built site converts neither silently nor wrongly in the meantime, because the current classifier finds no dir families on root-rest files and refuses with `TEMPLATE_NO_ROUTE` (measured, T3 build-routes Findings). The chart records that as a named limit for the interval: rules-built sites are not convertible until the EmDash leaf lands, which matches the limit discipline D set in the build-routes round. A no kills the EmDash leaf whole: buckets, handler and served-route record have no input if classification may not change, so there is no partial EmDash leaf worth handing off. What a yes does not wait on: Q1 to Q3 items, in either direction.

Cost: conversion acceptance now depends on `.page-map.json` existing and being current for the site. A hand-built or pre-page-map site that converts today by file shape would need a page map or keep converting through the legacy dir-family branch. The emdash-routes Taken already keeps legacy dir-family writes, so the leaf must state which classification path a site took, per the next pitfall.

### Rejected

Hold the build leaf until the operator answers Q4: the static build's correctness does not depend on convertibility, conversion is a separate operator-invoked extension on an already-built site, and the pending state fails loudly at fit time rather than corrupting anything. Holding the whole website outcome for its CMS extension reverses the harm order (signpost 1a).

Ship the classifier change but keep the old finding condition as an additional refusal: every rule-built site would still refuse, making the EmDash leaf dead on arrival while carrying its full cost.

Delete `TEMPLATE_NO_ROUTE` instead of reconditioning it: creates the phantom-collection path the classifier exists to prevent, and deleting a refusal is still a blocks change needing the same operator answer, with a worse outcome.

### Evidence

- T2 `dev-build-emdash/scripts/lib/route-families.ts` `templateWithoutRouteFindings` (condition, detail and fix text naming `src/pages/<type>/[slug].astro`; `STATIC_FAMILIES` exempt), `classifyFamilies` and `familyDirs` (dir plus `[slug].astro` existence is the whole input today), `readPageMapSources` (page map already read in this file). Read 2026-11-14.
- T3 emdash-routes Taken Q1 (classification from composition membership and page-map bindings; converter removes the static rest files it replaces; condition change sent to this fork) and build-routes Findings (classifier returns no families and `TEMPLATE_NO_ROUTE` on a root-route build, B measured). Needs format: form-delivery signposts `## Needs` N4 late items state the change, the consumer, and what a no cuts (T2 read 2026-11-14).

### Pitfalls

- A stale `.page-map.json` (site edited after its last full build) classifies families from old bindings and could pass fit with routes the build no longer emits. Removed inside the EmDash leaf's own proofs: its local server run requests every seeded route against `.page-map.json` (emdash-routes Taken), which fails on drift between seeded and served routes. A freshness refusal would be a further blocks item and is not bundled here.
- Dual classification during transition (dir files and bindings both present on partially migrated hand sites): removed by keeping one classifier with two input branches and one finding, as Taken Q1 already shapes it (legacy writes kept). The finding text must name the branch that failed, or the fix instruction misleads; that is in the item wording above.

### Question the fork does not ask

When the last dir-family site has converted, does the legacy classification branch (and its per-dir entry-route writes) get deleted, or is converting pre-rule static sites a permanent promise? Keeping it forever is a standing second mechanism; deleting it is a future functionality decision no fork has priced.

## Cleanup

Scratch `/tmp/claude-1000/blocks-C/` (one scratch IA for the Q2 script run) deleted after these notes were written. No repo file edited, no `.env` read.

## Summary of recommendations

- Q1: yes. Audit URL Depth cites the contracts URL Rule for segment count, kept routes exempt, severity High, depth only. The audit-file edit in the rule-shape leaf waits.
- Q2: no. No script refusals; producer text plus existing downstream refusals; no N4 item.
- Q3: split yes. 3a normalize the `DUPLICATE_ROUTE` compare with the existing page-map `normalizeRoute`. 3b duplicate-route failure in `pattern-page-map-writer.cjs` over all bindings, and `routeInBuiltSite` also reading `.page-map.json`; no widening of the resolver's input set. Both wait inside the build leaf only.
- Q4: yes. `TEMPLATE_NO_ROUTE` reconditioned on page-map membership, detail and fix text updated. The EmDash leaf waits whole; rule and build leaves proceed with non-convertibility of rule-built sites as the named interim limit.
