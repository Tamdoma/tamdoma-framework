# rule-shape merged notes

Sources: rule-shape-A.md, rule-shape-B.md, rule-shape-D.md (blind). Tags name the slots that wrote the line.

## Q1 Rule home

- (a) one `URL Rule` section in arch-create-ia `kit/contracts.md` (A,B,D): `context-build.ts` `buildContext` injects `kit.contracts` on every route, targeted included; contracts.md already owns a comparable rule (Keyword Ownership) (D). The URL Depth Rules table and the registry "(3-level URL)" notes are replaced, not kept beside it (A,D). Every other IA file and both blueprints point to the section and keep no number or pattern; url-design's `max_depth` input and its two callers' values go (A,B,D). The section also owns the kept-URL rule and the scope exclusions (B). One worked example per scope inside it; other examples use the IA's routes (A,B,D). Downstream skills say "use the IA route as written", never the rule (D). Cost: the home sits inside one skill.
- (b) `_shared/libraries` file rejected: one more file and frontmatter entry for no extra reach (A,B,D).
- Open: does url-design.md survive once the numbers leave? It still holds slug format, uniqueness prose and hub lists (D). A: keep it, fewer changes.

## Q2 `/services/` and category hubs

- (a) `/services/` is a one-segment hub page; main service pages and optional category hubs at root; `category_hub_pages = false` stays the default (A,B,D). Reason: the operator's Buffalo words. Cost: hubs list root pages by explicit relationship, so `has_child_pages` from path descent goes false (build-routes) (A,B,D).
- Sub-question: a main service page does not sit under its category hub (A,B,D). Specialised child pages of a hub that get no town pages may sit at `/<category>/<child>/` (Buffalo's facility pages) (A,B); D allows it only when a business record asks, with hyphen town pages for that service.
- (b) rejected: removes a hub with a function (A,B,D).

## Q3 Geo prefixes

- (a) keep `/locations/<city>/`, `/service-areas/<area>/`; a geo prefix a business record defines (Buffalo's `/near/`) is kept, without naming `/near/` as a framework pattern (B,D; A named `/near/`).
- (b) rejected: moves compliant URLs and adds root collisions (A,B,D).

## Q4 Combo spelling and parent

- Default `/<service>/<town>/`; the hyphen form only when a business record picks it (A,B,D).
- Parent page: differs.
  - No lexical parent requirement: a new town page whose service keeps an old `/services/<service>/` URL still uses `/<service>/<town>/`, the breadcrumb parent coming from the IA, never from truncating the URL (A,B; the operator's four approved Buffalo pages, D20). New main services normally exist at root anyway (A,B).
  - Parent must exist for every new `/<service>/<town>/`; otherwise the hyphen form (D). D asks the operator one line (U3).
- Rejected (b) mixed forms per site, (c) a checkpoint question the rule answers (A,B,D).

## Q5 National

- (a) keep `/solutions/<s>/`, `/industries/<i>/`, articles at `/resources/<slug>/` or `/blog/<slug>/` with pillars at the same level (A,B,D). Reason: the operator named only `/services/`; type prefixes keep the root small.
- Features: differs. A feature is a section by default, a page `/solutions/<s>-<feature>/` when it has its own query (A,D); a feature that is a page stays a page with a flattened slug, page versus section staying the IA's existing intent decision, so no function is lost to the cap (B).
- (b) rejected (A,B,D). D asks whether "no `/services/` prefix" extends to `/solutions/` (U1).

## Q6 E-commerce

- (a) `/products/<slug>/` for every catalog size; each taxonomy level its own unique slug under `/shop/`; hierarchy in breadcrumbs and nav; Hybrid and Hierarchical strategies and the addon's `/shop/[category]/[product]` go (A,B,D). `/collections/`, `/brands/`, `/guides/`, `/compare/` stay (B,D); the rule says which of `/shop/` and `/collections/` is taxonomy and which is curated (D).
- (b), (c) rejected (A,B,D).

## Q7 Count and scope

- (a) non-empty path segments, home = 0, at most 2; query, fragment and trailing slash add nothing (A,B,D). Covers the three buildout blueprints' IA routes, new URLs from targeted edits (no whole-site migration), and any route that dispatches arch-create-ia (B,D). Satellite, offers and technical-seo-fix out (A,B,D).
- `site-architecture-guide.md`: differs. Leave it (existing-site audit, flags 5+, rule-built sites pass) (A); separate click depth from path depth and stop counting home as level 1 (B,D).
- (b) rejected (A,B,D).

## Q8 Existing URLs on a rebuild

- (a) a page that replaces a live page keeps its URL; the rule governs new URLs (A,B,D). Source: the business records; redirect-continuity's inventory exists only after page assembly (A,D: blueprint `extension_points`), so it is a fallback at most (D) and an inventory entry is not proof a page is live (B). No new crawl (B). The IA asks at its existing checkpoint when the records name a live site but list no URLs (A,D). Kept rows are marked in the IA's decisions so a later targeted edit and the audit do not treat them as violations (B,D).
- (b) rejected (A,B,D).
- Open: who writes the existing-URL record before the IA (D, U2).

## Pitfalls

- Drift into copies: one section, pointers, one worked example per scope (A,B,D).
- Root collisions (category versus service, offers, hubs): the IA uniqueness step over the whole route set (A,B,D); checks are fork blocks.
- "Count forward slashes" over-counts a trailing slash (D): blocks fork.
- An agent reads "nothing under `/services/`" as "delete the hub" (D): the worked example shows the hub row.
- Dummy parent pages to satisfy a URL inference (B): no lexical parent rule.

## Points where slots differ

1. Q4 parent requirement (A,B no; D yes).
2. Q5 feature default (A,D section; B keep the existing page-or-section decision).
3. Q7 site-architecture-guide (A leave; B,D separate click depth).
4. Q2 specialised hub children (A,B allowed; D by record only).
