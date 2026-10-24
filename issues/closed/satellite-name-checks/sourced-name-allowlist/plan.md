# Plan: sourced-name-allowlist

Debate off (`debate: no`); synthesized directly from brief.md and design.md. Design "Open for the plan" questions are answered as D2/D4 below.

## Read first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `parseRanking` (:521), `DossierGeography`/`ProviderFact`/`DossierRanking` types (:405-427), `buildReviewProperNounAllowlist` (:1037), `assertKnownProperNouns` (:1078), `runReviewPageChecks` (:1162).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `unknownProperNoun` (:184), paragraph scan over `brief.proper_noun_allowlist` (:308), `runReviewPageChecks` ctx (:509).
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `loadSite` site allowlist (:322), `pageAllowlist` (`buildPageProperNounAllowlist`, :443), per-paragraph scan (:537), `repairBrief` (:1026-1083).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `siteInputs` allowlist (:231), `proper_noun_allowlist` + `provider_context` bake (:848-849).
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — `sourced-name-allowlist assembly` describe (new, committed red).
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — `sourced-name-allowlist review checks` describe (new, committed red).
- Doc surfaces (criterion 5): `.claude/skills/write-satellite-content/SKILL.md` (:115), `kit/quickref.md` (:34), `subroutines/targeted/page-kind-{about,comparison,home,provider_review,service,topn_list}.md`, `subroutines/targeted/repair-{links,paragraphs,review}.md` (`unknown_proper_noun` item line and the closing allowlist sentence in `meta_description_missing_or_invalid, methodology_note_missing, provider_context_missing`).

## Decisions

- **D1 — One exported helper.** `sourcedProperNouns(geography: DossierGeography): string[]` in `content-weaver-contract.ts`. It reads only the geography: every provider's `facts[].claim` strings plus `parseRanking(geography.ranking).label`. Calling `parseRanking` inside the helper means the label is covered whether the geography arrived parsed (`loadProvidersDossier` already attaches `label`) or raw in a pre-fix brief's `provider_context` — that answers the design's open question on label-less `provider_context.ranking`. Returns deduped entries sorted longest-first, matching every other allowlist builder.
- **D2 — Run extraction algorithm.** For each source text (a fact `claim` or the label): match the checker's own run shape `\b[A-Z][^\s]*(?:[ \t]+[A-Z][^\s]*)+` over the text, then for each matched run enumerate every contiguous token sub-sequence of length ≥ 2 and emit two forms:
  - (a) verbatim: tokens joined as they appear in the source. This keeps interior punctuation, so "Dr. Vaidehi Patel, MD" and "GLP-1, IV" are listable verbatim and a body printing them passes by entry removal, criterion 1 form 1 and criterion 3.
  - (b) edge-trimmed: the same sub-sequence with leading non-alphanumeric characters stripped from the first token and trailing non-alphanumeric characters stripped from the last token (`.` kept — "Dr." and "MD." stay intact). This yields "Dr. Vaidehi Patel" and "Vaidehi Patel" so the shorter body forms pass.
  An entry removes a contiguous chunk, so any leftover pieces are single tokens or punctuation-broken, which the run regex cannot match — criterion 2's "Dr. John Smith" fails because no fact produces "Dr. John", "John Smith", or "Dr. John Smith".
- **D3 — Builder wiring.** `buildReviewProperNounAllowlist` unions `sourcedProperNouns(geography)` into its entries. This one edit covers both builders' callers: `prepare-briefs.ts` `siteInputs` (new briefs bake the larger list) and `verify-network.ts` `loadSite` (verify rebuilds the same larger list). `buildPageProperNounAllowlist`, `repairBrief`, and `runReviewPageChecks` need no change.
- **D4 — Assembly union, single computation.** In `assemble-page.ts`, after the brief is read, compute `properNounAllowlist` once: `brief.provider_context === null ? brief.proper_noun_allowlist : union of brief.proper_noun_allowlist + sourcedProperNouns(brief.provider_context)`. Use it at the per-paragraph `unknownProperNoun` scan (:308) and as `ctx.allowlist` in the `runReviewPageChecks` call (:510). `unknownProperNoun`'s rule is unchanged (design). `sourcedProperNouns` is added to the existing contract import.
- **D5 — No checker-rule changes.** `assertKnownProperNouns`, `unknownProperNoun`, link stripping, and the two checkers' differing signatures stay as they are. The label for the methodology check still comes from `parseRanking` inside `runReviewPageChecks`.
- **D6 — Writer text.** Each named doc gains one statement: names appearing in the brief's provider facts (`provider_context` claims) and the ranking label are also allowed. Criterion 5 is proven by review of the diff, not a prose test.

## Interfaces

```ts
// content-weaver-contract.ts
export function sourcedProperNouns(geography: DossierGeography): string[];
```

Callers: `buildReviewProperNounAllowlist` (same file), `assemble-page.ts` main. No schema, dossier, brief, or producer changes; `provider_context` already carries claims and ranking.

## Waves

Debate-free synthesis; `implement: subagents` is configured but every unit's owned paths overlap or share phrasing constraints, so this runs as two serial units in wave order (one per wave — the run degrades to serial-solo only when every wave holds one unit and the implement rule applies; unit 1 must land first because unit 2's wording names the shipped behavior).

**Wave 1 — unit 1: checker + helper code.** Paths: `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`, `.claude/skills/write-satellite-content/scripts/assemble-page.ts`. Shared test resource: the two committed test files (reads, no writes expected unless a case is defective). Must land first: unit 2 documents this exact behavior.

**Wave 2 — unit 2: writer and repair docs.** Paths: `SKILL.md`, `kit/quickref.md`, `subroutines/targeted/page-kind-{about,comparison,home,provider_review,service,topn_list}.md`, `subroutines/targeted/repair-{links,paragraphs,review}.md` — one phrase each naming provider facts and ranking label as allowed name sources. Criterion-label owns only the `methodology_note_missing` line in the repair docs; do not touch it.

## Acceptance evidence

| Criterion | Proof test / observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 (verify) | `content-weaver-contract.test.ts` "a fact person named as {full claim form, titled form, bare name} passes review checks" — real `runReviewPageChecks` boundary with `buildReviewProperNounAllowlist` output; catches the allowlist missing fact-claim names (#319). Red at base: `UNKNOWN_PROPER_NOUN: Dr. Vaidehi Patel, MD` etc. | `bun test --isolate ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` | seconds | helper or allowlist builder edits |
| 1+2+4 (assembly) | `assemble-page.test.ts` "sourced-name-allowlist assembly" — three name forms pass, "Dr. John Smith" refuses `unknown_proper_noun`, pre-fix label-less brief passes with derived label runs. Red at base: `ASSEMBLY_FINDING paragraphs frozen-pipes paragraph-* unknown_proper_noun`. | `bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts` | seconds | helper or assemble union edits |
| 2 (verify) | "an unsourced name still fails review checks" in same contract file — `unknown_proper_noun` returned for "Dr. John Smith". | same as criterion 1 | seconds | helper edits |
| 3 | "a methodology note printing the GLP-1, IV label" in both files — note prints the stored label as plain text outside links. Red at base: `UNKNOWN_PROPER_NOUN: GLP-1, IV` / `ASSEMBLY_FINDING ... unknown_proper_noun`. | same two commands | seconds | helper or label handling edits |
| 5 | Diff review (design: checked by reading the diff in review); each named file states provider-fact and ranking-label names are allowed. | `git diff AKROGON_BASE..HEAD -- .claude/skills/write-satellite-content/SKILL.md .claude/skills/write-satellite-content/kit/quickref.md .claude/skills/write-satellite-content/subroutines/` | seconds | doc edits |

Planned-red evidence already recorded at plan time:

- `check sourced-names-contract: 1` — `implementation/check-sourced-names-contract-1792584514932-3420319.log` (4 new cases red, criterion-2 negative green).
- `check sourced-names-assemble: 1` — `implementation/check-sourced-names-assemble-1792584518775-3422243.log` (5 new cases red, criterion-2 negative green).

Tests committed first on the leaf branch: `1b3119335` (before any product code, `Test-Change` trailers on both files). `checks.cheap` does not run these files; the criteria's own commands above are the proof, and `merge_checks.verify` covers `test:satellite-content` at merge.

## Notes for review

- The design names a brief-vs-design conflict risk only in punctuation handling, resolved by D2's two-form enumeration; criterion 2's negative case is a committed test in both checkers.
- `provider_context` is populated on every page kind of a review site, so the assembly union benefits non-review pages too — intended per design's `siteInputs` note.
- No credentials, env values, or live runs needed (`env: []`, `env_names: []`); no `Missing:` lines in `akrogon status`.
- Doc checklist (agent + human docs affected): `write-satellite-content/SKILL.md`, `kit/quickref.md`, six `page-kind-*.md` templates, three `repair-*.md` subroutines — one line each as listed in Read first.
