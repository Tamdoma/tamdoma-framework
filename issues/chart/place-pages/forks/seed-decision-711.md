# Seed decision #711

## Question

Tamdoma/tamdoma-framework#711: `## Operator decision (Ivan Juras, 2026-11-19)`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (4 edits, last 2026-11-19T00:47:13Z); permission admin; pull time 2026-11-19T01:05:22Z.

## Findings (A, 2026-11-19)

- Reading taken (A's): the Done when's "a check" is the leaf's own fixture proof plus nav-closure; "each parent page" is proven with `child-links` enabled on every parent stem (forks/child-links.md). Other reading: a new product gate, which the decision's "No new check" forbids.
- Non-blocking: the write-content child-page bans and the table-only `child-listing` parse sit on the path; handled in forks/child-links.md.

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

Operator constraint: the child-link section is not hard-coded into every site. It is a process option the operator turns on per project and per case.

Design (O1, smallest):
1. Add one pattern row `child-links` to `arch-create-wireframe/libraries/section-patterns.md`. `service-area-map` means "Coverage area visualization" (`:35`) and is the wrong id. The purpose text carries the heading rule below.
2. The operator enables it per stem with `required_sections: [child-links]`. A split stem (`base_stem`) covers a subset of parent pages. No entry means no section. An operator-added section takes the pattern purpose as its brief (`assemble-wireframes.ts:131`), and `required_topics.child-links` shapes it per project (`kit/contracts.md:278-290`).
3. `carry-wireframe-briefs.ts` writes the links when a route's sections hold `child-links`: every page-plan entry whose `tree_parent` is that route, or the `tree_parent` when the page has no children. They go into `inputs.internal_links`, which is exempt from `CANONICAL_SOURCE_VIOLATION` (`extract-unit-specs.md:250`).
4. The writer renders them as the `child-listing` table (link, one-line description), which the build already parses (`dev-build-astro/scripts/extract-template-family.ts:439-444`).

No new check: the `nav-closure` build gate already fails any indexable built page not reachable from `/` (`canonical-data-sources.md:32`).

Heading rule (in the pattern purpose, keyed on `office_type`):
- The heading names what the children are. Areas: "Bed bug treatment in the towns around Buffalo". Non-area lists: "Pests we treat", "Industries we serve".
- PLB may name the office as the base. Do not say customers come to the office: in field service the technician goes to the customer.
- SAB must not imply a place to visit, e.g. "We also serve customers in these areas".
- A page with no children links its parent under a different heading.

Rejected, O2: a new `child-page-routes--<page-route-slug>` projection fed by the page plan plus a heading binding. It makes a dropped link impossible but touches compositions, the validator (`design-create-compositions/subroutines/finalize/composition-validator.md:301`) and the build.

### Step 3 source: `tree_parent`

The page plan cannot give the child list. By contract, `parent` is always a `gbp_landing_page` route plus an optional lock (`arch-create-ia/kit/contracts.md:278`). So `/cockroaches/alden-ny` has `parent.route: /` (project `page-plan.yaml:643-652`), while the IA tree puts it under `/cockroaches` (`ia/buffalo-exterminators.md:96-99`). The contract already says link parents come from the IA tree (`contracts.md:92`). Read as written, step 3 would give `/cockroaches` and `/bed-bugs` no children.

Simplest fix: arch-create-ia writes `tree_parent: <route>` on every non-root page-plan entry, copied from the tree it already builds, and `check-page-plan` confirms it matches the tree. `parent` keeps its current meaning (link up to the landing page's lock). Step 3 then reads `tree_parent` instead of `parent.route`. A script reads one field, the IA markdown is never parsed, and the two meanings of "parent" stay apart.

Done when: Each parent page in the IA hierarchy ends, just before the footer, with a section linking every child page; children come from the IA page plan; a check confirms every non-nav page has an inbound link from its parent.

seed decision from Tamdoma/tamdoma-framework#711, taken at import on 2026-11-19, not asked, decided by ivanjuras
