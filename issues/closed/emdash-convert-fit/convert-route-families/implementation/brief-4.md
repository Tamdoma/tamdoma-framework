# Brief U4: convert.md doc update (leaf convert-route-families)

## 1. Goal

Update `.claude/skills/dev-build-emdash/subroutines/convert.md` so it describes the route-family classification and every new finding's fix (plan decision D10, criterion 9). Worktree: `/home/ivan/.akrogon/worktrees/framework/convert-route-families-u4`.

## 2. Numbered acceptance criteria

1. The finding table gains one row each for: `SSR_FAMILY_TEMPLATED`, `STATIC_FAMILY_NO_TEMPLATE`, `TEMPLATE_NO_ROUTE`, `ROUTE_OVERWRITES_SSR`, `OFFER_URL_TAKEN`, `KEPT_ROUTE_IMPORT_DROPPED` — same three-column shape as existing rows.
2. The doc states that write-profile's staging also refuses (`SSR_WRITE_REFUSED`) any write over an existing `src/pages/**` file whose `prerender` is `false` or unreadable, as a backstop.
3. A short paragraph describes how families are classified: a `src/pages/<family>/[slug].astro` whose frontmatter has `export const prerender = false` (or is unreadable) is kept SSR; a static `[slug]` family with a template composition (`templateType` equal to the family) becomes a collection; `products`/`categories` stay static storefront families; the same classification feeds write-profile, build-seed, fill-local and export.
4. No other section of the doc changes; existing rows stay verbatim.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/subroutines/convert.md`
- The leaf design at `issues/open/emdash-convert-fit/convert-route-families/design.md` (brief/design live in the registered checkout, not the worktree — read `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-convert-fit/convert-route-families/brief.md` for criteria 1-9 wording)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: `subroutines/convert.md` only. Insert the classification paragraph near the fit-check paragraph after step 1's intro, and append the six rows to the finding table. Suggested row text (tighten to match the doc's voice):

- `SSR_FAMILY_TEMPLATED` | a `src/pages/<family>/[slug].astro` is SSR (`prerender = false` or unreadable) while a `templates/<family>.json` template exists | set the route static or drop the template; a templated family must convert as a collection
- `STATIC_FAMILY_NO_TEMPLATE` | a static `[slug]` family outside products/categories has no template composition | add `templates/<family>.json` or remove the route family
- `TEMPLATE_NO_ROUTE` | a template composition has no matching `src/pages/<family>/[slug].astro` | add the route family or remove the template
- `ROUTE_OVERWRITES_SSR` | a route the converter writes (index, 404, sitemap, root or family `[slug]`, offer routes) would replace a site-owned SSR file | remove `prerender = false` from that file or keep the site static
- `OFFER_URL_TAKEN` | the offer slug equals an existing page file or route directory | rename the offer or remove the colliding page (fires only when `--offer-slug` is passed)
- `KEPT_ROUTE_IMPORT_DROPPED` | a kept static route imports a file conversion replaces and is not rewritten or is missing from `.page-map.json` | give the route a `<BaseLayout title=...>` shape and a `.page-map.json` row, or remove the import

Landing first: nothing (U1 lands in parallel; the codes above are locked).

## 5. Do-not, reasons and exceptions

- Do not touch any `.ts` file or test; a wording clash with the brief's criteria returns a mismatch with the quoted criterion.
- Do not restructure the doc or rewrite existing rows.
- Restating: doc-only unit; any scope beyond convert.md needs a mismatch return.

## 6. Ordered steps

1. Read the doc and the leaf brief criteria.
2. Add the classification paragraph + six rows + the `SSR_WRITE_REFUSED` sentence.
3. Verify: `grep -c` each code in the file (each appears at least once).
4. Commit only `subroutines/convert.md`.

Advisory: 1 file, under 8 turns.

## 7. Commands

- `grep -E 'SSR_FAMILY_TEMPLATED|STATIC_FAMILY_NO_TEMPLATE|TEMPLATE_NO_ROUTE|ROUTE_OVERWRITES_SSR|OFFER_URL_TAKEN|KEPT_ROUTE_IMPORT_DROPPED|SSR_WRITE_REFUSED|prerender' .claude/skills/dev-build-emdash/subroutines/convert.md`

## 8. Done-when, evidence and report

Doc shows all six rows and the classification paragraph; commit id returned. Fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
