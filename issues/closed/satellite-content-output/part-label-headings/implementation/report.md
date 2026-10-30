# Implementation report: part-label-headings

Run shape: serial-solo (corrected plan has one unit per wave; `implement: subagents` config irrelevant). No workers, no sub-briefs, no worker worktrees.

## Base and head

- Branch: `part-label-headings`; worktree clean.
- Refreshes: fetched + rebased twice.
  - 66bf99d1ae → ef8bffc3b7 (upstream footer-action-entry commits; no overlap with leaf surface).
  - ef8bffc3b7 → fb8c73e538 (upstream overlay-contrast commits; no overlap with leaf surface).
- Final base: `fb8c73e538`. Final head: `9a669ee549`.

## Changed files and reasons

Product (per plan D1–D5):

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `normalizeLabel` drops one leading article and one trailing `s` per word on labels and headings; the `part_label_heading` loop and finding shape are unchanged. Sole caller verified: the part-label loop (module-private function; the backlink-skill `normalizeLabel` is a different module).
- `.claude/shared/satellite-markdown/body-h1.ts` — new `nonHeadingText(markdown)`: joins `inline` token content outside `heading_open`/`heading_close` blocks, so ATX and multi-line setext headings never contribute prose and code/HTML blocks contribute nothing. Reuses the module's markdown-it instance; no new imports.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `assertMethodologyNote` drops `/methodology/i` and requires `ranking.label` in `nonHeadingText(parseMarkdownDocument(content).body)`; refusal keeps `METHODOLOGY_NOTE_MISSING: <label>`, reason name `methodology_note_missing`, call site and verify-network routing unchanged.

Test/test-fixture (all `Test-Change:` trailers carried):

- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — planned cases: `question_detail` refusal naming Short answer / Diagnostic context / Next step; topn_list reader-heading assembly proving ranked-list detection under `## Phoenix clinics ranked list`. Expectation corrections: `rankedBody` helper default and two inline bodies renamed `## Ranked list` → `## Our ranked list` (label-equal under the fold; corrected with real red output, assertions unchanged).
- `.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts` — planned cases: label in prose with no "methodology" word (topn_list, comparison); label only in a heading refuses, ATX and setext.
- `.claude/skills/test-audit-satellite-network/test/ranked-list.test.ts` — planned pins: `Phoenix clinics ranked list` accepted, `How we ranked testosterone test clinics` rejected.
- `.claude/skills/arch-plan-satellite-network/test/fixtures/one-client-link-e2e/body-{generic,home-client,review,topn,topn-client}.md` — `## next steps` → `## What to read next`, `## ranked-list` → `## Our ranked list`; the e2e runner assembles these through the real script, which now refuses those label-equal headings (consequence F3).

Unchanged by design: `PART_LABELS`, all 15 `page-kind-*.md`, `verify-network.ts`, `ranked-list.ts`, `refusals`/`repair-*.md` docs (D6 confirmed no doc claims stale).

## Commits (oldest first)

- `f6005e69d7` planned criterion tests (red-first evidence recorded at planning).
- `8fd0602620` U1: normalizeLabel fold + `nonHeadingText` + e2e fixture heading renames.
- `a4373c1ec0` U2: prose-scoped `assertMethodologyNote`.
- `a181bdbc65` / `9a669ee549` expectation corrections to the ranked-list fixture helper and two inline bodies (real red output cited in trailers).

## Proofs (all on final head `9a669ee549` unless noted)

Done-criteria:

- C1 label headings refuse in article-less/singular forms — `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'part-label heading|article-less|reader headings'` → `check c1-final: 0` (4 pass: question_detail trio refusal naming each heading, provider_review `## The Verdict`, reader-heading positives). Base red recorded at plan: `check c1-question-detail-label-headings: 1`.
- C2 reader headings assemble + audit detection — `check c2-reader-headings-assemble: 0` (planning, kept-state), `check c2-final: 0` (10 pass audit pins incl. Phoenix clinics accepted / How-we-ranked rejected); violation-sim red at plan: `check c2-reader-headings-violation: 1`.
- C3 label in non-heading prose — `bun test --isolate ./.claude/skills/write-satellite-content/test/ranking-label-contract.test.ts -t 'methodology note'` → `check c3-final: 0` (10 pass; prose-only pass ×2 kinds, heading-only ATX+setext refuse ×2 kinds). Red at plan: `check c3-label-in-prose-no-methodology: 1`; violation-sim red: `check c3-heading-only-violation: 1`.
- C4 parts/kind-file agreement — `check c4-final: 0` (20 pass whole direction-instructions file).

Supporting:

- `check suite-satellite-content-3: 0` — full `write-satellite-content/test/` suite, 476 pass on final head. Two intermediate reds (`suite-satellite-content`, `…-2`) traced to the corrected fixture heading and fixed as recorded above.
- `check consequence-voice-spine: 0` — `client-voice-spine.test.ts`, 186 pass (~13s wall): untouched captured about/home bodies still refuse `part_label_heading` (F2 confirmed).
- `check consequence-e2e-runner: 0` — `one-client-link-e2e.test.ts`, 1 pass in 18.6s wall (real init→plan→prepare→assemble→finalize→verify→audit pipeline; D5 fixture renames confirmed).
- `akrogon verify` on `9a669ee549`: **green** — `verify leaf 9a669ee5490220305c53d088be00cad0dde38cd1: green`.

Plan-correction note (proves nothing changed semantically): wave grouping corrected — U1's `body-h1.ts` owns `nonHeadingText` which U2 consumes, so U2 ran serially after U1 (recorded in plan.md).

## Known limitations

- Headings containing only the label inside code fences or HTML blocks do not satisfy the methodology note (prose excludes non-inline tokens by design).
- `akrogon verify` ran the configured `checks` (`cheap` stage set). `merge_checks` runs at merge by the command, as configured.
- No env/credential needs; no live or model runs.

## Unverified criteria

None. All four done-criteria proven green on the final head.
