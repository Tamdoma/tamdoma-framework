# blocks merged notes

Sources: blocks-A.md, -B.md, -C.md, -D.md (blind). Tags name the slots that wrote the line.

## Q1 Audit pack URL Depth

- (a) change, severity High unchanged, kept rows exempt, combo exception and slash count go; one N4 late item, recommendation yes; a no cuts only this file's edit in the rule-shape leaf (A,B,C,D). Reason: the pack restates the old rule and its slash count disagrees with the segment count (`/a/b/` has 3 slashes, 2 segments) (A,C,D). The audit runs when the orchestrator or a mini-blueprint routes to it (`admin-design-mini-blueprint/SKILL.md`, `workflow/orchestrator/delegation.md`) (D), so (b) removal loses a function (A,B,C,D); (c) leaves a contradicting copy (A,B,C,D).
- Scope: differs. Depth only, no new prefix check (A,C,D; C: a prefix check is a separate N4 sentence). The whole URL Rule including required shapes such as no `/services/` prefix (B).
- Kept-row mark: "marked in the IA's decisions" has no fixed spelling, so an auditor may miss it; the rule-shape leaf names one spelling in the URL Rule section and the pack cites it (D,C).
- A paid audit run would be needed to prove what the model-driven audit reports; the leaf's contract stays the text change (B).

## Q2 IA script refusals

- (a) add nothing, no N4 item (A,B,C,D). Reasons: `parseIaRows` drops a repeated route+TYPE row before the script sees it (C ran the real script on a scratch IA: exit 0) (B,C,D); no machine-readable kept mark exists, so depth and prefix refusals would refuse kept URLs (C,D; Buffalo has 52 kept 3-segment routes, C); no reserved-name list exists and a hardcoded one is a second copy of the rule (B,C); exact duplicates are refused downstream by `DUPLICATE_ROUTE` (A,D); signpost 4 producer first (A,B,C,D).
- Producer text in the rule-shape leaf: arch-create-ia `kit/quickref.md` "Run uniqueness check before finalizing" and `url-design.md` URL Uniqueness's JS block have no script behind them; rewrite them to say what the agent does (D).
- Unasked: `parseIaRows` silently drops a repeated route+TYPE row (C,D); a machine-readable kept marker would serve scripts (C).

## Q3 `DUPLICATE_ROUTE` gaps

- Slash variants: change, one N4 late item, recommendation yes (A,B,C,D). Normalizer differs: strip one trailing slash (A,D); the existing `_shared/libraries/page-map` `normalizeRoute` (lowercase, leading slash, `.html`, trailing slash and `/index` stripped), so no second normalizer (C); the project's served-URL policy, no case folding (B).
- Offer routes against root family members: change in the offer producer, `reserve-offer.ts` `routeInBuiltSite` also reads `.page-map.json`, reusing `OFFER_ROUTE_COLLISION` (C,D); B widens the collision owner set to offers; A leaves offers out. This chart creates the exposure, because members now sit at root where offers sit (D).
- Finalize-generated routes (404, thank-you, form error, per-form `thank_you_path`): leave (A,D; D lists them as reserved names in the URL Rule); C makes `kit/pattern-page-map-writer.cjs` `writePageMap` throw `PAGE_MAP_BINDINGS_INVALID` on two bindings sharing a normalized route (it runs at `astro:build:done`, after the drop, but fails the build); B joins finalize targets into one collision check, keeping a project-authored status page override as one owner (`generate-status-pages.mjs` preserves an existing file).
- Widening `resolveFamilies` itself is wrong: it runs at composition before finalize and offer routes exist (B,C,D).
- What waits: nothing (A,D); inside the build leaf, each part cut on a no (C); a separate collision leaf (B).

## Q4 `TEMPLATE_NO_ROUTE`

- Change the condition to "a template whose family has no member in `.page-map.json`", detail and fix text updated (today they tell the user to add `src/pages/<type>/[slug].astro`); one N4 late item, recommendation yes; the EmDash leaf waits; a no cuts the EmDash leaf whole (A,B,C,D). Deleting the refusal is rejected: a template with no member would become an empty collection (B,C,D).
- Sequencing: differs. The build leaf lands without waiting; a rule-built conversion stops loudly with `TEMPLATE_NO_ROUTE` before any write, a named interim limit (A,C,D). EmDash compatibility lands before the static producer, so the extension never always refuses; a loudly unavailable function is not a kept function (B).
- Unasked: do `STATIC_FAMILY_NO_TEMPLATE` and `SSR_FAMILY_TEMPLATED` also key on the folder name? If so they move in the same item (D). Is the legacy dir-family branch kept forever (C)?

## Points where slots differ

1. Q1 audit scope: depth only (A,C,D) or the whole URL Rule with shapes (B).
2. Q3 normalizer: trailing slash only (A,D), existing `normalizeRoute` (C), served-URL policy without case folding (B).
3. Q3 offers: `routeInBuiltSite` reads the page map (C,D,B in kind) or out (A).
4. Q3 finalize routes: leave (A,D), page-map writer throw (C), joined collision check (B).
5. Q4 sequencing: build leaf first with a loud interim stop (A,C,D) or EmDash compatibility first (B).
