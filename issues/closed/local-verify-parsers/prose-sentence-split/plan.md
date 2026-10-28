# Plan: prose-sentence-split

Chart pick (verify-parsers.md `## Taken`, Q4 4a): `rawPageSentences` takes prose
from markdown-it tokens and splits each block with installed
`sentence-splitter`; the period split and the strip regexes it replaces are
deleted. `pageSentences`, `normalizeSentence`, exemptions and repair limits
unchanged.

## Decisions

- D1. `rawPageSentences` keeps only its `<footer>...</footer>` pre-strip, then
  parses the body with `new MarkdownIt({ html: true, linkify: false })` local to
  verify-network.ts.
  - `html: true` so any inline HTML tokenizes as `html_inline`/`html_block` and
    drops; `html: false` (the options assemble-page.ts uses at :523) would parse
    `<footer>`/`<br>` as literal prose text.
  - `linkify: false` (same as assemble-page) so bare URLs/domains stay plain
    `text` prose; criterion 1 compares them whole.
  - The `<footer>` regex stays because a `<footer>` line adjacent to a
    paragraph parses as `html_inline` + text children, which would leak the
    footer's inner text as a sentence; criterion 3 says footer text is never a
    sentence. It is not one of the regexes markdown-it replaces.
- D2. Prose = every `inline` token whose containing open token is
  `paragraph_open`. This covers tight and loose list items without markers
  (their paragraphs are `hidden`), top-level paragraphs, blockquote prose, and
  nested lists. `heading_open`, `th_open`/`td_open`, and every other block's
  inline is skipped; `fence`, `code_block`, `html_block`, `hr`, reference
  definitions and frontmatter (already removed by `parseMarkdownDocument`'s
  `.body`) never reach an inline token at all.
- D3. Per `inline` token, flatten `children` to text: keep `text`; `softbreak`
  and `hardbreak` become spaces; drop `code_inline`, `html_inline`; keep image
  `children` (alt text reads as prose, matching the old regex); for `link_open`
  with `markup === 'autolink'` or `'linkify'` drop its children (the label is
  the URL target itself — "URL targets dropped"); authored `[label](target)` and
  `[label][ref]` keep children (the label). Bare `https?://` and `www.` text
  stays as prose.
- D4. Each collected block splits via `split(text)` from `sentence-splitter`
  (v4.4.1, already a direct dependency; import shape as in
  `_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts`),
  filtering `node.type === SentenceSplitterSyntax.Sentence`, `.raw.trim()`,
  dropping empties. Sentences carry terminal punctuation exactly as today, so
  `pageSentences` (strips terminal marks), `normalizeSentence`, the exemption
  set and `checkCopyRepairLimit` are untouched.
- D5. Deleted from `rawPageSentences`: the fence/heading/inline-link/
  reference-link/ref-definition/autolink/bare-URL regexes and the
  `(?<=[.!?…])` split. No other function changes. No new exports;
  `aboutSentences`/`pageSentences`/`normalizeSentence` signatures unchanged.
- D6. Two existing unit-test expectations are updated because the locked
  behavior supersedes them (design "Open for the plan", false expectations):
  - `First... Third… last bit` — sentence-splitter keeps `Third… last bit` as
    one sentence (probed on v4.4.1); the old `.`/`…` split made two.
  - `Notes at https://www.cabq.gov/water/ help.` — a bare URL is prose now,
    compared whole per criterion 1; it is no longer stripped. Kept unchanged:
    link label kept/target dropped, autolink dropped (via D3), reference link
    text kept, image alt kept, footer dropped, `normalizeSentence` assertions.
- D7. No writer-instruction change. `shared/cross-site-copy-rule.md`,
  `kit/quickref.md`, `repair-paragraphs.md` and `phases/verify.md` state the
  verbatim-repeat and exemption rules without describing how sentences are
  counted; under the shared-rule clause they stay correct as written.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` —
  `rawPageSentences` (~line 1000), `pageSentences`, `collectPageCopy`,
  `repeatFindings`, `checkCopyRepairLimit`.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` —
  fixture builders (`writePage`, `writeEvidence`, `writeWeaveManifest`,
  `writeLinkPlan`, `runVerify`, `readRepairs`), existing cross-site repeat
  tests (~lines 1996-2200), sentence-helper tests (~lines 1867-1896).
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts`
  — the installed sentence-splitter usage (rejected for reuse; import reference).
- `issues/chart/local-verify-parsers/forks/verify-parsers.md` — Q4 findings and
  Taken 4a.

## Interfaces

- `import MarkdownIt from 'markdown-it'` and
  `import { SentenceSplitterSyntax, split } from 'sentence-splitter'`
  (types `Token`, `TxtSentenceNode` from the same packages).
- `rawPageSentences(body: string): string[]` — signature and return shape
  unchanged.

## Waves

- Wave 1 (single unit — serial-solo, A implements):
  - `verify-network.ts`: rewrite `rawPageSentences` per D1-D5.
  - `verify-network.test.ts`: the test updates and two new tests already
    committed on this branch (see Proof).
  - No shared test resource; the unit owns both paths.

## Criterion proofs

All proofs run in this worktree via
`bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
(runner exists at base; the only added machinery is two test cases inside an
existing file — none). Size: seconds. Rerun trigger: any change to
verify-network.ts or the test file. No model or outside stage; nothing recorded.

### Criterion 1 — list markers, decimals, bare domains never become sentences

Proof: test `cross-site repeat: list markers, decimals and bare domains
compare whole, a true repeat still flags` runs the real verify boundary
(`runVerify` → `verifyMain` → `repeatFindings` → collected `repairs.json`)
over two affected sites whose bodies hold a numbered list, `4.9 rating across
71 reviews`, `(www.rivet.example)` and `Source: www.example.com, 2026-10-19.`,
and asserts every quoted `cross_site_sentence_repeat` sentence is one of the
three whole authored sentences — no `1.`/`4.`/`rivet.`/`com).` fragment.
Observation: collected findings before (old split emits 9 fragment items) and
after (3 whole-sentence items). Product failure caught: #428's unfixable
repair flood.

Red-first: run against the current head — the test fails quoting `["1.","2.",
"Write the answers down.","It ranks ahead of Rivet (www.","rivet.","example)
today.","Source: www.","example.","com, 2026-10-19."]` — the exact #428
fragments (`check planned-tests-red: 1` log beside this file). Deliberate
break = the pre-existing period split itself.

Checked conditions (values traced from where made to last use):
- Condition: a list marker never becomes a sentence. Reachable break: marker
  text reaching the splitter. Case: the same test — `quoted` asserts
  `not.toMatch(/^\d+\.?$/)` per sentence and the expected list is exactly the
  three whole sentences. Red evidence: run above (emitted `1.`, `2.`).
- Condition: a decimal like `4.9` never fragments. Case: `Google shows a 4.9
  rating across 71 reviews.` sits inside a numbered item; `quoted` equality
  forbids `4.`/`9 rating...` fragments; unit case `aboutSentences('Google
  shows a 4.9 rating across 71 reviews.')` pins the splitter output whole.
  Red evidence: run above (boundary) — the unit case passes under both splits
  only because the old regex kept `4.9` adjacent text intact; the boundary
  case carries the real proof.
- Condition: a bare domain never fragments. Cases: `(www.rivet.example)` and
  `Source: www.example.com, 2026-10-19.` assert whole-sentence quoting; the
  unit update `Notes at https://www.cabq.gov/water/ help.` pins
  keeps-whole. Red evidence: run above (`rivet.`, `com, 2026-10-19.` quoted).
- Condition: sentences holding them are compared whole. Case: `quoted` is an
  exact `toEqual` over the authored sentence list; any shorter piece or merged
  piece fails. Red evidence: run above (9 fragments vs 3 sentences).

### Criterion 2 — a real repeated short sentence still flags

Proof: same Criterion-1 test — `Write the answers down.` appears verbatim on
both sites and is asserted present in `quoted` on both repairs, naming the
other site (`item.includes(other)`). Observation: finding present on the real
emitted repair unit. Existing cover:
`cross-site repeat: identical About sentences...` and
`non-About authored repeat...` also prove the flag path survives.
Red evidence: run above — the sentence flags correctly under both splits, so
this case proves the flag, not the fix; the whole-suite red shows the test
reaches the assertion.

### Criterion 3 — emphasis splits; headings, code, footer are never sentences; link targets do not matter

Proof: test `cross-site repeat: emphasis splits, headings, code and footer are
never sentences` — site-1 writes `**Bring the list.** Write the answers
down.`, site-3 the un-emphasized identical prose; both sites share an `##`
heading, a code fence and a `<footer>` line. Asserts `quoted` on each site is
exactly `['Bring the list.', 'Write the answers down.']`: two sentences after
emphasis, emphasis marks stripped for the repeat match, and no
heading/fence/footer fragment quoted. Identical-prose-different-targets is
covered by the existing `a shared sentence containing different links still
flags` test (kept).
Red evidence: run above — under the old code the test fails quoting
`"**Bring the list."`/`"** Write the answers down."` (raw markdown reaches the
detail string); under the deliberate break (heading/fence strips removed) the
same assertion fails on leaked structural text — shown during plan capture
below. Deliberate-break note: the break is the pre-change implementation's own
output shape, which is exactly what D1-D4 replace.

Checked conditions:
- Condition: headings, code fences and footer text never become sentences.
  Case: shared `## Gather the pieces.`, `shared code line.`, `Same footer on
  both sites.` on two sites; `quoted` exact-equality fails the moment any
  structural text is emitted as a cross-site sentence. Red: shown by the
  temporary break run recorded under "Red capture" below. Note: a leaked
  heading that equals a markdown heading is additionally exempt-matched by
  `collectPageCopy`'s marks (exemptions unchanged), so the fence and footer
  rows carry the observable red.
- Condition: inline emphasis yields two sentences. Case: `**Bring the list.**
  Write the answers down.` asserts two quoted sentences, not one merged.
- Condition: identical prose behind different link targets still matches.
  Case: existing test `a shared sentence containing different links still
  flags` (two about pages, same prose, `https://one.example` vs
  `https://two.example`) — kept green cover; the link-label/target rule in D3
  preserves it.

## Red capture

- `akrogon run-check --name "planned-tests-red" -- bun test --isolate
  ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
  → exit 1, log `implementation/check-planned-tests-red-1793146424620-253474.log`:
  4 failures — the two updated unit expectations, the Criterion-1 boundary
  test (9 fragment sentences quoted: `1.`, `2.`, `rivet.`, `example.`,
  `com, 2026-10-19.`), the Criterion-3 boundary test (raw `**` quoted). All
  other 67 tests pass.
- `akrogon run-check --name "c3-structural-break" -- bun test --isolate -t
  "emphasis splits, headings, code and footer" ./.claude/skills/
  write-satellite-content/test/verify-network.test.ts`
  → exit 1, log `implementation/check-c3-structural-break-1793146509295-286069.log`:
  temporary edit removed the heading/fence/footer strips of the current
  implementation; the run quoted `"```\nshared code line."`,
  `"```\n\n<footer>Same footer on both sites."` and `"</footer>"` as
  cross-site sentences — the structural-violation red for Criterion 3. Edit
  reverted; `git diff` on verify-network.ts is empty.

## Affected docs

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` —
  the comment block above `rawPageSentences` is rewritten to describe the
  token-extraction rule (why footer still strips, what counts as prose).
- Human docs: none — `cross-site-copy-rule.md`, `quickref.md`,
  `repair-paragraphs.md`, `phases/verify.md` describe the rule, not the
  segmentation (D7); no AGENTS/README changes.

## Open questions resolved

- "Whether to share the markdown-it instance/options assemble-page.ts uses" —
  D1: no; `html: true` is required for correct drop semantics (inline footer
  and html markup), and the extractor is 30 lines inside the one consumer.
- "Any test or recorded fixture asserting today's fragment output" — D6: the
  two unit expectations listed; no recorded fixture asserts fragment output
  (copy-evidence serializes hashes/headings/mentions only, and the only
  multi-site consumers are this test file; single-site recordings can't
  produce cross-site items).
