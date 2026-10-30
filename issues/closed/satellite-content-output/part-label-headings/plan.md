# Plan: part-label-headings

Scope: `assemble-page.ts` `normalizeLabel` + the `part_label_heading` loop; `content-weaver-contract.ts` `assertMethodologyNote`; `body-h1.ts` gains the prose extractor; three test files plus one consequence fixture set. `PART_LABELS` and the `page-kind-*.md` files are untouched.

## Decisions

- D1 `normalizeLabel` (module-private in `assemble-page.ts`, sole caller the `part_label_heading` loop) keeps its lowercase/punctuation/whitespace pass and adds two folds applied to both labels and headings: drop one leading article (`the`, `a`, `an`), then drop a trailing `s` from every remaining word. `PART_LABELS` is unchanged, so "the next steps" and "Next step" meet as `next step`, "the verdict" and "The Verdict" as `verdict`. Symmetric fold: a heading that only differs by article or terminal `s` collides; a heading merely containing the label never does. Word-level s-fold (not just the last word) per locked decision 1a.
- D2 Non-heading body text for `assertMethodologyNote` is produced by a new exported `nonHeadingText(body)` in `.claude/shared/satellite-markdown/body-h1.ts`, reusing that module's markdown-it instance under `SATELLITE_MARKDOWN_OPTIONS`: walk the parsed token stream and join `token.content` of `inline` tokens outside `heading_open`…`heading_close` blocks. This answers the design's open question: it handles ATX and setext headings (a `findBodyHeadings` line-drop would leave setext underline lines and could not exclude two-line setext content cleanly) and it excludes fenced code and HTML blocks, which never contribute prose. It adds no dependency (markdown-it already imported) and `body-h1` stays free of non-markdown-it imports so the frozen renderer bundling path is unaffected. Only `findBodyH1s`/`findBodyHeadings` consumers import from this file today; the new export is additive.
- D3 `assertMethodologyNote(content, label)` drops `/methodology/i` and requires `nonHeadingText(parseMarkdownDocument(content).body).includes(label)` — exact, case-sensitive, existing behavior. Refusal stays `METHODOLOGY_NOTE_MISSING: <label>`; `runReviewPageChecks` call site and the `methodology_note_missing` reason and `verify-network.ts` routing are unchanged.
- D4 The `part_label_heading` loop is unchanged apart from what D1 makes `normalizeLabel` compute; finding shape `part_label_heading: <text> at body line <n>` is unchanged.
- D5 Consequence fix, not a criterion: `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-*.md` carry `## ranked-list` (topn bodies) and `## next steps` (generic body), which collide with `the ranked list` and `the next steps` under D1 and would refuse at real `assemble-page` inside `one-client-link-e2e-runner`. Rename `## ranked-list` → `## Our ranked list` (keeps `isRankedListHeading` true so the audit checks still exercise the same path) and `## next steps` → `## What to read next` (not a label for any canonical kind). `## overview` and the "Methodology note: … number of Google reviews" prose already satisfy D3.
- D6 No doc changes: `page-kind-*.md` lines keep "(heading plus prose)"/"(prose only)" annotations and the "never placeholder or field names" rule verbatim per Correction 1; `repair-*.md` lines already say "add or fix the methodology note naming `ranking.label`" and stay correct under D3. No other doc names the `/methodology/i` rule or a heading-usage statement this leaf changes.

## Read-first

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `normalizeLabel` ~line 243, part-label loop ~line 392.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `assertMethodologyNote` ~line 1221, `runReviewPageChecks` ~line 1300, `parseRanking` ~line 522.
- `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts` — `PART_LABELS`, `partLabelsFor`.
- `.claude/shared/satellite-markdown/body-h1.ts` — shared markdown-it detector module.
- `.claude/skills/_shared/libraries/ranked-list.ts` — `isRankedListHeading` / `firstRankedListItem` (unchanged).
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts`, `ranking-label-contract.test.ts`, `direction-instructions.test.ts` — fixture helpers (`makeSite`, `baseBrief`, `seedTopn`, `writeDraft`, `check`).
- `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` — detector pins.
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` + `fixtures/one-client-link-e2e/body-*.md` — consequence surface.
- `.claude/hooks/tests/client-voice-spine.test.ts` — recorded-body consequence check (green under D1, see F2).

## Interfaces needed

- `nonHeadingText(body: string): string` — new export in `body-h1.ts` (D2).
- `partLabelsFor`, `PART_LABELS`, `BodyHeading`, `findBodyHeadings`, `runReviewPageChecks`, `parseRanking`, `serializeMarkdownDocument`, `parseMarkdownDocument` — existing, unchanged signatures.

## Findings from live-surface inspection

- F1 `normalizeLabel` in `assemble-page.ts` is module-private; the only other `normalizeLabel` (backlink `pull-rebuild.ts`) is a different module. The design's "other caller" open question resolves to none — no `Open for the plan:` question remains.
- F2 Recorded spine bodies: untouched `original/` about/home headings ("Why this site exists", "What it covers", "How it researches", "What it stands for", "The community connection", "Who writes it") still equal `about`/`home` labels after the D1 fold, so `client-voice-spine.test.ts` `(e-untouched)` and `expectSatelliteVerifies` keep refusing `part_label_heading` on exactly `['about','home']`; adapted bodies have no label-equals heading under either rule.
- F3 `one-client-link-e2e-runner` (in `test:satellite-network-plan`, `framework:verify:rest-b`, not in cheap) assembles `body-topn*.md` (`## ranked-list`) and `body-generic.md` (`## next steps`) through the real script; D5 handles it.
- F4 Frozen renderers embed a bundled copy of `body-h1.ts`; bundles are only rebuilt by `freeze-renderer.ts` on version bump, so an additive export carries no frozen-drift consequence.
- F5 Refusal-side cases need no evidence draft: `part_label` findings emit before the evidence section is read, so tests can write just brief + body.

## File/criterion checklist (waves)

### Wave 1 — U1: label-heading fold + prose extractor (criteria 1, 2)

Owns:
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (`normalizeLabel` only)
- `.claude/shared/satellite-markdown/body-h1.ts` (`nonHeadingText` export, D2)
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` (new cases, committed)
- `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` (new pins, committed)
- `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-{generic,topn,topn-client}.md` (D5 consequence)

Tasks:
- [ ] D1 fold in `normalizeLabel`.
- [ ] D2 `nonHeadingText` export (shared with U2; lands in either unit's commit — coordinate: whichever commits first, the other rebases).
- [ ] D5 fixture heading renames.
- [ ] No `PART_LABELS`, kind-file, `verify-network.ts`, or `ranked-list.ts` edits.

### Wave 2 — U2: prose-scoped methodology note (criterion 3)

Owns:
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (`assertMethodologyNote` only)
- `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` (new cases, committed)

Tasks:
- [ ] D3 edit; import `nonHeadingText` from `../../../shared/satellite-markdown/body-h1`.
- [ ] No signature, refusal-name, or routing changes.

U2 consumes `nonHeadingText` (owned by U1's `body-h1.ts` surface): it cannot compile without U1's commit, so U2 runs in wave 2. Corrected from the original one-wave note — U1 lands the helper, then U2 implements.

### Doc checklist

- `page-kind-*.md` (15 files): unchanged by D6 — annotations stay.
- `repair-links.md`, `repair-paragraphs.md`, `repair-review.md`: unchanged — already instruct "methodology note naming `ranking.label`".
- `write-satellite-content/SKILL.md`, `process.md`, `kit/quickref.md`: no claim about the `/methodology/i` rule or heading usage changed by this leaf — unchanged.
- Human docs: none affected.

## Verification

Runner: repo-configured `bun test --isolate <file>` (`bun:test` toolkit, `test:satellite-content` / `test:audit-satellite-network` suites). All `run-check` logs are under `issues/.../implementation/`.

### Criterion 1 — part-label headings refuse in every article/plural form

- Observation: `ASSEMBLY_FINDING … paragraph-0 part_label_heading: <heading> at body line <n>` on `## Short answer`, `## Diagnostic context`, `## Next step` (`question_detail`) and `## The Verdict` (`provider_review`); on base the same bodies assemble.
- Proof: `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'article-less and plural-folded'` (new test `question_detail bodies headed like their article-less and plural-folded parts refuse naming each heading`) plus existing `a provider_review body headed like its verdict part is refused naming the heading`.
- Base red, recorded at plan: `check c1-question-detail-label-headings: 1` — `ASSEMBLY_OK frozen-pipes …` Expected 1, Received 0 (the three article-less/singular headings assembled).
- Size: seconds. Rerun trigger: `normalizeLabel` or the part-label loop changes.
- Condition check (kept state "refuse names each such heading, other headings still assemble"): the reader-heading case (criterion 2) guards over-matching; violation-simulation red: fold `normalizeLabel` to last word → `part_label_heading: Phoenix clinics ranked list` red at `check c2-reader-headings-violation: 1`. Reverted.

### Criterion 2 — reader headings assemble; ranked-list detection follows the writer heading

- Observation: a topn_list body with `## Phoenix clinics ranked list` over the ranked `ol` and `## How we ranked testosterone test clinics` reaches `ASSEMBLY_OK` with the client link in item 1 (proves both `part_label_heading` non-collision and `firstRankedListItem` locating the list under the reader heading through the real consumer path); audit detector pins `isRankedListHeading('Phoenix clinics ranked list') === true`, `('How we ranked testosterone test clinics') === false`.
- Proof: `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'reader headings that only contain the label'` and `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts`.
- Base result: green at plan (`check c2-reader-headings-assemble: 0`, `check c2-ranked-list-detection: 0`) — kept-state conditions; violation shown above.
- Size: seconds. Rerun trigger: `normalizeLabel`, `ranked-list.ts`, or the assembly ranked-list leg changes.

### Criterion 3 — `ranking.label` in non-heading prose; heading-only labels refuse

- Observation: `runReviewPageChecks` on topn_list/comparison bodies — `METHODOLOGY_NOTE_MISSING: <label>` when the label appears only in a heading (ATX and setext) or not at all; no failure when prose names the label without the word "methodology".
- Proof: `bun test --isolate ./.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts -t 'no methodology word'` (new, red at base: `check c3-label-in-prose-no-methodology: 1` — `METHODOLOGY_NOTE_MISSING: Licensed response time` returned) and `-t 'only inside a heading'` (new; green at base `check c3-label-only-in-heading: 0` because the old check required the missing word; violation-simulation red: drop the word guard → heading-only label passes at `check c3-heading-only-violation: 1`, reverted).
- Conditions traced: "no word methodology required" (case above red at base); "heading text excluded, including two-line setext" (setext body in the same test; violation sim red); "label still case-sensitive and refusal keeps its name" — kept by existing `a case-changed label fails` and `raw criterion fails` tests, unchanged code path; `provider_review` remains exempt via the unchanged `runReviewPageChecks` exclusion.
- Size: seconds. Rerun trigger: `assertMethodologyNote`, `nonHeadingText`, or `runReviewPageChecks` changes.

### Criterion 4 — `page-kind-*.md` lists still agree with `PART_LABELS`

- Observation: the existing agreement test reads both sides.
- Proof (existing): `bun test --isolate ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts -t 'part-label list'` — `check c4-parts-agree: 0` at plan. Condition "files unchanged" is guaranteed because no decision touches `PART_LABELS` or kind files (traced: the agreement test cannot be broken by edits this leaf makes).
- Size: seconds. Rerun trigger: `PART_LABELS` or kind-file edits (none planned).

### Consequence checks (not criteria)

- `one-client-link-e2e-runner` fixture bodies renamed under D5; runner suite `bun test --isolate ./.claude/skills/arch-plan-satellite-network/test/` is the observation (slow e2e — minutes; rerun if it lands red for another cause, verify on clean base before classifying).
- `client-voice-spine.test.ts` `(e-untouched)`/`expectSatelliteVerifies` stay green per F2 (minutes; hooks selftest stage).

## Human-only prerequisites

None. `akrogon status` reports no `Missing:` env names (`env: []` configured).
