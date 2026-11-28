# Seed decision #938: meta-mapping.md has no targeted change path: a business-record decision left 33 "guarantee

## Question

Tamdoma/tamdoma-framework#938, heading: `## Operator decision (Ivan Juras, 2026-11-27)`

## Findings

Pull start 2026-11-28T15:24:18Z. `gh api graphql` issue 938: author ivanjuras, lastEditedAt 2026-11-28T09:10:49Z (before pull), userContentEdits totalCount 2 (CastrumS 2026-11-28T09:10:49Z, ivanjuras 2026-11-27T15:49:54Z). Permissions via `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission`: ivanjuras admin, CastrumS write. Caller ivanjuras (admin). Counts. The section below the lock (`## Background from a second project (proposed, not decided; Rudolf Novak, 2026-11-28)`) is not locked; it is intake.

## Taken

## Operator decision (Ivan Juras, 2026-11-27)

- For this walk, fix only the 9 writer page frontmatter descriptions that still say "guaranteed" (cheshire, darien, brookfield, greenwich, plymouth, wallingford, ant-control, rodent-control, home-protection-plan). Leave `meta-mapping.md` untouched. Do not regenerate the SEO plan.
- The framework needs a step that can fix single meta rows: a targeted meta change path that edits named rows in `meta-mapping.md` without regenerating the whole plan.

Not in scope: regenerating all titles and descriptions to remove one claim.


seed decision from Tamdoma/tamdoma-framework#938, taken at import on 2026-11-28, not asked, decided by ivanjuras
