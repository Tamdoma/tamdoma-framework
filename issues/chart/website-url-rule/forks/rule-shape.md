# Rule shape

## Question

- Q1 Where does the one rule live, so the IA writer reads it on every route (default, national-brand, ecommerce, targeted) and no other file restates a number or pattern? Options: (a) a section of arch-create-ia `kit/contracts.md`, which `context-build.ts` already injects on every route; (b) a new `_shared/libraries/` file added to arch-create-ia `context_loading.always.libraries` (and readable by other skills by path).
- Q2 What does `/services/` become, and where do category hubs go? Options: (a) `/services/` stays only as a one-segment hub page listing services that live at `/<service>/`; category hubs are root pages `/<category>/`; nothing sits under `/services/`; (b) no `/services/` page at all. Sub-question: may a service sit under its category hub (`/<category>/<service>/`), which forces its town pages into the hyphen form?
- Q3 Do `/locations/<city>/`, `/service-areas/<area>/` (and a consumer's `/near/<town>/`) keep their prefixes? (a) keep; (b) flatten to `/<city>/`.
- Q4 Service-in-town spelling and parent: (a) `/<service>/<town>/` whenever `/<service>/` is a root page, the hyphen form `/<service>-<town>/` only when the service is not at root or a business record picks it; (b) the IA writer picks per site; (c) the operator picks at the IA checkpoint. Sub-question: must `/<service>/` exist whenever `/<service>/<town>/` does?
- Q5 National 3-segment shapes (`/solutions/<s>/<feature>/`, `/resources/<pillar>/<article>/`): (a) keep `/solutions/<s>/`, `/industries/<i>/`; features as sections of the solution page or `/solutions/<s>-<feature>/`; articles at `/resources/<slug>/` or `/blog/<slug>/` with pillar hubs at the same level; (b) drop type prefixes too (`/<solution>/<feature>/`, `/<pillar>/<article>/`).
- Q6 E-commerce catalog: (a) products at `/products/<slug>/` for every catalog size, every taxonomy level as its own flat slug under one prefix (`/shop/<category>/`), hierarchy in breadcrumbs and nav, Hybrid and Hierarchical URL strategies deleted; (b) `/<category>/<product>/`; (c) root `/<product>/`.
- Q7 What counts as a level, and which blueprints does the rule cover? (a) non-empty path segments, home = 0, at most 2; covers local-business, national-brand and ecommerce IA routes including targeted edits; satellite, landing-page offers and technical-seo-fix out; test-audit-technical-seo `site-architecture-guide.md` keeps click depth separate from path depth and stops counting home as level 1; (b) the same count and cap also for technical-seo-fix audits of existing sites.
- Q8 A rebuilt site's existing URLs: (a) a URL live on the client's current site keeps its path and the rule governs new URLs (the operator's 2026-11-12 decision for Buffalo Exterminators, generalized), the IA reading existing URLs from the business records or the redirect-continuity inventory when present; (b) every URL follows the rule and moved URLs get 301s through redirect-continuity.

### Carries

- Map: ../slots/map-merged.md (M1 to M13).
- The rule (operator 2026-11-12, intake Source and Buffalo Exterminators `.spec/shared/business/goals/url-structure.md`): every URL flat or at most 2 levels, no `/services/` prefix, `/<service>/<town>/` preferred over `/<service>-<town>/`.
- Operator 2026-11-12, Buffalo Exterminators `.spec/shared/business/goals/url-structure-existing-urls.md`: existing URLs keep their paths; the rule applies to new URLs; `/services/` stays as the hub page URL; `/locations/` and `/near/` keep their prefixes; reason: moving ranking URLs adds redirects for no gain.
- Signposts 1a to 7a (forks/signposts.md Taken); session instructions in CHART.md Mode record.

## Findings

Merged blind notes: ../slots/rule-shape-merged.md (A, B, D; C dropped). Rebuttals: ../slots/rule-shape-rebuttal-B.md, ../slots/rule-shape-rebuttal-D.md. D withdrew its Q4 parent requirement, Q5 section default and Q2 by-record limit. B corrected the Q2 line (no "no town pages" condition) and Q5 (keep the existing page-or-section decision). D showed `test-audit-technical-seo/libraries/site-architecture-guide.md` is loaded on new builds (`SKILL.md` context_loading for whole-skill-planning and whole-skill-validation; local blueprint routes planning-local and validation-local) and carries the old example URLs. D added: a hub child's later town page takes the hyphen form.

Research lines per question:
- Q1 better-than-training: `arch-create-ia/SKILL.md` frontmatter `kit: contracts: kit/contracts.md`, `_shared/scripts/context-build.ts` `buildContext` sections Quick reference and Contracts (2026-11-14): contracts.md reaches every route.
- Q2, Q3, Q4, Q8 operator: Buffalo Exterminators `.spec/shared/business/goals/url-structure-existing-urls.md` Facts and IA D18/D20 (2026-11-12, read 2026-11-14).
- Q5 better-than-training: `mapping/solution-hierarchy.md` Determine Sub-Solutions, `mapping/content-hub.md`.
- Q6 primary: Google, help-google-understand-your-ecommerce-site-structure (updated 2025-12-10, read by B and D 2026-11-14).
- Q7 better-than-training: `test-audit-technical-seo/SKILL.md` context_loading; Ahrefs SEO-friendly URLs (Hardwick, 2021-03-12) separates folder count from crawl depth.
- Q8 practitioner: Mueller 2021 via SEJ, Hawkins thread (Local Search Forum 2020-2021); redirect-continuity runs after page assembly (blueprint extension_points, extension.md).

## Taken

A's picks, 2026-11-14, under full autopilot (operator's words in CHART.md Mode record and INTAKE.md Provenance). These are A's answers, not operator words. Reply: `1a 2a 3a 4a 5a 6a 7a 8a`.

- Q1 1a: one `URL Rule` section in arch-create-ia `kit/contracts.md` replaces its URL Depth Rules table and the registry "(3-level URL)" notes; it holds the count, the cap, the patterns per scope, the kept-URL rule, the scope exclusions, the prefixes that stay and one worked example per scope. Every other arch-create-ia file and both blueprints point to it and keep no number or pattern; `url-design.md` stays for slug format, uniqueness and hubs, and loses its `max_depth` input and the depth table; `process-national.md` and `process-ecommerce.md` stop passing `max_depth`. Downstream skills use the IA route as written and never restate the rule. Signpost: 3a (fewer parts) and 7a (one record per internal fact). Rejected 1b: a new file and loading entry for no extra reach.
- Q2 2a: `/services/` is a one-segment hub page with nothing under it; every main service page sits at root `/<service>/`; category hubs sit at root `/<category>/` and stay opt-in (`category_hub_pages` default false); a hub's specialised child pages may sit at `/<category>/<child>/`. Signpost: operator's Buffalo record. Rejected 2b: removes a page with a job.
- Q3 3a: `/locations/<city>/`, `/service-areas/<area>/` and any geo prefix a business record defines keep their prefix. Rejected 3b: moves compliant URLs, root collisions.
- Q4 4a: a service-in-town or service-in-area page is `/<service>/<town>/`; the hyphen form `/<service>-<town>/` only when a business record picks it or the nested form would make 3 segments (a hub child's town page); no page is required at `/<service>/`, and breadcrumb and link parents come from the IA, never from truncating the URL. Signpost: operator's Buffalo D20 pages. Rejected 4b: mixed spellings; a checkpoint question: the rule already answers it; D's parent requirement (withdrawn).
- Q5 5a: `/solutions/<s>/`, `/industries/<i>/` stay; the IA's existing page-or-section decision for a feature is unchanged and a feature page gets `/solutions/<s>-<feature>/`; articles at `/resources/<slug>/` or `/blog/<slug>/`, pillars as hub pages at the same level. Signpost: 3a (functionality kept). Rejected 5b: extends the operator's words to every type prefix and adds root collisions.
- Q6 6a: `/products/<slug>/` for every catalog size; each taxonomy level its own unique slug under `/shop/`; `/collections/` stays for curated sets, `/brands/`, `/guides/`, `/compare/` stay; hierarchy in breadcrumbs and nav; the Hybrid and Hierarchical URL strategies and the addon's `/shop/[category]/[product]` go. Rejected 6b: URL moves on recategorization and duplicate product URLs; 6c root products: category and standard-page collisions (#603).
- Q7 7a: a level is a non-empty path segment, home = 0, at most 2; query, fragment and trailing slash add nothing. Covers the local-business, national-brand and ecommerce IA routes, new URLs written by targeted edits (no whole-site migration) and any route that dispatches arch-create-ia. Satellite, landing-page offers and technical-seo-fix are out. `site-architecture-guide.md`: its example URLs lose `/services/` and it says path depth follows the IA's URL Rule; its click-depth checks, wording and thresholds stay unchanged. Standing dissent (B,D): rewrite its click-depth measurement wording too; A kept it, because changing the measurement can change what the audit reports, which is the operator's (signpost 4a). Rejected 7b: reports ranking URLs on existing sites as defects.
- Q8 8a: a page that replaces a live page keeps its URL; the rule governs new URLs. The IA reads live URLs from the business records; redirect-continuity's inventory exists only after page assembly and is not proof a page is live. When the records name a live site but list no URLs, the IA asks for them at its existing checkpoint (a question, not a block). Kept rows are marked in the IA's decisions so a later targeted edit and any audit leave them. Signpost: 6a and the operator's Buffalo decision. Rejected 8b: moves ranking URLs for no gain.

Binding avoidance mechanisms carried into leaves: pointers instead of copies and one worked example per scope (Q1); the worked example shows the hub row (Q2); the rule names the kept prefixes (Q3); no lexical parent rule (Q4); page-or-section decision untouched (Q5); unique taxonomy slugs (Q6); no threshold or click-depth wording change (Q7); the checkpoint question and kept-row marking (Q8).

Drawing kept with 2a:

```text
2a
/services/          hub page, lists services
/bed-bug-control/   service at root
/commercial/        category hub at root
/commercial/office/ hub child (allowed)
```

## Proofs (charting, free, 2026-11-14, framework 7ec1d6f78d, Bun 1.4.4)

- Context reach: `bun .claude/skills/_shared/scripts/inject-context.ts arch-create-ia <handoff> [--page 2..6]` with the keyword-intent handoff's route set to default, ecommerce, national-brand and targeted. Each route's context carries the `kit/contracts.md` URL Depth Rules heading once. The `location-page-guide.md` 3-level SERVICE-LOCATION line reaches default and targeted. Limits: where the text reaches, not model behavior. Cleanup: scratch handoffs deleted.
- Handoff: `bun .claude/hooks/scripts/validate-handoff.ts arch-create-ia <handoff>` on a default-route LOCAL/PLB handoff with a dated `log_path` printed VALID, exit 0. The undated `log_path` is refused with the expected dated path named. Cleanup: scratch handoff deleted.
- Recording path: `.claude/hooks/tests/fixtures/keyword-intent/meta.json` records one real `claude -p --model claude-opus-5-5 --effort medium` arch-create-ia ecommerce session (2026-11-12, framework 4a304c25fd, USD 1.33). `bun test ./.claude/hooks/tests/keyword-intent.test.ts` gives 14 pass. Its README re-record trigger names `kit/contracts.md`, `kit/quickref.md` and `kit/process-ecommerce.md`. It is the only recording that declares arch-create-ia inputs (search of fixture READMEs and meta.json). Claude Code 2.1.325 on this host. Limits: the launch and replay path only.
- Paid spend visible in committed recordings since 2026-11-12: keyword-intent USD 1.33, three-theme-network USD 0.78.
