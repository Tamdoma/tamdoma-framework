# Map A: humanizer-occurrence-count

Written by A on 2026-11-11 at HEAD `8f33da9f14`, before reading map-B.md. Paths are under `.claude/skills/_shared/libraries/` unless they start with another folder.

## 1. How counting works today

- `humanizer-validator/scripts/lib/rule-runner.ts` `matchesForParagraph`: lower-cases the paragraph, keeps each pattern for which `includes` is true, emits one match per kept pattern. A match stands for "this pattern is present in this paragraph", not for one occurrence.
- `runPatternRule`: a hard-fail rule returns every match. A density rule fails the file when `allMatches.length / totalWords * 1000 > per_thousand_words`, else it fails each paragraph where `matches.length > per_paragraph`.
- `kit/rules/em-dash.yaml` has one pattern, so a paragraph gives 0 or 1 match. `1 > 2` is never true. The paragraph cap cannot trip.
- Reproduced 2026-11-11: one paragraph, 200 words, three `—`, `run-validator.ts --stdin --rules em-dash` returned `pass`, exit 0. The report in #595 is right.
- The file density uses the same matches, so it counts paragraphs that hold a dash, not dashes.
- The same fault class holds for every density rule: a paragraph cap of N needs N+1 different patterns present. Repeating one pattern is never counted. A did not run a separate probe for the other six density rules. The shared code path is the evidence.

## 2. The nine adapters

| rule | severity | cap per 1,000 / per paragraph | patterns | paragraph cap reachable today |
|---|---|---|---|---|
| chatbot-artifacts | hard-fail | none | 24 | not used, any match fails |
| knowledge-cutoff | hard-fail | none | 5 | not used, any match fails |
| em-dash | density | 12 / 2 | 1 | never |
| vague-attribution | density | 6 / 1 | 10 | only with 2 different phrases |
| hedging | density | 8 / 2 | 7 | only with 3 different phrases |
| promotional-tone | density | 10 / 2 | 20 | only with 3 different phrases |
| formulaic-sentences | density | 10 / 2 | 14 | only with 3 different phrases |
| banned-words | density | 18 / 3 | 34 | only with 4 different words |
| formatting-tells | density | 12 / 3 | 9 | only with 4 different patterns |

- Matching is substring, case-folded. `enhance` matches `enhanced`. `represents`, `contributing to`, `not just`, `valuable`, `highlight` are ordinary words in a changelog. `here is a`, `of course`, `certainly`, `fundamentally` are hard fails.
- `formulaic-sentences` holds the literal pattern `from x to y`, which only matches the letters x and y. `formatting-tells` holds `**` and `**:`, where the second always implies the first.
- The em-dash contract text (`humanizer-contract/rules/em-dash.md`, Detection list) says "Count `—` characters used in prose". The other contract files list phrases and a cap and do not say "per occurrence" in words. A cap "per 1,000 words" only makes sense per occurrence.

## 3. Exceptions

- `humanizer-contract/exceptions.md` `compound-date-range`: en dashes in date ranges do not count. The adapter matches only `—` (U+2014), so an en dash is never counted. The exception is honoured by the pattern, with no code.
- Blockquotes are exempt per adapter (`exempts: [blockquote]`), skipped in `runRules`. Fenced code is dropped by `paragraph-splitter.ts` `splitParagraphs`. Tables are a paragraph kind and are not exempt for em-dash. Inline code is counted.
- `<!-- pv-skip: reason -->` skips the next paragraph.

## 4. Who runs the validator

- One runtime caller: `.claude/skills/cast-draft-changelog/scripts/humanizer-wrapper.ts` `runHumanizer`, called from `scripts/run-dry-run.ts`. It runs all nine rules on the changelog body. Exit 1 throws `HUMANIZER_BLOCKED`, which stops the changelog draft. This is a blocking check on client-facing text.
- `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` tells an agent to load the contract and run pass 1 by reading. No script call (fact agent, grep; `verify-validation-fixtures.py` counts some rules itself and has no em-dash counter). Low confidence, not read in full by A.
- `.claude/skills/test-verify/scripts/proper-noun-core.ts`, `render-ready-core.ts`, `check-writing-pages.ts` import `markdown-body.ts`, `paragraph-splitter.ts` and `types.ts` only. They do not use `rule-runner.ts` or `kit/rules`.
- No website, landing, pitch or satellite writer runs the validator. Commit `e8ee8e5e36` ("retire page-copy rule stock in libraries and prompts") already removed that use.
- Package scripts: `validators:verify-fixtures` and `validators:rule-consistency` (package.json:143, :170), `test:cast-draft-changelog` (:71, in `framework:verify:rest-d`). Which lane holds the two validator scripts was not traced by A.
- No recorded block: `HUMANIZER_BLOCKED` appears only in the skill's own code, its test and one closed verdict file. No ledger line was found. Whether a real changelog was ever blocked is unknown.

## 5. Who reads the contract

- Thresholds are stated in the contract rule files and copied in the adapters. `verify-rule-consistency.ts` compares that metadata. No writer instruction outside the two libraries states an em-dash limit (fact agent Q7, grep).
- `cast-draft-changelog` gives its writer no rule text for the nine rules that A found. Not read in full. If true, the writer is told nothing and the script refuses afterwards.

## 6. What a correct count would change

- Probe 2026-11-11 (scratch script outside the repo, deleted after the map): per-occurrence counting over all 27 folders under `kit/fixtures/` changes no verdict. Every known-fail density fixture is a text of about 10 to 25 words that fails on file density. No fixture reaches the paragraph cap by either count.
- So today's tests prove nothing about the paragraph cap, and the fix needs its own case: three dashes in one long paragraph must fail and two must pass.
- The repo holds no real changelog output. The effect on real copy cannot be measured here.
- Short text and the density cap, observed 2026-11-11 with today's code: a three-bullet changelog of 21 words with one em dash exits 1. So does one bullet with `here is a`, and one 22-word bullet with `enhanced`. On short text the density rule already forbids a single em dash below 84 words. A per-occurrence count makes density stricter still on long text.

## 7. What pins today's behaviour

- `scripts/verify-validator-fixtures.ts` over `kit/fixtures/**/expected.json`: stays green under a per-occurrence count (probe above).
- `scripts/verify-rule-consistency.ts` and its drift fixtures: metadata only, untouched.
- `scripts/collect-all.test.ts`: runs both scripts on temp copies, untouched.
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts` `HUMANIZER_FAIL` uses a hard-fail phrase, untouched. Its passing cases were not checked against a per-occurrence count by A.
- `.claude/hooks/tests/scratch-writer-isolation.test.ts` runs `run-validator.ts --stdin` for temp-file hygiene, untouched.
- Recordings mention the library by name only. No model-facing input changes, so no paid re-record.

## 8. Material forks

- F1 Keep or retire. Does the em-dash rule earn its place in the one place it blocks (a client changelog)? Outcome it prevents: a changelog that reads machine-written because of dash runs. Valid variation it accepts: two dashes in a long paragraph. On short text it accepts none, which the contract's "do not ban em dashes outright" contradicts. Retiring is a change to what blocks and is the operator's decision. Fixing the count to the written rule is also a change to what blocks in effect: more text is refused.
- F2 Width of the fix. One line in `matchesForParagraph` changes all seven density rules at once. Narrow to em-dash only needs a per-rule switch, which is a second mode. The honest options: count occurrences for every density rule, or leave the runner and touch nothing.
- F3 What the count is. Occurrences of each pattern, non-overlapping. `**` plus `**:` double-counts under any occurrence count.
- F4 Density on short text. A cap per 1,000 words on a 20-word text refuses one dash. Either a minimum word count before density applies, or the paragraph cap alone on short text, or leave it.
- F5 Proof. A fixture pair at the cap edge (three dashes fail, two pass in a paragraph long enough that density stays under 12).

## 9. Practitioner questions

- Has this check ever blocked a real changelog, and was the block right?
- Who repairs a blocked changelog, and what does the repair cost?
- Is the writer told the rule before it writes?
- Would a reader of the changelog notice the difference the rule makes?

## 10. Pitfalls over the lifetime

- Contract text and counting code disagreeing again: the fixture pair at the cap edge is the proof that ties them. `verify-rule-consistency.ts` cannot, since it compares numbers only. No new consistency checker.
- A stricter count on copy that passed before: only changelog drafts pass through it. A changelog is drafted fresh each time, nothing is re-validated, live sites are untouched. The cost falls on the next changelog draft that holds repeated phrases.
- Fixing the count makes seven rules stricter in one move with substring matching. That raises false blocks on valid text (for example `enhanced` three times). This is the main risk of the wide fix.

## 11. Split

One destination, one leaf at most: the runner's count plus its fixture pair. Nothing else depends on it. The keep question for the other eight rules and for the validator as a blocking check belongs to framework-check-review.

## 12. Is the working statement the right change

- The narrow statement (count every em dash) is right against the written rule and is small.
- The larger truth: this validator is a substring word-list that blocks one skill's output, with hard fails on ordinary phrases. Its density caps were calibrated on fixtures that no longer exist in this library (`kit/fixtures/validation/anti-ai-smell/` is named in the contract and is not under `humanizer-validator/kit/fixtures/`). A candidate for retirement as a block, with the shared splitter and body modules kept for `test-verify`.
- Simplest change that removes the fault: delete `per_paragraph` and keep density only. That removes the unreachable cap instead of repairing it, but changes the written rule, which is the operator's.
- A's position before reading B: hand off the narrow repair only if it can be done without making the other six density rules stricter by accident, and carry the keep question to framework-check-review by name.
