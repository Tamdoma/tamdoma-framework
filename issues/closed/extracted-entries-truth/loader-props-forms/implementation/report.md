# Implementation report: loader-props-forms

## Outcome

`#749` item 3 landed on the leaf branch. All work was carried out during `plan.synthesis` (the plan's wave order folded into one pass): tests committed red-first, then product code. This pass verified state, ran the Shared context refresh (no-op, base = head base), `akrogon verify` on the committed head, and records the proof results.

## Base and head

- Base: `1fb08dce994cbf0ca4dfcd1589a7a1f17b06883e` (= `origin/main`, AKROGON_BASE; fetch + rebase check produced no moves).
- Head: `31e025d906` fix, over `653fff7b` test.
- Refresh: fetched `origin`, `HEAD..origin/main` = 0 commits; no rebase needed.

## Changed files

Product code:
- `.claude/skills/_shared/libraries/component-loader/index.js` — `tsTypeShape` returns `null` for unresolved `TSTypeReference` (union-propagated); `loadComponentProps` reads `type Props = {...}` like `interface Props` and returns `null` for unreadable Props forms (`extends`, imported `Props`, non-literal aliases) and declared-empty forms; `componentPropsFor` collapses to `loaded === null`, regex deleted; header comment updated.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — Step 2 Rules bullet naming the readable forms and the `props-unavailable` consequence (criterion 2).

Tests and fixtures (test commit `653fff7b`):
- `.claude/skills/dev-build-astro/test/check-extracted-entries/props-type-forms/` — `type Props` + imported-alias components, pass run.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/props-type-forms-absent/` — `shown` keys absent from Props → two `props-misfit` findings; shares `writer`/`writer_manifest` via fixture fields.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/props-forms-unreadable/` — three unreadable forms → three `props-unavailable` findings.
- `.claude/skills/design-create-compositions/test/props-forms.test.ts` + `props-forms-fixtures/` — CLI runs of `check-candidate-bindings.js` for pass, misfit and unreadable compositions.
- `.claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/components/comp-section-content.astro` — `season: Fact` → inline object literal (named member type is never shape-rejected; same adaptation the consumer diff `e3c55ccc7..61909e327` made).
- `.claude/hooks/tests/composition-spine.test.ts` — same substitution in the literal-shape test. Both adaptations carry per-file `Test-Change:` trailers.

## Proof results

| Criterion proof | Command | Head | Result |
|---|---|---|---|
| Extraction fixtures (criterion 1) | `bun run test:check-extracted-entries` | `31e025d906` | green — all 41 fixture dirs pass, new dirs included (`check check-extracted-entries: 0`, implementation/check-check-extracted-entries-1795245306461-618364.log) |
| Candidate-binding case (criterion 1) | `bun test --isolate ./.claude/skills/design-create-compositions/test/` | `31e025d906` | green — 20 pass 0 fail (`check props-forms-candidate: 0`, ...-625309.log) |
| Loader consumer regression (`loadComponentProps`) | `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` | `31e025d906` | green — 110 pass 0 fail (`check composition-spine: 0`, ...-645138.log) |
| Configured `checks` (`cheap`, merge-covered by `verify`) | `akrogon verify` | `31e025d906` | green — `verify leaf 31e025d906: green` |
| Criterion 2 | reviewing seat reads `component-build.md` Step 2 | `31e025d906` | deferred to check.review |

Wall time: `akrogon verify` ≈ 3–4 min (seconds-sized under the plan's scale; recorded per the minutes rule, this is the only command over seconds). No slow, live, paid or model-facing stage ran; no grant line needed; `akrogon status` shows no `Missing:` entries.

## Red evidence recorded at planning (plan.md)

- `props-type-forms-absent` + `props-forms-unreadable` fixtures: expected exit 1, got 0 with zero findings on main (`check-props-type-forms-1795245195483-604176.log`).
- `props-forms.test.ts`: both tests expected findings, got `[]` on main (`check-props-forms-candidate-1795245214598-607673.log`).
- Alias-condition temp edit (`TSTypeReference` → `'object'`): `page1 benefits props-misfit cta design-create-compositions` fired (`check-alias-shape-break-1795245289340-616784.log`); edit discarded.

## Repairs inside this pass

- `object-prop` regression: the ported null-shape made `season: Fact` stop rejecting the string literal; adapted like the consumer (stub → inline object literal). `Test-Change:` trailer cites the consumer diff.
- `composition-spine.test.ts` literal-shape test: same regression, same adaptation (`check-composition-spine-1795245339664-642443.log` shows the single red test before the adaptation).
- Test-Change gate rejection on the phase move: amended the test commit to carry one `Test-Change:` line per changed test file, then re-committed as `653fff7b` / `31e025d9`.
- Fixture iteration discarded along the way (recorded red→green logs): `page-bad.json` variant runner unsupported (per-run `composition` isn't read by the verifier), `strap`/`discount` moved to `shown` with non-blank entry values so `blank-shown` suppresses and only the two `props-misfit` findings remain; `props-type-forms` split into a second dir sharing writer via the `writer`/`writer_manifest` fixture fields.

## Known limitations

- `type Props = {}` (empty readable alias) is treated like empty `interface Props` today: unreadable. Pre-existing semantics extended to the new form, not a new decision.
- A `Props` declaration yielding zero non-optional readable members also reports unreadable, mirroring the former `interface Props` empty rule.
- The loader's header comment line about `verify-composition-coverage.js` names a consumer that no longer requires the library on main; pre-existing staleness, left unchanged.

## Unverified criteria

- None beyond criterion 2's seat-read proof, which lands at check.review.
