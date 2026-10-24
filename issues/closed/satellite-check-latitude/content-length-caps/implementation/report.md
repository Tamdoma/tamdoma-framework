# Report: content-length-caps

Serial-solo run (plan wave 1 holds one unit). No sub-briefs, no workers.

## Base and head

- AKROGON_BASE: `9586d0127b55be1265cdbf773f6be505c2474ed0` (`add issues`), == `origin/main` at refresh.
- Head: `d57fabf6df4e4d0f392592176ac31e69b282e465`. Refresh after the product commit: already up to date, no rebase.

## Commits

- `681a71272` `test(content-length-caps): pin the removed caps and kept failures` — planned criterion tests, committed red before product code (per-file `Test-Change` trailers).
- `d57fabf6d` `feat(content-length-caps): drop the meta_description length and disclaimer count caps` — the product diff.

## Changed files and reasons

- `scripts/assemble-page.ts` — D1: dropped `|| draft.meta_description.length > 180`; D2: deleted the `disclaimer_sentence_count` block and updated the comment (verbatim presence + hash remain).
- `scripts/verify-network.ts` — D1: dropped `|| evidence.meta_description.length > 180`.
- `data/page-frontmatter.schema.json`, `data/page-evidence.schema.json` — deleted `meta_description.maxLength: 180`; deleted `disclaimer_sentences.maxItems: 1` (`dependentRequired` and hash pattern kept).
- `subroutines/shared/disclaimer-instruction.md` — rule restated as verbatim presence + matching hash, no count cap.
- `subroutines/targeted/repair-links.md`, `repair-paragraphs.md`, `repair-review.md` — `meta_description` instruction is now `(non-empty)`.
- `SKILL.md` line 106 — output cell no longer states a one-sentence limit.

Doc checklist from plan.md: all five doc surfaces edited. No AREA.md files affected (none exist under write-satellite-content).

## Proof results (head `d57fabf6d`)

| Criterion | Command | Result |
|---|---|---|
| 1 (assemble side) | `akrogon run-check --name 'caps-assemble' -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | green, 72 pass — `check caps-assemble: 0 .../check-caps-assemble-1792836754256-1761066.log` |
| 1 (verify side) | `akrogon run-check --name 'caps-verify' -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts` | green, 59 pass — `check caps-verify: 0 .../check-caps-verify-1792836754110-1761065.log` |
| 1+2 (schema) | `akrogon run-check --name 'caps-schemas' -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` | green, 19 pass — `check caps-schemas: 0 .../check-caps-schemas-1792836756399-1761342.log` |
| 2 (disclaimers) | same `caps-assemble` run — "two marked disclaimer sentences verbatim in the body assemble" passes; kept absent/hash refusals pass | green |
| 3 (instructions) | `akrogon run-check --name 'caps-docs' -- bun test --isolate ./.claude/skills/write-satellite-content/test/topic-fact-docs.test.ts` | green, 5 pass — `check caps-docs: 0 .../check-caps-docs-1792836756348-1761344.log` |

Intended reds on base (recorded at plan.synthesis): assemble `meta_description_missing_or_invalid` + `disclaimer_sentence_count: 2`; verify `meta_description_missing_or_invalid` on the long description; schemas `maxLength: 180` + `maxItems: 1`; docs flagged `SKILL.md`.

## Configured checks

- `akrogon verify` on `d57fabf6d` (cheap suite): **green** — `verify cheap: 0 .../check-cheap-1792836795515-1761889.log`, `verify leaf d57fabf6d...: green`.

## Known limitations

- `test-audit-technical-seo` still reports >160-char meta descriptions as an informational `warning`/`review-needed` finding in its own audits (design decision: report, do not change).
- `merge_checks` not run (per skill: merge only).
