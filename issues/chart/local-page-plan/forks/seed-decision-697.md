# Seed decision #697

## Question

Tamdoma/tamdoma-framework#697: `## Operator decision (Ivan Juras, 2026-11-19)`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (2 edits, last 2026-11-19T00:47:04Z); permission admin; pull time 2026-11-19T01:05:22Z.

- Reading 2026-11-19 (A's, D LF2): "keep both regions" is read as keep every candidate, in rank order, because `market.yaml` allows one to three regions. The other reading is exactly two. The leaf does not change between the readings for Buffalo.

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

- Pick the region that covers every office. Among those, pick the one people know and search the most.
- When volume cannot separate them (all null or tied), still pick by coverage and familiarity rather than dropping to no region.
- When no single region covers every office, keep both regions.
- A region whose name contains an office city is not refused just for that, if it covers every office.
- The chosen region is recorded in `phrases.yaml` for the IA hub keyword cells (#696), not only for the homepage.

seed decision from Tamdoma/tamdoma-framework#697, taken at import on 2026-11-19, not asked, decided by ivanjuras
