# Plan: binding-form-rule

Slot A synthesis, 2026-11-21. Brief: form-ness comes from the binding (`binding.shown` or `binding.props`), and the action/submit Props sweep narrows to component-required props only. Design: contracts.md pick 4a, adapted to main.

## Decisions

- **D1**: `isForm` is `binding`-side: any `ACTION_PROP` (`/^action$/i`) or `SUBMIT_PROP` (`/submit/i`) name in `binding.shown` or `binding.props` keys. Placement: inside the CTA-rule block of `checkBinding` before `hrefVerdictOf` (Buffalo's position), because `shown` is declared in the blank-shown section — the old `isForm` line sits before `shown` in file order, and keeping it there throws ReferenceError (observed in temp-run T1a, check log `plan-t1-sweep-gated` first run).
- **D2**: The Props sweep narrows to required props and runs unconditionally, not inside `if (isForm)`. The taken line "the sweep keeps only Props-required action/submit props and runs whatever `isForm` says" reads ambiguously; done-criterion 2 (required `action` neither shown, bound nor declared `outside` fails `blank-shown`) settles it: the sweep's condition is `props[name].required`, hoisted so it runs even when `isForm` is false — that is exactly the `form-required-unbound` scenario. `outside` stays honored inside the sweep.
- **D3**: The form branch keeps only its fake-href half (literal non-route href fails `unresolved-ref`/`placeholder-target`); the link branch is unchanged and now serves form-capable components whose bindings carry no form prop.
- **D4**: The CTA-rule comment states the binding-side rule per contracts.md's CTA line ("a form CTA needs a submit-label prop and an action" reads on what the binding shows or binds; Buffalo's comment text is the reference wording, sweep kept per 4a).
- **D5**: Buffalo's two fixture-input edits port verbatim: `form-unwired` adds `action`, `submitLabel` to `shown`; `marker-missing-submit` adds `submitLabel` to `shown`. Their expected findings stay identical because the `shown` loop (outside the sweep) already catches every shown-unbound prop.
- **D6**: New action-fixture cases: `form-optional-unshown` (Buffalo's verbatim, criterion 1 pass side), `form-required-unbound` (criterion 2) on a new `CompSectionFormRequired.astro` (`action` required, `submitLabel?` optional — a required submit label would emit `blank-shown submitLabel` too and blunt the case), `formless-link-unpaired-label` (criterion 3) on a new `CompSectionFormCta.astro` (optional `action?`/`submitLabel?` plus `ctaHref`/`ctaText`; a bound `ctaHref` reaches the link rule without needing `required`), `form-bound-unshown` (props-arm guard: `action` bound + `ctaHref` bound, `shown` omits both form props → form branch, 0 findings; needs the bound `ctaHref` since a `CompSectionForm` case can't observe the branch choice), and `form-shown-branch` (shown-arm guard: `action`/`submitLabel` in `shown`, `ctaHref` bound → form branch, no `ctaText` finding).
- **D7**: One new `check-extracted-entries` fixture case `form-optional-unshown` (criterion 1 extraction side), cloned from `pass-action-literal` with `shown` = `["heading"]` and the `action`/`submitLabel` entry keys removed; `expectStatus: pass`.
- **D8** (answers the design's open question): no validator or kit text describes the old Props-based form test. `kit/contracts.md` describes only outcomes ("a form CTA needs a submit-label prop and an action", unchanged and still true); `composition-validator.md` describes rules not detection; `subroutines/prep/forms-provision.md` and `compute-batch-assignments.md` already define form-bearing binding-side (`binding.props` carries a bound `action` with its paired submit prop) and need no edit. The `candidate-binding.js` docstring never claimed a Props scan. Recording consequence: none — no model-facing text changes, no re-record (standing-design's reading).
- **D9**: No code changes to `action-check.js` (its copies' names feed `shown`-based `isActionProp`, already binding-side) or `check-extracted-entries.js` (it synthesizes `binding.props`/`shown`; `checkBinding` internals are the leaf's only code surface).

## Read-first

- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `checkBinding`, `isForm`, CTA rule, docstring
- `.claude/skills/_shared/libraries/component-loader/index.js` — `componentPropsFor`, `required: !member.optional`
- `.claude/skills/_shared/libraries/binding-resolution/index.js` — `bindingPropsOf`, `propBinding`, `valueBlank`, `blankShownCovered`
- `.claude/skills/design-create-compositions/scripts/lib/action-check.js` — pattern copies, UNVERIFIED forms
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — Gate 12/13 CLI boundary
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `synthesize`, two `checkBinding` calls
- `.claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` + `test/action-check-fixtures/` — case layout
- `.claude/skills/dev-build-astro/test/check-extracted-entries/pass-action-literal/` — clone source for the extraction case
- `.claude/skills/design-create-compositions/kit/contracts.md` — CTA rule wording
- Consumer evidence (read-only): `/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators/.claude/skills/design-create-compositions/` — Buffalo's `isForm` hunk, comment and the ported `form-optional-unshown` case

## Interface needed

- `checkBinding`'s internal `shown`, `bindingProps`, `propBound`, `propValues`, `props`, `outside`, `blankSeen`/`emitOnce` — all in scope at the CTA-rule block; no signature change.

## Criterion checklist and proofs

### C1 — optional unshown `action?`/`submitLabel?` ⇒ 0 findings through both checkers; shown blank `submitLabel` still fails

- Case `form-optional-unshown` (action-check fixtures): `CompSectionForm`, `props={heading ref}`, `shown=["heading"]`; expects exit 0, no findings. On main: sweep emits `blank-shown action` + `blank-shown submitLabel`. Verified against Buffalo's case: identical.
- Case `form-optional-unshown` (check-extracted-entries fixtures): entry carries `heading` only; `shown=["heading"]`; `expectStatus: pass`, `expectIncludes` absent, `expectCount: 0` on findings. On main the sweep emits `blank-shown action`/`submitLabel` (rawEntry blank, `blankShownCovered` does not cover them → reported).
- The "shown blank submitLabel still fails" half is `marker-missing-submit` (edited `shown` keeps the expectation) — kept-case proof under C4.
- Command (both suites): `akrogon run-check --name plan-criteria -- bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` and `akrogon run-check --name plan-extraction-case -- bun run test:check-extracted-entries`. Size: seconds. Rerun: any change to `checkBinding` CTA rule or fixture inputs. Red proof: suite run on the committed test inputs before product code, failing lines recorded below.

### C2 — component-required `action` unshown/unbound/no `outside` ⇒ `blank-shown action`

- Case `form-required-unbound`: new `CompSectionFormRequired.astro` (`interface Props { heading: string; action: string; submitLabel?: string; }`), `props={heading ref}`, `shown=["heading"]`; expects exactly `page1 form blank-shown action design-create-compositions`, exit 1. On main the sweep emits `blank-shown action` **and** `blank-shown submitLabel` → red here too.
- Condition trace (D2): the required-sweep condition must not collapse to `isForm` — `isForm` is false in this case, so a sweep inside `if (isForm)` would emit nothing (the violation). Guard case = this case, temporary violation edit shown red: new-`isForm` line + sweep kept inside `if (isForm)` filtered to `required` → expect `[FAIL] form-required-unbound` (0 findings vs wanted 1). Red output recorded in the run log below; edit discarded before the test commit.

### C3 — formless binding of a form-capable component, valid href + absent paired label ⇒ `blank-shown` (link rule)

- Case `formless-link-unpaired-label`: new `CompSectionFormCta.astro` (`interface Props { heading: string; ctaText?: string; ctaHref?: string; action?: string; submitLabel?: string; }`), `props={heading ref, ctaHref literal "/page1/"}`, `shown=["heading"]`; expects exactly `page1 form blank-shown ctaText design-create-compositions`, exit 1. Stem `cta` → paired label `ctaText` only (`submitLabel` does not start with `cta`; LABEL_PROP pair rule). On main: `isForm` true → `blank-shown action`+`submitLabel`, no `ctaText` → red.

### C4 — `form-unwired` and `marker-missing-submit` keep expected findings

- Buffalo edits (D5) keep both expected sets; both pass on main and under the new rule because their findings come from the unconditional `shown` loop — observed in temp run T2 (`isForm` props-only still emitted them).
- Condition trace for the `isForm` arms (both reach the branch only through components that carry `href` props): shown-arm guard = `form-shown-branch` (T2, props-only `isForm`, `[FAIL]` on extra `blank-shown ctaText`); props-arm guard = `form-bound-unshown` (T3, shown-only `isForm`, `[FAIL]` on `blank-shown ctaText`). Sweep-placement guard = T1 (sweep inside `if (isForm)` → `form-required-unbound` 0 findings). Required-filter guard = T4 (filter dropped → all four narrowing cases re-fail).

### C5 — replay verdicts hold (composition-spine, writer-proof, client-voice-spine, binding-checks, landing-composition)

- `bun test --isolate` over the five recorded-replay suites. Inspected replay inputs: no replayed component Props carries `action`/`submit` (composition-spine family, writer-proof, client-voice-spine `needs-creation` maps with empty `astroComponent`, landing-composition synthetic map), so `isForm` is identically false and the sweep is empty; the design's `internal-gate-function` suite does not touch `checkBinding` and is not in the brief's proof list. Verdict flips are impossible from the diff; a flipped verdict goes to the operator, never a recording edit (leaf-review-D P7). Command: `akrogon run-check --name plan-replays -- bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/writer-proof.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/binding-checks.test.ts ./.claude/hooks/tests/landing-composition.test.ts`. Size: minutes. Rerun: any `checkBinding` change; these are recorded-output replays — consumers replay the recording's inputs, no model stage.

## Checklist (waves)

All product code is one file; the run is serial-solo (single-unit wave — implement-issue's rule: A implements the plan itself, no workers).

- **U1** (wave 1, sole unit): `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — D1–D4. Owns: `candidate-binding.js` (`checkBinding` CTA rule + `isForm` line + comment + docstring line if the Props-scan wording is affected — the docstring is reviewed, it stays neutral). Shared test resource: none beyond the repo. Depends on: none.

Fixture/test files (planner-written, committed before product code — commit `80f2245ce`):
- `test/action-check-fixtures/cases/{form-unwired,marker-missing-submit}/composition.json` (edits, `Test-Change` trailers)
- `test/action-check-fixtures/cases/{form-optional-unshown,form-required-unbound,formless-link-unpaired-label,form-bound-unshown,form-shown-branch}/` (new dirs)
- `test/action-check-fixtures/components/{CompSectionFormRequired.astro,CompSectionFormCta.astro}` (new)
- `test/check-extracted-entries/form-optional-unshown/` (new)

## Doc lines

No agent or human doc is affected: contracts.md's CTA/action-function lines already describe binding-side outcomes; forms-provision.md and compute-batch-assignments.md already define form-bearing binding-side. `candidate-binding.js`'s docstring is code-comment, reviewed for accuracy under D4.

## Credentials

`akrogon status` shows `env_names: []` — nothing required, no grants (grants[] empty, no paid/live operation).

## Proof log

All runs on the test commit `80f2245ce` over pristine product code (main's `checkBinding`), except the T-runs which carry the named temporary violation edit (each discarded before the commit).

- `check plan-criteria: 1 implementation/check-plan-criteria-1795258468154-956322.log` — `bun .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js`, exit 1 on the pristine code: `[FAIL] form-bound-unshown` (`blank-shown submitLabel` vs 0 wanted), `[FAIL] form-optional-unshown` (`blank-shown action`+`submitLabel` vs 0), `[FAIL] form-required-unbound` (extra `blank-shown submitLabel`), `[FAIL] formless-link-unpaired-label` (`blank-shown action`+`submitLabel` vs wanted `blank-shown ctaText`). All four new narrowing cases red on main; `form-shown-branch` and both edited cases pass (kept-case proof).
- `check plan-extraction-case: 1 implementation/check-plan-extraction-case-1795258479516-957937.log` — `bun run test:check-extracted-entries`, exit 1: `[FAIL] form-optional-unshown` (exit 1 vs pass: `plumbing form blank-shown action dev-extract-batch`, `plumbing form blank-shown submitLabel dev-extract-batch`). Extraction side red on main.
- `check plan-t1-sweep-gated: 1 implementation/check-plan-t1-sweep-gated-1795258504545-965053.log` — T1 violation (new `isForm`, sweep kept inside `if (isForm)` with required filter): `[FAIL] form-required-unbound` exit=0 findings=[] vs wanted `blank-shown action`. Proves the sweep must run unconditionally. (First T1 attempt crashed every case on `shown` used before declaration — proof that `isForm` must move inside the CTA block; log `check-plan-t1-sweep-gated-1795258491885-962262.log`.)
- `check plan-t2-shown-arm: 1 implementation/check-plan-t2-shown-arm-1795258582408-981577.log` — T2 violation (`isForm` = `binding.props` only, sweep hoisted+filtered): `[FAIL] form-shown-branch` extra `blank-shown ctaText`. Proves the `shown` arm; `form-unwired`/`marker-missing-submit` stay green (findings come from the shown loop).
- `check plan-t3-props-arm: 1 implementation/check-plan-t3-props-arm-1795258589237-982280.log` — T3 violation (`isForm` = `shown` only): `[FAIL] form-bound-unshown` `blank-shown ctaText` vs 0. Proves the `binding.props` arm.
- `check plan-t4-required-filter: 1 implementation/check-plan-t4-required-filter-1795258598698-985091.log` — T4 violation (required filter dropped): all four narrowing cases `[FAIL]` with `blank-shown submitLabel`/`action` re-appearing. Proves the `props[name].required` filter.
- `check plan-criteria-clean: 1 implementation/check-plan-criteria-clean-1795258608420-988080.log` — post-revert control: same four reds, `form-shown-branch` green; the committed fixture state is red only on the new-behavior cases.
- `check plan-replays: 0 implementation/check-plan-replays-1795258672203-991503.log` — the C5 replay command, 330 pass 0 fail on pristine code. First attempt failed `Cannot find package 'js-yaml'` — worktree `node_modules` was absent; fixed by the configured setup `bun install --frozen-lockfile --backend=copyfile` (implement runs the same `checks.cheap` step, no plan change).

Grant/count lines: no grants, no paid or live launches (local bun runs only).
