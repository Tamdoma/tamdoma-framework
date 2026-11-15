# Design: url-rule

## Binding decisions, verbatim

### rule-shape (issues/chart/website-url-rule/forks/rule-shape.md, Taken)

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

### build-routes Q4, the part this leaf owns (forks/build-routes.md, Taken)

- arch-create-ia templates and `output/site-tree-diagram.md` go to the rule-shape leaf, which nests root services under the hub row (Q3 depends on it).
- Copyable format fields keep concrete root slugs (`/bed-bugs`) and the hub at `/services`; no file outside arch-create-ia `kit/contracts.md` gains rule prose.

### blocks Q2, the part this leaf owns (forks/blocks.md, Taken)

- Q2 (a): no N4 item, no new IA refusal. The rule leaf rewrites arch-create-ia `kit/quickref.md` "Run uniqueness check before finalizing" and `url-design.md` URL Uniqueness's JS block to say what the agent does: each route appears once in the tree.
- W1 (the audit pack `test-audit-deliverable/libraries/rules/architecture.md` URL Depth) waits on the N4 late item and belongs to leaf block-changes in this chart's second issue. This leaf leaves that file alone. The URL Rule shows one way to write a kept-URL decision as an example, never a required spelling (blocks W1 Taken, B rebuttal R4).

### A's readings at leaf drafting (2026-11-14, autopilot)

- UR-1: `_shared/libraries/r1-r7-execution-method.md` line 164 restates the old depth rule ("Local 2 levels (SERVICE-LOCATION / SERVICE-AREA-COMBO may reach 3) ..."). It is read by test-audit-journey-strategy, not by the IA writer. Q1's "downstream skills ... never restate the rule" covers it, so it becomes a pointer to the URL Rule. Its line 82 ("site depth mostly within 4 levels") is click depth for the journey audit and stays, as in Q7.
- UR-2: the local worked example and the PLB and SAB templates show the hub row `/services` with root service rows nested under it in the tree. build-routes derives `has_child_pages` from that nesting.
- UR-3: the IA keeps its route spelling under the kit URL policy (slash-free `fileUrl` form, set by closed leaf website-final-hrefs). The URL Rule's count ignores a trailing slash (Q7), so it does not change route spelling.

### Corrections after leaf review (A under full autopilot, 2026-11-14, slots/leaf-review-merged.md)

- LR-1: blocked by build-routes. LR-3: criteria state observable results; tests sit in this design. LR-4: criterion 2 lists the exact forbidden forms; the pointer clause is reviewed. LR-8: the schema template and schema-spine re-records belong to leaf schema-route-examples. LR-10: three sessions cover local, national and the e-commerce re-record, with no retry. LR-13: `site-architecture-guide.md` loads on `planning-national` only.

### Session signposts that bind this leaf (issues/chart/form-delivery/forks/signposts.md, Taken, A's picks under full autopilot; copy in forks/signposts.md)

- 3a: replace a fragile or duplicated part with one simpler part that does the same job. A doc, test or check that encodes the defect changes with the fix.
- 4a: fix the producer. Every change to what blocks is the operator's. This leaf adds no blocking check and changes no audit pass rule.
- 5a: model behavior is proven by a real run recorded once and replayed. Each paid run is named before it runs and has a run limit.
- 6a: fix forward. No built or live site migrates.
- 7a: for an internal fact, one named record wins and every other place derives from it.
- N1: paid proofs run `claude -p --model claude-opus-5-5 --effort medium`, inside the session's USD 15 cap.
- N6: fixtures are synthetic or anonymized. No client name or domain is committed.

### Exclusions

- test-audit-deliverable `libraries/rules/architecture.md` (W1, leaf block-changes).
- The technical-SEO schema template and the schema-spine re-records (leaf schema-route-examples, second issue).
- dev-build-astro, write-content, design-create-compositions and the technical-SEO schema template (leaf build-routes). `has_child_pages` (leaf build-routes).
- EmDash conversion (leaf emdash-routes).
- Satellite (`arch-differentiate-satellite-anatomy/url-rules.md`, `generate-sitemap.ts`) and landing-page offers (`offer-routes.ts`) keep their own rules (CHART.md Off route).
- Built or live sites, consumer repos, fixtures other than the two recordings, and proof-harness seed routes stay unchanged (CHART.md Off route).
- `routeParent` and `sibling_heroes` (chart rewrite-sibling-check).
- No IA refusal or check script is added (blocks Q2).

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:

- Criteria 1 to 4 are instruction text. Criterion 2's forbidden forms are literal, so one bun test under `.claude/hooks/tests/` walks the owned folders and refuses exactly the forms it lists, never a bare level number (click, taxonomy and content depth stay). It builds its file set by walking, never from a hand-copied list. The pointer clause and criteria 1, 3 and 4 are judged by reading the diff against the base. The precedent is `keyword-intent.test.ts` criterion 3. (leaf review B F4, C 4, D 4)
- Criteria 5 to 7 are model behavior, which no smaller test shows. Each runs as one real `claude -p` arch-create-ia session in the leaf's own scratch consumer under `.temp/`. The steps follow `.claude/hooks/tests/fixtures/keyword-intent/README.md` Capture: archive HEAD, remove the expectations, seed `.spec`, run the free checks, launch. The output is committed as a fixture with `meta.json`, `handoff.json`, `result.json`, the child transcript and the output files. A replay test checks it offline. Recordings are never hand-patched. The new local fixture gets its own README with capture steps and a re-record trigger naming the files the default route loads. That README is test input, not machinery.
- The re-record in criterion 7 is required. The keyword-intent README trigger names `kit/contracts.md`, `kit/quickref.md` and `kit/process-ecommerce.md`, which this leaf changes. The recording already predates commit 61ddac07be (2026-11-12, route spelling in IA templates), so the re-record also brings it to the current head.
- The national recording (criterion 6) covers the route with the largest change: 3 to 4 levels down to 2, and feature pages at `/solutions/<s>-<feature>`. Its business record is synthetic and names solutions with features and a resource hub (leaf review C 3, D 3).
- The new local fixture's business records are synthetic (N6). They list live URLs with one 3-segment `/services/<service>/<town>` and one `/locations/<city>`, and they add services that have no live page, so one run shows the kept rule, root services, the hub and a nested town page.
- New behavior shows one deliberate break: the leaf restores one old depth line in a scanned file once and sees the criterion 2 test fail.
- No other recording pins the arch-create-ia files (searched 2026-11-14: only `keyword-intent` declares arch-create-ia inputs). The schema-spine producer recordings load `site-architecture-guide.md`, but their re-record trigger names only the kit template, the planning subroutines, `schema-graph-rendering.md` and the `schema_facts` shape. Criterion 3 changes example URLs only, and their fixture IAs supply every route. They stay valid.

## Leaf architecture

Owned surfaces:

- `.claude/skills/arch-create-ia/kit/contracts.md`: the `URL Rule` section, registry notes.
- `.claude/skills/arch-create-ia/kit/`: `process-local.md`, `process-national.md`, `process-ecommerce.md`, `process-ecommerce-addon.md`, `quickref.md`, the five `architecture-template-*.md`.
- `.claude/skills/arch-create-ia/subroutines/`: `structure/url-design.md`, `mapping/plb-locations.md`, `mapping/sab-service-areas.md`, `mapping/solution-hierarchy.md`, `mapping/content-hub.md`, `mapping/product-catalog.md`, `detection/ecommerce-model.md`, `output/site-tree-diagram.md`, `targeted/apply-change.md` where it restates a depth.
- `.claude/skills/arch-create-ia/libraries/`: `location-page-guide.md`, `ecommerce-ia-guide.md`, `content-hub-guide.md` (URL strategy lines only), any other library line found by the criterion 2 test.
- `.claude/skills/arch-create-ia/SKILL.md` line 291 ("URL depth rules" becomes "URL Rule") and the `structure/url-design` row text.
- `.claude/workspaces/website/blueprints/national-brand-website.md` ("Deeper URL hierarchy (3-4 levels vs 2-3)") and `ecommerce-website.md` ("URL hierarchy (max 3-5 levels for deep catalog)", "Deeper URL hierarchy (3-5 levels ...)"). The local-business blueprint has no such line.
- `.claude/skills/_shared/libraries/r1-r7-execution-method.md` line 164 (UR-1).
- `.claude/skills/test-audit-technical-seo/libraries/site-architecture-guide.md` example URLs and one pointer line.
- Tests and fixtures: one new test file under `.claude/hooks/tests/` for criterion 2 and the replay checks of criteria 5 and 6, new local and national recording folders under `.claude/hooks/tests/fixtures/`, and the re-recorded `.claude/hooks/tests/fixtures/keyword-intent/` with the criterion 7 route check added to `keyword-intent.test.ts`.

State the change alters, and who relies on it:

- IA route shape. Downstream consumers read IA routes as written: `map-unit-types.ts` (`classify`, unit ids from the last segment), `family-membership.ts`, `check-keyword-duplicates.ts`, page-map, sitemap and href gate. Map M3 found that none checks depth or prefix, and B probed root services through `mapRows` with unique ids.
- This leaf is blocked by build-routes (leaf review LR-1). Without it, an IA with root services builds members at `/<collection>/<slug>` and stops at the href gate. Its `/services` hub would also get `has_child_pages: false` under URL descent, where today a `/services/` hub over `/services/<x>` gets true, so the hub would lose its Overview section. build-routes alone serves today's IA shape, so it lands first.

Interfaces (literal):

- The section heading is `URL Rule` in `kit/contracts.md`. Pointers name it as "the URL Rule in arch-create-ia `kit/contracts.md`".
- The count: non-empty path segments, home = 0, at most 2. Query, fragment and trailing slash add nothing.
