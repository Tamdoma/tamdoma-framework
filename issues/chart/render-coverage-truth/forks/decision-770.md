# Seed decision #770: render-paragraph-coverage reports RENDER_DATA_UNCLASSIFIED content on every indexable SECO

## Question

Tamdoma/tamdoma-framework#770, `## Operator decision (Ivan Juras, 2026-11-20)`

## Findings

Account check 2026-11-20, pull start 2026-11-20T18:17:13Z:
- author CastrumS: `permission` write; body editors CastrumS (write), ivanjuras (admin); `lastEditedAt` 2026-11-20T13:46:54Z; `userContentEdits.totalCount` at most 2, every edit before the pull start.
- Commands: `gh api graphql -f query='query{repository(owner:"Tamdoma",name:"tamdoma-framework"){issue(number:770){author{login} lastEditedAt userContentEdits(first:50){totalCount nodes{editor{login} editedAt}}}}}'`, then `gh api repos/Tamdoma/tamdoma-framework/collaborators/<login>/permission --jq .permission` per login.

## Taken

## Operator decision (Ivan Juras, 2026-11-20)

Applied and verified on Tamdoma/buffalo-exterminators (local-business-website), after consulting AGY Neon and Claude Fable 5.2 high:

- D1. A root `content` string is copy: `classifyLeaf` in `render-paragraph-coverage/scripts/lib/data-extractor.ts` returns `copy` for `scope.path === 'content'`, after the page-envelope check. This is the secondary `{meta, content}` body that content-extraction prescribes. INDEX.md Copy Projection says so.
- D2. The markdown in that prose (numbered lists, quotes, split elements) is handled by the matcher rules recorded on Tamdoma/tamdoma-framework#771.

Verification (Buffalo Exterminators): /privacy, /terms and the other `{meta, content}` pages report 0 unclassified. Render-verify handoff 9733ff29: 0 unclassified and 0 missing on 134 routes. Fixture `pass-render-shape-normalization` carries a `{meta, content}` page that fails without D1 and passes with it. `hooks:verify` exit 0 (5499 pass, 0 fail).

seed decision from Tamdoma/tamdoma-framework#770, taken at import on 2026-11-20, not asked, decided by ivanjuras
