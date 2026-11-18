# Review A: publisher-natural-names

Base `7aa04d702ba1`, reviewed head `093dd864bc8`. Diff: 6 files, 151+/36- (scripts 2, docs 2, tests 2). No grants/paid ops; nothing to audit there. Verify receipt: `verify leaf 093dd864bc8165e48dac8548bbfee9477fb63c37: green` (implement pass). Own reruns: none needed — green logs for both criterion tests on the reviewed head exist (`check-impl-c2-topic-facts-1794937121739-2073435.log`, `check-impl-c1-briefs-1794937122796-2073616.log`) and no code changed since.

## Fix

- **F1 — `error_page_tokens` matching is case-sensitive while the vocabulary it mirrors is case-insensitive.** `topic-facts.ts` computes `ERROR_PAGE_TOKENS.filter((token) => entry.record.text.includes(token))`; `build-pools.ts` `citationRejection` matches the same tokens against `fetched_title.toLowerCase()` and its comment states "match is case-insensitive". Realistic source: a real web page error interstitial — nginx/CDN defaults render "403 Forbidden", "404 Not Found", "Page Not Found" capitalized — captured through `topic-facts.ts --capture` in a research session, whose `--preview` then prints `error_page_tokens: []`, hiding the evidence the design V10 line requires be printed "for the capture model". Consequence today: the printed evidence silently disagrees with the gate's own vocabulary on the most common real inputs. Criterion hit: design V10 P17 ("the error-page title tokens ... print for the capture model"). The leaf's own test misses it because its fixture text is all-lowercase ('page not found'). Fix: lowercase `entry.record.text` before matching; extend the token test with a capitalized case.

## Nits

- **N1 — new module cycle `topic-facts.ts` ⇄ `build-pools.ts`.** build-pools already imports topic-facts (line ~26); the leaf added `import { ERROR_PAGE_TOKENS } from './build-pools'` in topic-facts. Works today (bun:test suite and `bun run skills:typecheck` pass; the const is consumed lazily inside `main`), but a future top-level use could hit ESM TDZ. Deferred: no failure today, no cheaper split that keeps the token list single-sourced; a `_shared` home for one constant is heavier than the cycle. Promotes to a Fix if a guard or consumer starts importing either module's tokens at module scope and breaks.
- **N2 — `error_page_tokens` scans whole normalized capture text, not the title.** The source vocabulary is "title tokens" but the stored record keeps no title field, so prose containing 'not found' prints a token. Deferred: the record has no title to scan and the output is labeled evidence, not a verdict; promoting it needs a real capture where the noise misled a judgment.

## Checks done

- Plan vs diff: D1 (usable = 2xx + non-empty text) ✔, D2 (publisher resolution unchanged) ✔, D3 (tokens printed; export shared, not duplicated) ✔, D4 (docs updated in both named files; `--publisher` floor phrase dropped) ✔, D5 (floor-proxy C2 replaced; each kept guard re-cased: 404 unusable, PDF unusable, excerpt-absent halt, chars print) ✔, D6 (no schema or frozen-record change) ✔.
- Criteria: C1 proven by the new prepare-briefs case (allowlist carry + unknownProperNoun pass/refuse) plus the precedence case; frozen records keep values — no rewrite path exists. C2 proven by the new C2 cases (short usable, chars, fact supply, EXCERPT_ABSENT, 404, tokens print).
- Docs: `topic-facts.md` claims now match code (usable def, capture entry shape incl. `error_page_tokens`); `SKILL.md` captures line updated; no stale floor claims remain outside fixture data (frozen captures' stored `usable` flags are pre-leaf values, per criterion 1's keep rule — correct, not a defect).
- AREA.md in diff: none changed; the one doc path named (`subroutines/finalize/topic-facts.md`, `SKILL.md`) exists and its claims verified against code.
- Test quality: real boundaries (in-process `main`/`runCapture` with stubbed fetch, real prep run); try/finally restores shared fixture state; fail-first evidence recorded in plan.md for every deliberate break.
- `Test-Change:` trailers on the test commit cite both changed test files; verified via `git log %(trailers)`.

## Verdict

`fix` — one Fix (F1).
