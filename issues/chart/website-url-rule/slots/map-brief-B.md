# Map brief: website-url-rule (slot B)

You are slot B in a chart door's blind opening map. Map independently: do not read any other slot's map file under this folder (map-A.md, map-B.md, map-C.md, map-D.md) until you have written yours. You may read issues/chart/mirrored-seeds-617-630/slots/map-merged.md only for its #620 and X2 lines; read nothing else under that chart's slots/.

## Task

The intake is one mirrored report, Tamdoma/tamdoma-framework#620: the operator set a new URL rule for every website buildout blueprint (every URL flat or at most 2 levels, no `/services/` prefix, service-in-town at `/<service>/<town>/` preferred or `/<service>-<town>/`), while the framework writes the opposite rule by hand in several places. The report's paths come from a vendored consumer copy (release d44697f320ba), so re-check every one at framework HEAD (`git -C /home/ivan/Work/infra/tamdoma/framework log -1`). Write a proportional territory map:

1. Inventory at HEAD, read-only, split into: (a) rule text an agent follows (depth limits, the combo 3-level exception, `/services/` as a required prefix, national 3-4 and e-commerce 3-5 depths); (b) examples and templates that only show the old pattern; (c) code that derives, groups or checks routes (for example `_shared/scripts/batch-size-fit.ts` `routeParent`, `map-unit-types.ts` `URL_RULES`, any breadcrumb, sitemap, nav or page-path builder in dev-build-astro, write-content, design-create-compositions, test-audit-technical-seo, test-verify, and the workflow proof scripts); (d) fixtures and tests carrying `/services/` routes. For (c) say whether the code depends on a `/services/` prefix or a depth, or works for any route. Count (d) and say whether any fixture must change for the rule to hold, or only if code changes.
2. The operator's own record of the rule and the workaround in the consumer: /home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.spec/shared/business/goals/url-structure.md and url-structure-existing-urls.md (read-only), and how the consumer's approved IA used the old rule. Do not read any .env file there.
3. How the URL rule reaches an IA today: which files arch-create-ia's routes (default local, national, ecommerce, targeted) load, and which single place could own the rule so the IA writer and the architecture audit (test-audit-deliverable rules/architecture.md) read the same text. Check whether a URL-uniqueness or collision check exists in code or only in prose, and what a top-level `/<service>/` namespace must not collide with (standard pages, `/locations/`, `/service-areas/`, `/near/`, blog, category hubs).
4. Outside evidence on flat versus nested URLs for local service sites and service-in-town pages: practitioners first (named people or teams with a track record, long-form write-ups), then primary docs (Google Search Central URL structure guidance); give URL and date read, and where they disagree.
5. The material forks, each one precise question with options: where the one rule lives; what `/services/` becomes (hub page only, or gone) and where category hubs go; whether `/locations/<city>/`, `/near/<town>/`, `/service-areas/<area>/` keep their prefixes; `/<service>/<town>/` versus `/<service>-<town>/` (who picks); how national solution/feature and e-commerce catalog URLs flatten (product under category or flat `/<product>/`); what "level" counts (path segments) and whether the satellite network (depth cap 3, home = 0) is in scope; whether the audit rule pack's check and its severity change (a change to what blocks); what happens to templates, examples, fixtures and proof scripts; the #617 coupling through `routeParent` (chart rewrite-sibling-check proposes removing `sibling_heroes` whole; check whether `routeParent` has other users); and how many leaves. Add the questions a practitioner would ask and pitfalls over the work's lifetime, including what each option could break or invite later (slug collisions at root, built sites under signpost 6a fix forward, the rule drifting back into five copies, redirects for consumers already built on the old rule).
6. Note which parts change what blocks (an audit severity, a new or changed check), since every change to what blocks is the operator's decision under signpost 4a.
7. Name every external operation a leaf would call (for example a paid arch-create-ia model run to show an IA follows the rule) and the cheapest real observation that would prove each before handoff.

Ground every claim in inspected files (path and function, section or script name, no line numbers needed), commands you ran with their counts, or a named outside source with URL and date read; mark model-knowledge claims as such together with the searches you ran. Keep it compact: numbered findings (F1, F2, ...), forks (Q1, Q2, ...), pitfalls, and the proposed split into leaves.

## Intake (verbatim)

/home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/INTAKE.md (sections Scope and Source).

## Live surface

Under /home/ivan/Work/infra/tamdoma/framework/.claude/: skills/arch-create-ia/ (kit/, subroutines/, libraries/, SKILL.md), skills/test-audit-deliverable/libraries/rules/architecture.md, skills/_shared/libraries/r1-r7-execution-method.md, skills/_shared/scripts/batch-size-fit.ts, workspaces/website/blueprints/ (local-business-website.md, national-brand-website.md, ecommerce-website.md), skills/test-audit-technical-seo/, skills/write-content/, skills/design-create-compositions/, skills/dev-build-astro/, skills/arch-differentiate-satellite-anatomy/, workflow/scripts/. Open leaves: `akrogon status` from /home/ivan/Work/infra/tamdoma/framework, to find collisions.

## Locks (binding; do not reopen)

- Session signposts: /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/forks/signposts.md, section Taken (picks 1a to 7a). In short: remove whole failure classes, silent production loss first, then late run stops, then run time, then tokens; a fix other fixes depend on goes first; fewer parts win; replace a fragile or duplicated part with one simpler part doing the same job; fix producers before adding checks, and every change to what blocks is the operator's (needs sheet); fix forward, no leaf migrates live sites; one named record per internal fact.
- The rule itself is the operator's (2026-11-12, in the intake and the consumer record): flat or at most 2 levels, no `/services/` prefix, `/<service>/<town>/` preferred over `/<service>-<town>/`. Map how to deliver it, not whether.
- Operator 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Operator 2026-11-13: "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
- SECURITY (operator, whole session): never read .env files (.env.example included) or any token value. Name keys only.
- Do not edit any file in either repo. Charting only. Scratch output goes under /tmp/claude-1000/ only.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/slots/map-B.md, then run:

hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/website-url-rule/slots/map-B.md"
