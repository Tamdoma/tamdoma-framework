# Report: prose-sentence-split

Base: `713182777f99969486c04b98fb63b62845edf1c7` (origin/main)
Head: `9b9a7059c7ccc5a3aba503e63f7f92d8ab7cb91e`

## Changed files

- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  (commit `9b9a7059c`) — `rawPageSentences` rewritten per plan D1-D5: prose
  comes from markdown-it tokens (`html: true`, `linkify: false`), inline
  text inside `paragraph_open` blocks (covers paragraphs and list items
  without markers, blockquotes, nested lists); link/image labels kept,
  autolink labels dropped (the label is the URL target), `code_inline`/
  `html_inline` dropped; each block split with `sentence-splitter`
  (`SentenceSplitterSyntax.Sentence`, `.raw.trim()`). The `<footer>`
  pre-strip is retained — a footer adjacent to a paragraph parses as
  `html_inline` + text children and would leak its text. The period split
  and all other strip regexes are deleted. `pageSentences`,
  `normalizeSentence`, `aboutSentences`, exemptions and repair limits
  unchanged.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`
  (commit `f58395bc6`, `Test-Change:` trailer) — two expectations updated
  (bare URL kept whole per criterion 1; `Third… last bit` is one
  sentence under sentence-splitter), two new cross-site floor tests added
  for criteria 1-3.

## Refresh

`git fetch origin` + `git rebase origin/main`: no move; base and branch
unchanged (`AKROGON_BASE` still 713182777).

## Proofs

All runs through `akrogon run-check`; logs under `implementation/`.

- Criterion 1+2 (list markers, decimals, bare domains whole; true repeat
  still flags): `bun test --isolate
  ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
  on head `9b9a7059c` — 71 pass, 0 fail.
  `check verify-network-tests: 0 implementation/check-verify-network-tests-1793146628805-302472.log`
  Red-first evidence recorded in `plan.md` (the same command on the
  pre-change head quoted `1.`, `2.`, `rivet.`, `example.`, `com, 2026-10-19.`).
- Criterion 3 (emphasis splits; headings, code, footer never sentences;
  identical prose behind different links matches): same green run — the
  new floor test plus the kept `a shared sentence containing different
  links still flags`. Structural-break red recorded in `plan.md`
  (`check c3-structural-break: 1 .../check-c3-structural-break-1793146509295-286069.log`,
  temporary edit reverted).
- checks.cheap (`bun run framework:verify:cheap`): `akrogon verify` on
  committed head `9b9a7059c` — `verify leaf 9b9a7059c7ccc5a3aba503e63f7f92d8ab7cb91e: green`.

Size: all commands seconds; no slow or live run, no model or outside
stage, no recordings.

## Notes

- `bunx tsc --noEmit -p tsconfig.skills.json` shows 4 errors inside
  verify-network.ts and 7 in the test file — all confirmed identical on
  the base file via stash (UpdateIdea `replace_url`, a `{}`→string
  argument, `inputs` null narrowing): pre-existing, not introduced here.
- No doc changes: `cross-site-copy-rule.md`, `quickref.md`,
  `repair-paragraphs.md`, `phases/verify.md` state the repeat/exemption
  rule without describing segmentation (plan D7).
- No known limitations; every criterion verified above.
