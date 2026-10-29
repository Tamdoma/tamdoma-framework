# Implementation report: architecture-gate

Serial-solo run (plan holds one unit). Base `565f50ed069dc24b75cdc428ad8551ffbc4b95ed` (refreshed from `1e5d7595748d2ea77722c131f74b62c9c6f0de8d` before implementation; identical red reproduced on the new base). Head `6955c0379` — `e534aec89` amended for the `Test-Change:` trailer only, no file change.

## Commits

- `22b3ad874` test commit (planning era): fixtures + `runMarkdownFieldSelfTest` cases, `Test-Change:` trailers per touched path.
- `6955c0379` product commit (amended `e534aec89`; trailer records that the self-test expectations were unchanged).

## Changed files and reasons

- `.claude/skills/dev-build-astro/scripts/lib/architecture/rendering-checks.js` — check 8 rejects only `md(` (D1); `findComponentMapEntryForFile` strips a `src/components/` prefix (D3); `checkContentAreaClasses` uses the shared lookup, reads the whole opening tag past `>` inside quotes and `{...}` (D4), and collects certifying class sources from `class=`/`class:list=` — literals, `${id}` interpolation, bare identifiers resolved via frontmatter, object keys bound to literal `true`; `cond && x` and other expressions do not certify (D5/D6). New module-local helpers: `findEnclosingTagStart`, `findTagEnd`, `splitTopLevel`, `collectClassValue`, `matchBrace`, `extractClassSources`.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — header comment and check-8 banner drop `mdInline()` (D1).
- `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md` — rule 1 names `md()` block / `mdInline()` inline per rule 4 (D2).
- Fixtures and self-test body: committed in `22b3ad874` (see plan.md criterion proofs).

## Commands run

- `akrogon run-check --name arch-gate-selftest-base2 -- bun run test:sb-arch-markdown-fields` → exit 1 (expected red on pre-rebase base), `check arch-gate-selftest-base2: 1 …/check-arch-gate-selftest-base2-1793223901300-2954812.log`.
- `akrogon run-check --name arch-gate-guard-basename` → exit 1, guard probe (basename fallback drops wrong-folder violation), discarded.
- `akrogon run-check --name arch-gate-guard-stripbraces` → exit 1, guard probe (object-strip reports `BlockCondTrue`, `BlockId`, `BlockGtExpr`, `LegacyList`), discarded.
- `akrogon run-check --name arch-gate-selftest-red-head -- bun run test:sb-arch-markdown-fields` → exit 1 on new base, identical red, `check arch-gate-selftest-red-head: 1 …/check-arch-gate-selftest-red-head-1793224001115-3051592.log`.
- `akrogon run-check --name arch-gate-selftest-impl{,2,3}` → exit 1 during implementation (two scanner bugs fixed: attr check ordering at `{`, depth-0 quote tracking in `findTagEnd`, `Set` `.some` misuse).
- `akrogon run-check --name arch-gate-selftest-impl4 -- bun run test:sb-arch-markdown-fields` → exit 0 on `e534aec89`, `check arch-gate-selftest-impl4: 0 …/check-arch-gate-selftest-impl4-1793224185140-3186239.log` — `[PASS] markdown field fixtures verified`.
- `akrogon verify` on `e534aec89` → `verify leaf e534aec89be9b10f3f9e2bc743486ecf6a66b809: green`; head `6955c0379` is the same tree plus the trailer-only amend (seconds-to-minutes commands run inside its receipt; no slow-run leaf).

## Done-criteria

1. `<p set:html={mdInline(x)}>` passes, `md()` fails — proven by `fail-nested-mdinline` expected-pass flip and `fail-nested-md` expected-fail in `check arch-gate-selftest-impl4: 0` (red base: `check arch-gate-selftest-base2: 1`).
2. Rule 1 names `md()` block / `mdInline()` inline — proven by the doc rule-1 assertion in the same run (presence check; wording correctness is review-judged per plan limitation).
3. Three `astroComponent` forms match — `BlockBare`, `SectionRel`, `BlockPrefix` all `ok` (rel + prefixed red on base).
4. `class:list` string + frontmatter-constant + `>`-before pass; `>`-after preserved — `BlockId`, `SectionRel`, `BlockGtBefore`, `BlockGtExpr`, `BlockGtAfter`, `BlockCondTrue` `ok`.
5. `contentAreaClasses` in `class:list` legacy pass — `LegacyList` `ok` (red on base).
6. Missing classes, non-`true` object entries, `cond && x` fail for `expected map proseClasses`; wrong-folder entry not applied — `check12-fail` reports `BlockMissing`, `BlockCondObj`, `BlockCondExpr` (map cause) and `BlockSlaList` (`missing contentAreaClasses` legacy cause).
7. Check 13 enforces under all three path forms — `fail` fixture reports `BlockSlaList`, `BlockPrefixed`, `BlockBare`; `pass` fixture `ok` including prefixed + bare `mdInline` renders.

## Known limitations / unverified

- Criterion 2's mechanical proof is name-presence in the rule-1 line; the semantic wording match is judged in review (recorded in plan.md).
- `extractClassSources` reads attributes statically; `class={expr}` forms beyond literals/identifiers/templates/object-true keys (e.g. function calls producing class strings) certify nothing — same bound as the locked "no JavaScript evaluator" decision.
- No slow or live runs; all proofs run in seconds.
