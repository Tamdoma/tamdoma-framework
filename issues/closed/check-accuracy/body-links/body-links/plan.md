# Plan: body-links

## Problem (#289)

The link reader in `content-weaver-contract.ts` matches Markdown links with
`/(!)?\[([^\]]*)\]\(([^)]*)\)/g`. `[^)]*` stops at the first `)`, so
`[x](https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington))` reads
the target as `https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington`
plus a stray `)`. A dilutor assigned that URL never matches and every page
fails `DILUTOR_LINK_MISSING` / `dilutor_link_missing`.

The same regex is used twice, and both uses sit on the done-criteria paths:

- `bodyLinks` — judgment matching, assembly link checks, finalize manifest
  anchors, verify `link_target_missing`.
- `scanPageLinks` inside `assertClaimBindings` — emits
  `DILUTOR_LINK_MISSING`, `DILUTOR_LINK_DUPLICATE`, `OUTBOUND_LINK_UNPLANNED`
  in `assemble-page.ts` and `verify-network.ts`.

The design fixes `bodyLinks` on `markdown-it`. `scanPageLinks` carries the
identical defect on the identical acceptance path, so the parser lands behind
both readers in the same file; noted for review.

## Decisions

- D1. One module-level `MarkdownIt({ html: true, linkify: false })` with the
  `autolink` rule disabled, shared by `bodyLinks` and `scanPageLinks`.
  `html: true` separates `<footer>` blocks into `html_block` / `html_inline`
  tokens. `autolink` stays off so `<https://u>` remains plain text and keeps
  today's `RAW_URL_IN_TEXT` behavior. `linkify` off for the same reason.

- D2. Link spans come from wrapping the inline `link` and `image` rules via
  the ruler. A wrap records `{ src, start, end }` into `state.env` on each
  non-silent success; `state.src` is the same string instance as the owning
  inline token's `content` (verified against markdown-it 15.0.2), so spans
  attribute to the right inline token by object identity. Inline tokens carry
  no `map`, so this capture is how the raw `[a](u)` span (label, balanced
  destination, optional title, closing `)`) is located. Ruler internals
  (`ruler.at`, capturing `__rules__`) are typed with a narrow local interface.

- D3. One token walk produces `{ anchor, target, image, start, end, line }`
  events in document order for both readers:
  - `inline` token: footer regex over `content` (the mid-paragraph
    `<footer><a href>…</a></footer>` form) plus captured link/image spans,
    merged by offset.
  - `html_block` token: the existing footer regex over `content`; nothing
    else inside raw HTML is a link.
  - Anchor text is the concatenated `content` of the children between
    `link_open`/`link_close` (rendered form: `[a *b*](u)` reads as `a b`),
    `token.content` for images (raw alt text), `unescapeHtml` on footer
    anchors and targets.
  - `start`/`end` map content offsets back to body offsets per line:
    `lineStart[token.map[0] + contentLineIndex] + indexOf(contentLine)`. This
    is exact for the prefixed blocks (blockquote, list item) because a
    content line is always a verbatim substring of its raw line; a
    non-contiguous remainder falls back to the block's first line offset.

- D4. `bodyLinks` keeps its contract: non-image links only, document order,
  `{ anchor_text, target_url }`. Sorting by computed start keeps it stable.

- D5. `scanPageLinks` keeps its outputs byte-identical in construction:
  `prose` and `linkStripped` are body slices between link spans with the
  anchor (or alt text) substituted for the link span, `proseStart` is the
  prose cursor, `line` is the raw body line containing the span start. Image
  spans record `image: true` and stay excluded from `anchors`.

- D6. Accepted behavior deltas the parser brings, all writer-impossible or
  stricter: `[x](u)` inside code spans, fenced code or non-footer raw HTML is
  no longer a link (its URL now reads as text, which fails `RAW_URL_IN_TEXT`
  instead of silently passing); reference links `[a][b]` and `[a]` resolve as
  links; autolinks `<https://u>` stay non-links (D1). Recorded writer bodies
  use only inline `[a](u)` links, so criterion 4 is unaffected.

- D7. `stripMarkdownLinks` (proper-noun view) and `stripLinks` in
  `assemble-page.ts` keep the old regex: a leftover `)` residue after a
  parenthesized URL can never start a capitalized run, so the noun scan is
  unaffected. Pool/citation URLs are untouched (design exclusion).

## Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  — `scanPageLinks` (~line 690), `bodyLinks` (~line 982), `assertClaimBindings`.
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — finding
  emission `dilutor_link_missing`, `EMPTY_GEOGRAPHY`, swap-repair paths.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — verify
  reruns `assertClaimBindings` + `bodyLinks` on the page body.
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` —
  `makeSite`/`seedClean`/`expectedFinalBody` harness and finding assertions.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
  — `assertCode` helper, `OPTS`/`PHOENIX_GEO` fixtures.
- `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/` —
  real recorded writer run (bodies, briefs, evidence, pages, meta.json).
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — existing
  `markdown-it` usage pattern (`new MarkdownIt({ html, linkify })`, `Token`).
- `package.json` — `markdown-it@^15.0.2` + `@types/markdown-it` already deps.

## Interfaces

- `markdown-it@15` `Token`: `link_open`/`link_close` (`attrGet('href')`),
  `image` (`attrGet('src')`, `content` = alt), `inline` (`children`, `content`,
  `map`), `html_block` (`content`, `map`), `fence`/`code_block` (`content`).
- `md.inline.ruler` rule wrap (internal): capture original `link`/`image`
  rule functions, wrap so `{ src: state.src, start, end: state.pos }` is
  pushed to `state.env` on non-silent success.
- `md.helpers.parseLinkDestination` — not needed; spans carry the raw slice
  and `link_open.attrGet('href')` carries the normalized target.

## Waves

Wave 1 (one unit — serial-solo):

- U1: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
  — add the shared parser machinery (D1–D3), rewrite `bodyLinks` (D4) and
  `scanPageLinks` (D5). No other script changes: `assemble-page.ts`,
  `finalize-network.ts`, `prepare-briefs.ts`, `verify-network.ts` and
  `check-review-edit.ts` consume the same `BodyLink[]` contract.
  Owns: `content-weaver-contract.ts`. Test resource: the committed test
  files (T1–T3) and the `client-voice-spine` recording fixture. Depends on:
  nothing.

## Tests written for criteria (committed before product code)

- T1 `assemble-page.test.ts` → "a parenthesized dilutor URL assembles and
  survives verify-bound checks": clean assembly with
  `DILUTOR = https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)`
  asserting `ASSEMBLY_OK` and the literal URL in the page body, then the
  verify-network reruns — `assertClaimBindings` with `EMPTY_GEOGRAPHY` and
  `validateAnchorJudgments` on the written page body.
  Red observed (check `body-links-t1-assembly-paren`, exit 1): the real
  assembly prints `ASSEMBLY_FINDING links frozen-pipes paragraph-2
  dilutor_link_missing: https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)`
  — the reported #289 signature.

- T2 `assemble-page.test.ts` → "a removed or retargeted parenthesized
  dilutor still fails dilutor_link_missing": body minus the link →
  `dilutor_link_missing: <full url>`; body linking a different parenthesized
  URL → same. Green observed today (check `body-links-t2-missing`, exit 0):
  the finding names the planned URL, which is never truncated — the negative
  branch holds independent of the reader defect, as criterion 2 requires.

- T3 `content-weaver-contract.test.ts` → three tests.
  "bodyLinks reads balanced-paren URLs, skips images, keeps document order":
  red observed (check `body-links-t3-bodylinks-paren`, exit 1) — `bodyLinks`
  returns the target truncated at the first `)`.
  "recorded writer bodies yield the same links in the same order": green
  (check `body-links-t4-recorded`, exit 0) — golden lists per recorded page.
  "the recorded satellite-write body assembles end to end": green
  (check `body-links-t4-replay`, exit 0) — `ASSEMBLY_OK home` on the real
  recording brief/body/evidence. Both stay green after the fix; criterion 4
  is a keep-equal requirement.

## Done-criterion → proof

| # | Criterion | Proof | Command | Size | Rerun trigger |
|---|-----------|-------|---------|------|---------------|
| 1 | Parenthesized dilutor assembles; URL survives finalization + verify | T1: real `assemble` exit 0 writes the page; `assertClaimBindings` + `validateAnchorJudgments` on the page body are the verify-network reruns | `bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | seconds | contract or assemble-page edit |
| 2 | Removed/replaced link fails `dilutor_link_missing` | T2: real `assemble` exit 1 naming the finding | same file | seconds | same |
| 3 | Images not links; footer order kept | T3 first test: `bodyLinks`/`scanPageLinks` on mixed body | `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` | seconds | contract edit |
| 4 | Recorded body yields same links in same order | T3: golden lists per recorded page + `ASSEMBLY_OK` replay | same file | seconds | contract edit or fixture change |

Plus the leaf's `checks` command (`cheap`) run at implementation end.

## Notes for review

- Design names `bodyLinks` only; `scanPageLinks` must move to the same parser
  or criterion 1's `DILUTOR_LINK_MISSING` path stays broken. Same file, same
  mechanism.
- Anchor text becomes the rendered form (`[a *b*](u)` → `a b`), which flows
  to manifest `anchor_text` and judgment matching; plain anchors — every
  fixture and writer output — are unchanged.

## Implementation notes

- 2026-10-17: F1 requires the assigned parenthesized URL and the matching recorded writer body/brief/evidence to run through actual assembly, finalization and network verification, as brief criterion 1 and design's "Real good case" require; reuse `verify-network.test.ts`'s existing network fixture and assembly/finalize/verify runners, assert the full manifest target and emitted anchor plus empty verifier repairs, and record the current proof command/results.
