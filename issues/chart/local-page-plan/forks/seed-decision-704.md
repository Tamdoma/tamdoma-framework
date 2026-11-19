# Seed decision #704

## Question

Tamdoma/tamdoma-framework#704: `## Operator decision (Ivan Juras, 2026-11-19)`

## Findings

- Check: `gh api graphql` issue author/lastEditedAt/userContentEdits(first:50) and `gh api repos/Tamdoma/tamdoma-framework/collaborators/ivanjuras/permission --jq .permission`, run 2026-11-19.
- Author ivanjuras; editors ivanjuras (2 edits, last 2026-11-19T00:47:06Z); permission admin; pull time 2026-11-19T01:05:22Z.

- Finding 2026-11-19 (B map F3, A verified Buffalo IA Decisions): the Buffalo IA also puts each Buffalo service page on `/<service>` (operator client-spec review 2026-11-18), so 12 routes holding `service/<s>` + `city/buffalo/<s>` stay MERGE_REFUSED after this decision lands. Accepting them clashes with seed decision #696 (`/<service>` = main keyword + market region; office service page = main keyword + location), which would put two keywords on one URL. Kept as written; the Buffalo service merges are the operator's call at the Buffalo IA rerun (forks/multi-office-home.md point 3).

## Taken

## Operator decision (Ivan Juras, 2026-11-19)

On this site `/` is the Buffalo office landing page, and there is no separate `/locations/buffalo-ny`. Navigation lists `/` as the Buffalo location.

On a multi-office site, `/` can be the landing page of one office, when that office's live landing URL is `/` or the operator records the decision (for example in `goals/homepage-*.md`). The other offices keep `/locations/<office>`. The check accepts `home` plus exactly one `city/*` page on `/`.

seed decision from Tamdoma/tamdoma-framework#704, taken at import on 2026-11-19, not asked, decided by ivanjuras
