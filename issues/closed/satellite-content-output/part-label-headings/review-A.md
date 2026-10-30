# Review A: part-label-headings

- Base: `fb8c73e538`; reviewed head: `05f8a91bbf` (identical diff to `9a669ee549`; last commit is trailer-only).
- Phase receipt: `akrogon verify` green on `9a669ee549` (`verify leaf 9a669ee5490220305c53d088be00cad0dde38cd1: green`), run on the same product+test diff.

## Verdict: ready

No Fixes, no Nits.

## What was judged

Diff reviewed file-by-file against plan D1–D6, brief criteria 1–4, design exclusions (no `PART_LABELS`/kind-file edits, no alias list, no verify-network heading rule, ranked-list detector unchanged).

- `normalizeLabel` (`assemble-page.ts`): lowercase → punctuation/space fold → trim → one leading article (only when a word follows) → trailing `s` per word. Applied symmetrically to labels and headings; sole caller is the `part_label_heading` loop (F1 verified: module-private; the backlink-skill `normalizeLabel` is a separate module). Finding shape unchanged.
- `nonHeadingText` (`body-h1.ts`): token walk keeps `inline` content outside `heading_open`/`heading_close`. Handles ATX and setext, excludes fences/HTML, stays import-free beyond markdown-it so the frozen-render bundling surface is unchanged. Exclusion of heading-nested-in-list/blockquote is consistent.
- `assertMethodologyNote`: `/methodology/i` dropped; requires `prose.includes(label)` on the non-heading view; signature, `METHODOLOGY_NOTE_MISSING` message, `methodology_note_missing` reason and verify-network routing untouched.
- E2e fixture renames (`## ranked-list` → `## Our ranked list`, `## next steps` → `## What to read next`): `isRankedListHeading` still accepts the new topn heading; "what to read next" is a label of no canonical kind; `## overview` unchanged and never a label.
- Test edits: all planned cases land where plan.md named them; the two `## Ranked list` → `## Our ranked list` corrections carry `Test-Change:` trailers citing the real red output (`suite-satellite-content` logs) and change no asserted outcome. Per-file trailers complete on `05f8a91bbf`.

## Criteria check

- C1: `check c1-final: 0` — question_detail trio refusal naming each heading + existing verdict refusal; base red `check c1-question-detail-label-headings: 1` shows the named forms assembled before.
- C2: `check c2-final: 0` + `check c2-reader-headings-assemble: 0`; violation-sim red `check c2-reader-headings-violation: 1`.
- C3: `check c3-final: 0` — prose-only passes both kinds; heading-only (ATX + setext) refuses; `check c3-heading-only-violation: 1` shows the case fails when heading text leaks. `check c3-label-in-prose-no-methodology: 1` was the base red.
- C4: `check c4-final: 0` — existing agreement test green.

Consequence surfaces: `check suite-satellite-content-3: 0` (476 tests), `check consequence-voice-spine: 0` (186 tests; untouched about/home still refuse `part_label_heading` as asserted), `check consequence-e2e-runner: 0` (full pipeline green with renamed fixtures).

## Docs

No documented behavior changed that any doc describes differently than the code now behaves: kind files' "(heading plus prose)" annotations and "part labels … never headings" rule remain accurate; `repair-*.md` "methodology note naming `ranking.label`" matches the new check; `verify-network.ts` refusal routing table unchanged. No `AREA.md` or index pointers touched.

## Gaps / unverifiable

None. Spot-checked remaining callers of changed code (`verify-network` body-h1 use, `finalize-network`, `check-review-edit`, `editorial-identity-e2e` body shapes — no label-equal headings, review bodies carry the label in prose).
