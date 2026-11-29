# Implementation report: matcher-owns-label-pair

Seat A, implement, serial-solo (plan D7: every wave holds one unit; subagents config, no workers). Base `650f863be5dbc7eea683a231a2edb2ded989a0a1` (refreshed from `3674ca9aca` at pass start, rebase clean, no conflicts); committed head `a10547d65a7706e80dfe42e930e5023e12d159ee`.

## Changed files and reasons

- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` — `matchSentence` derives the pair from `sentence.normalized` (one `: `, label ≤ 80 chars, no `.!?` in the label, both sides non-empty) and matches when both sides render; `pairMatches` and the `normalizeText` import deleted.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/types.ts` — `WriterSentence.pair` deleted with its comment.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts` — `labelBodyPair`, its two computations and the two `pair` spreads deleted from `toTypedResult`/`toRenderedParagraph`.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` — step 10 states the split rule per the binding avoidance mechanism.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md` — step 8 tail re-scoped ("The mockup gate does not take this fallback.").
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/kit/fixtures/edge/split-label-body/` and `scripts/verify-fixtures.test.ts` — the criterion tests, committed at planning in `e94922e48b` (rebased to `cd60266e5c`).

No plan deviations, no `## Implementation notes` additions needed: the plan's constraints were complete and nothing in the leaf conflicted with a locked decision.

## Commands run

- Refresh: `git fetch origin` + `git rebase origin/main` — branch moved from base `3674ca9aca` to `650f863be5`, clean, no conflicts. Prior head `e94922e48b`, rebased head `cd60266e5c`.
- `check mockup-coverage-criteria: 0 implementation/check-mockup-coverage-criteria-1795912574706-3698769.log` — 41 pass 0 fail on the uncommitted edit: fixture `edge/split-label-body` green (variant-01 both spellings MATCHED, variant-02 both MISSING), CLI test green, scan test green.
- `check render-coverage-suite: 0 implementation/check-render-coverage-suite-1795912579516-3700121.log` — census suite green, 28 fixtures pass.
- `check mockup-validator-script: 0 implementation/check-mockup-validator-script-1795912587861-3703904.log` — full validator npm script (47 tests incl. active-set layout) green.
- `check skills-typecheck-post: 0 implementation/check-skills-typecheck-post-1795912597113-3704204.log` — typecheck green, no remaining `pair` consumers.
- `check biome-lint-touched: 0 implementation/check-biome-lint-touched-1795912597334-3714504.log` — lint clean on the four touched TypeScript files.
- Head reruns after the product commit `a10547d65a`: `check mockup-coverage-criteria-head: 0 implementation/check-mockup-coverage-criteria-head-1795912612465-3722673.log`, `check render-coverage-suite-head: 0 implementation/check-render-coverage-suite-head-1795912612940-3722801.log` — both green on the committed head.
- `akrogon verify` on the committed head: `verify leaf a10547d65a7706e80dfe42e930e5023e12d159ee: green` — setup `implementation/check-setup-1795912620488-3724290.log` exit 0, cheap `implementation/check-cheap-1795912644359-3724290.log` exit 0. Wall time: ~2 minutes for the verify run (setup 13s, cheap ~1m40s).

## Done-criteria proof

1. **Split label-body matches through the CLI, both spellings** — proven by the committed tests, green on head `a10547d65a` in `check mockup-coverage-criteria-head` above: the CLI test spawns `run-coverage.ts` on the fixture and asserts the report verdicts (variant-01: `Meridian booking note: rooms open at nine` and `**Meridian booking note:** rooms open at nine` both MATCHED), and the fixture's `expected_sentences` pin the same. Red-on-base evidence: plan.md recordings (`check mockup-criteria-red-base`, MISSING on both spellings). The label `Meridian booking note` appears exactly once per mockup in its own element.
2. **Bodyless render misses** — proven by the same green run: variant-02 reports MISSING for both spellings, CLI exits 1 with `missing=2`. Deliberate-break evidence: plan.md's violation recording (`check mockup-criteria-red-bodyless-violation`, a label-only matcher passes the bodyless render green, `COVERAGE pass matched=6 missing=0`).
3. **Census suite unchanged, one definition** — `check render-coverage-suite-head` green on head `a10547d65a` with the census kit byte-identical to base (`git diff 650f863be5 -- .claude/skills/_shared/libraries/render-paragraph-coverage/kit/` empty); the scan test green pins the rule's single definition to `matcher.ts` (`data-extractor.ts` carries no `labelBodyPair` or `pair` spread, `types.ts` no `pair?:`).

No model or outside stages; nothing paid; no credentials (`akrogon status` showed no Missing lines at plan time, `env_names: []`).

## Known limitations and unverified criteria

- No unverified criteria.
- The single-definition scan keys on names and exact spread shape; a future copycat definition under an unrelated name in unrelated phrasing is caught only by review (plan D5, recorded there).
- The `edge/split-label-body` fixture proves the split match for one shape of intervening text; other render shapes (tables, nested lists) share the same corpus-containment mechanism and are not separately fixtured, by design — the rule operates on the normalized corpus, not on structure.
