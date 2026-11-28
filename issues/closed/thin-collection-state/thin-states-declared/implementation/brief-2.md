# Sub-brief U2 — composition gates lane (thin-states-declared)

Worktree: `/home/ivan/.akrogon/worktrees/framework/thin-states-declared-u2`
Created at commit: `39e670604e` (leaf head; no chunks must land first — wave 1)
Owned paths: `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`, `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`, `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`, `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js`, `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`

## 1. Goal

Implement plan decisions D2, D3, D4, D9, D10, D11 of the thin-states-declared leaf: in `check-candidate-bindings.js`, `check-extracted-entries.js` and `verify-composition-coverage.js`, a blank collection prop passes when the section's component declares a valid `thin_form` in the component map and fails naming member/section and prop when it does not; scalar behavior is unchanged.

## 2. Numbered acceptance criteria

1. `loadSectionShapeContract` in `section-contract.js` additionally parses each vocabulary entry's `component_props` object literal into a `COMPONENT_PROPS_BY_ROLE` export (raw object trees; an object-valued property is a collection spec) and a `collectionPropNames(role)` helper returning the Set of object-valued prop names for a role (empty set for roles absent from the vocabulary).
2. `checkBinding` in `candidate-binding.js` accepts `role` and `thinForm` in its options object (optional, backwards compatible). In its blank-shown loop: `if (collectionProps.has(prop) && thinForm) continue;` before emitting `blank-shown`, where `collectionProps` comes from `collectionPropNames(role)` (design-create-compositions already cross-imports dev-build-astro's composition libs — see the existing `n1-source.js` import at candidate-binding.js line 95). CTA-specific blank rules are scalar-only and untouched.
3. `check-candidate-bindings.js` resolves per section the role (rule: `content_atoms[].role` else `section.shape`, first entry present in the vocabulary — use `declaredSectionRoles` from section-contract.js or its already-exported equivalent) and `thinForm` boolean from the already-parsed component map entry: valid means `thin_form` exactly `"comp-section-note"` or exactly the component's own map key; any other value or no entry counts as undeclared. Pass `{ role, thinForm }` into `checkBinding`.
4. `verify-composition-coverage.js` computes `thinForm` per section from `componentMapResult.components[section.component]` (already loaded) and threads it through `validateRequiredSectionFields`/`validatePropsOnlySectionFields` down to `shownFieldErrors` as a trailing argument (default undefined/false). No component library loaded → thinForm false everywhere. `shownFieldErrors` skips blank collection props when thinForm true and passes `collectionProps` into its `blankShownCovered` call regardless (a Set/array the function accepts as a new option — note: the exclusion option is implemented by a parallel worker in `binding-resolution/index.js`; your worktree does NOT have it, so your coverage positives only go green after integration. Write the caller side exactly to this contract: `blankShownCovered(prop, { ...existing, collectionProps })` — inside blankShownCovered the option makes coverage return false for those props. Do not edit binding-resolution yourself).
5. `check-extracted-entries.js` passes `role` + `thinForm` into both `checkBinding` invocations (its component map is already required and parsed) and passes `collectionProps` into its own `blankShownCovered` post-filter call the same way.
6. Tests in `.claude/hooks/tests/thin-composition-gates.test.ts`: the `check-candidate-bindings` describe (5 tests), the `verify-composition-coverage` describe (4 tests) and the `check-extracted-entries` describe (2 tests) pass in your worktree. The `verify-thin-state` describe (7 tests) is another unit's and stays red in your worktree — ignore it.
7. No regression: `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` passes fully (it exercises candidate-binding blank-shown behavior including the blank array literal case — blanks there are undeclared, so they must still fire).

## 3. Read-first list

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `checkBinding` (line 541), blank-shown loop, existing cross-import of `n1-source.js` at line 95.
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — component map parse (line 405), per-section checkBinding call sites.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — `loadSectionShapeContract` (line 95), `shownFieldErrors` (304), `validateRequiredSectionFields` (335), exports (420).
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — component map load (~line 253), validate call sites (~647, ~936).
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — map parse (893-929), checkBinding invocations (~1175, ~1245), blankShownCovered post-filter (~1194).
- `.claude/skills/_shared/schemas/section-shape-contract.ts` — `component_props` entries in `SECTION_SHAPE_BY_ROLE`.
- `.claude/hooks/tests/thin-composition-gates.test.ts` — the exact expected matrix (read it fully first).
- This skill folder's `ponytail.md` at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Leaf plan.md decisions D2-D5, D9-D11: `/home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/plan.md`

## 4. Change list and needed interfaces

Finding text must stay byte-identical for undeclared blanks: `<member> <section> blank-shown <prop>` in candidate lanes; the coverage script's existing violation format. The literal blank array case (`{literal: []}`) must follow the same rule — it is the test's razor, since ref-bound collections resolve non-blank whenever their source holds any unit.

Interface contract with U1 (parallel, not yet in your worktree): `blankShownCovered(prop, options)` accepts `options.collectionProps` as Set or array and returns false for those props. You write callers to this contract and never edit `binding-resolution/index.js` or `derive.ts` or `extract-template-family.ts` — those are U1's.

## 5. Do-not, reasons and exceptions

- Do not edit any test or fixture file — tests are locked; a planned test wrong or red once your code is correct is a mismatch returned to A with evidence. Exception: none.
- Do not edit files outside your owned paths; in particular not `binding-resolution/index.js` (U1). Exception: none — if your lane genuinely cannot go green without it, that is expected pre-integration (criterion 4 note); report exactly which tests stay red for that reason.
- Do not run `git stash` in any form. To set work aside: WIP commit, then before returning `git reset --soft 39e670604e` and make the unit's one returned commit.
- Do not stop processes by command-line pattern.
- Restating: return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the test file fully, then the read-first files. Trace how `shownFieldErrors` reaches blank props and how checkBinding emits blank-shown.
3. `section-contract.js`: parse `component_props` into `COMPONENT_PROPS_BY_ROLE` + `collectionPropNames` (criterion 1); `shownFieldErrors` thin skip + collectionProps threading (criterion 4's callee half).
4. `candidate-binding.js` + `check-candidate-bindings.js` (criteria 2, 3). Run the candidate tests.
5. `verify-composition-coverage.js` threading (criterion 4). Run the coverage tests.
6. `check-extracted-entries.js` threading (criterion 5). Run the extracted-entries tests and composition-spine.
7. Commit once, message `feat: blank collection props follow the declared thin form in composition gates` (or similar). No Test-Change trailer — you change no test file.

Advisory size: 5 files, under 45 turns.

## 7. Commands

Run each through `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared --name <label> -- sh -c 'cd /home/ivan/.akrogon/worktrees/framework/thin-states-declared-u2 && <cmd>'` and cite the printed `check <label>:` line:

- `bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts -t "check-candidate-bindings"` (label u2-candidate)
- `bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts -t "verify-composition-coverage"` (label u2-coverage)
- `bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts -t "check-extracted-entries"` (label u2-extracted)
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` (label u2-spine)

Never `akrogon verify`, never the full suite.

## 8. Done-when, evidence and report

Acceptance outcomes: criteria 1-7 green (with the criterion-4 caveat: if a coverage positive stays red purely because U1's exclusion is absent from your worktree, say so explicitly with the exact test and reason); one commit on `39e670604e`; clean status. Report the four lines plus commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
