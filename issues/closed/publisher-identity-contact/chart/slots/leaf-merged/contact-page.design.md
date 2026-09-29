# Design: contact-page

## Binding decisions, verbatim

### Contact route (framework chart publisher-identity-contact, operator 2026-09-28)
- Operator: "We can have a contact page, but the form should lead to nowhere. I don't want any spam. The forms are sendable, but the actual form content isn't sent anywhere. They do redirect to the thank you page after they're filled out."
- Operator: "qu - o1"
- QU-O1: every site type has a contact page with a renderer-owned form that submits to that site's own thank-you page. Fields carry no name, so nothing is sent. No Formspark, no keys, no inbox. The (field profile, layout) pair is allocated per site without replacement, read-only peers reserved first. The footer links the contact page on every page and every variant. Contact anatomy drops NAP, hours and map unless real business facts exist, and copy follows the QQ-O1 identity.
- Challenge recorded: readers who send correction, removal or privacy requests get silence. The operator kept O1.

### Excluded decisions
- QQ-O1 (editorial identity) belongs to `editorial-identity`. Contact copy reads it from the brief once that leaf lands.

## Merge notes
- (both) Renderer-owned form, footer link on every page, contact anatomy without invented NAP.
- (C) The variant pair excludes the route, which is already unique through the slug pool.
- Formspark, Botpoison, form provisioning and delivery tests from the blind round are dropped by QU-O1.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Never mock auth: nothing here authenticates.
- Secrets: none.
- No vanity tests: criterion 8 runs the real planner, sitemap, renderer and build.
- Negative and edge cases: criteria 1, 5 and 8.
- End to end: criterion 8's command and saved run output are the artifact.

## Leaf architecture

Owned surfaces:
- `arch-differentiate-satellite-anatomy`: `page-mix-tables.json`, `parent-child-rules.json`, `generate-sitemap.ts`, `data/sitemap.schema.json`.
- `arch-discover-providers`: contact research instructions and the `build-pools.ts` contact sizing rule (B).
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts`: the `thank_you` kind (B).
- `write-satellite-content`: `page-kind-contact.md`, new `page-kind-thank-you.md` and its dispatch, `content-weaver-contract.ts` canonical kinds, `data/page-frontmatter.schema.json`, `prepare-briefs.ts` and `data/page-brief.schema.json` for the contact pair (B).
- The fixture network's contact pool (framework holds only `slug-pools/hvac/contact/default.json`).
- `arch-discover-page-schema`: `mapping.json`, contact templates for the three editorial site types and a thank_you template for every site type (both).
- `arch-plan-satellite-network`: contact slug and variant pair allocation.
- `dev-render-satellite`: contact form and thank-you page modules, footer link, new frozen renderer version.

Dependencies: blocked by `editorial-identity`, because QU-O1 binds contact copy to the identity (B).

Held (C) R5: C wanted this blocked by `client-link-footprint/one-client-link`, which also rewrites `footerModule` and freezes a renderer version. Not taken: overlapping files are integration work, not a dependency (B). Whichever lands second rebases onto the other's frozen version and footer.

Scope: newly planned networks. Existing update plans keep their sitemaps (`network-plan.ts:360-373`) and recorded renderer versions (`render-sites.ts:148-155`) until a separate migration is settled (B).

Exclusions:
- No form provider, inbox, API key or spam service.
- partner_business keeps its existing contact page anatomy when real business facts exist.
