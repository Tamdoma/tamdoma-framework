# Implementation report: literal-settings

Base: `09af4f928940bd6f870c4602ec39e1786eed98ba` (`AKROGON_BASE`, `origin/main` unchanged at refresh; no rebase move, prior head `b812a51ac9`, new head `1c26b8bf1b`).
Committed head: `1c26b8bf1b44f6df8364264e8aac757e2568644f` (product commit `d01b5480fe`, test-census reason `1c26b8bf1b`). Planning test commit `b812a51ac9` predates this pass.

## Changed files and reasons

- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/data-extractor.ts`: `EntryBinding`/`EntryScope` carry listed settings as path -> composed values, collected from `binding.props` literals and `section.props` (`listedSettings`/`collectSettingValues`). `classifyLeaf` returns `structure` in the bound branch, after the vocabulary lookup and link check, only when path and value both match; any other value keeps its prior class. `appendLiteralValues` passes the same settings through, so both walks follow the rule (criteria 1-4).
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`: `checkBinding` takes `sectionProps` (D1); malformed `settings` emits `binding-invalid` naming `settings`, and a listed path bound by a ref/projection root or naming no composed scalar (binding literal or `section.props`) emits `binding-invalid` naming the path (D2). Header documents both (criterion 5).
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`: passes `sectionProps: entry.section.props` (D3 CLI span, criterion 5).
- `.claude/skills/design-create-compositions/kit/contracts.md`: defines `settings` beside `outside`, adds it to the binding shape, states the vocabulary/link precedence, and adds the Rule 21 clause (criteria 5, 6).
- `.claude/skills/design-create-compositions/subroutines/build/page-composition.md` and `template-composition.md`: composer procedures list composed icon/attribute/style/schema/behaviour values in `binding.settings`, never a value a visitor reads; both binding-object listings name optional `settings` (criterion 6).
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md`: Gate 12 `binding-invalid` definition lists the three settings triggers (criterion 5).
- `.claude/skills/_shared/libraries/render-paragraph-coverage/INDEX.md`: Copy Projection states the path+value rule, collected sources, differing-value class, and vocabulary-first precedence (criterion 7).
- `.claude/test-growth/literal-settings.md`: census reason for the planning step that raised `.claude/hooks` by 72 lines; added after the first `akrogon verify` went red on `check:test-census` alone.

Docs check: one read-only helper on A's model (`docs-literal-settings`, task limited to the leaf worktree, the base diff and this task) returned F1-F3; all three were corrected before the final verify (contracts precedence sentence, shape/listing entries in contracts, both build procedures and the candidate-binding header, Rule 21 clause).

## Proof results

- Criteria 1-4 (render fixtures) and criterion 5 (spine step): `akrogon run-check --name criteria-green -- sh -c 'bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts && bun test ./.claude/hooks/tests/composition-spine.test.ts -t "settings paths report binding-invalid"'` on head `1c26b8bf1b` - result `check criteria-green: 0`, spine step 1 pass / 0 fail (12 expect calls). Log: `implementation/check-criteria-green-1797547296966-1027357.log`. The same commands ran green directly before the product commit and red at planning (`implementation/check-criteria-red-1797546835864-760842.log`).
- Criterion 5 neighboring suites: `bun test ./.claude/skills/design-create-compositions/test/path-like-copy.test.ts ./.claude/hooks/tests/heading-only-ref.test.ts` - 13 pass, 0 fail. Full spine file: 70 pass, 0 fail.
- Criteria 6-7 (read by the reviewing seat, per plan): the three instruction files above and `INDEX.md` Copy Projection, read in review. No test proves prose.
- `bun run hooks:typecheck` - exit 0.
- `akrogon verify` on `d01b5480fe` - red on `check:test-census` only (`.claude/hooks` +72 lines, no reason file; all other cheap lanes green). Log: `implementation/check-cheap-1797547044533-848672.log`.
- `akrogon verify` on `1c26b8bf1b44f6df8364264e8aac757e2568644f` - `verify leaf 1c26b8bf1b...: green` (setup 0, cheap 0; about 12 seconds by log timestamps). Logs: `implementation/check-setup-1797547168566-858460.log`, `implementation/check-cheap-1797547180265-858460.log`.

## Known limitations

- Criterion 6 unproven live: no recording exists and no paid composer run was planned (plan Evidence section). Which values are settings stays the composer model's recorded choice; criterion 5 guards provenance only.
- Existing compositions keep reporting until recomposed with `binding.settings` (accepted cost in design).

No paid session ran; no grant budget applies.
