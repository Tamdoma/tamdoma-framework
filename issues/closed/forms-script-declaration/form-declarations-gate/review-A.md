# Review A — form-declarations-gate, check.review

- Base: `1102819a59d74e401c739cbada46c440d558417b` (origin/main)
- Reviewed head: `59cc4846e28f60591504f233e23def277fcfe8c6`
- Commits: `898139467` tests (red-first), `95c10858` gate port + row + required input + gate docs, `59cc4846` refusal-case correction.

## Verdict: ready

## Evidence

Diff inspected file by file (`git diff origin/main...HEAD`, 8 files, +339/-13) against `diff` with Buffalo `f772a0b07` source at `/tmp/buffalo-verify-form-declarations.js`: the script is byte-identical except the two dated corrections — `yaml.load` inside `try` returning `FORMS_YAML_INVALID:<path>` with the parse message, and a null/non-object row guard returning `FORMS_YAML_INVALID`. `FORMS_YAML_INVALID` is never thrown (criterion 2); the temp-stub red at planning showed both violations producing `YAMLException`/`TypeError` stacks.

Checks I ran:

- `check c1-sb-forms-declaration: 0` — 17/17: self-test covers all seven finding codes; two spawned cases assert `FORMS_YAML_INVALID` + non-zero + no stack (`\n\s+at `, `Uncaught`, `YAMLException` all absent); landing case runs the real `declare-forms.ts --offer-slug` and gate against a synthetic published dist (`.build-origin.json`/`build_id` pair), shortened manifest fails `FORM_UNDECLARED:/offer-a/v/b`.
- `check c4-gate-binding: 0` — 30/30 (gate-input-scope + live-list + replay): live-list binds `forms_path`, runs the gate only on build-verify, row case pins `routes: ["build-verify"]` + `artifacts: []`; replay keeps exclusion.
- `check c5-validate-handoff-green: 0` — 299/299: direct-mode build-verify handoff with all required inputs but `forms_path` is refused with the sole missing-required error naming `forms_path`.
- `akrogon verify` on `59cc4846e`: green (cheap suite incl. `test:sb-forms-declaration`, typechecks, scans, lint).
- `check review-binding-census: 0` — 299/299 across `receiving-contract-draft`, `producer-consumer-bindings`, `gate-input-sources`: draft/admission required-key parity holds (blueprints all bind `forms_path` on `development-build-verify`), every shipped placeholder has a binding source on every gate route.
- `check review-adjacent-suites: 0` — 70/70 across `deferred-gates-enable`, `blueprint-phase-split`, `inject-context`: `liveFour` subset unaffected; blueprint phase `forms_path` bindings intact.

## Findings

None. Fixes: none. Nits: none. Operator actions: none.

Notes for the record:

- Criterion 1's script-written-manifest half is exercised by the landing case (real `declare-forms.ts` CLI output piped to the real gate), which also supplies criterion 3 — one test proves several criteria, as planned.
- The two-line `verify()` divergence from Buffalo is exactly the locked correction set; no third difference exists (`diff` clean otherwise).
- `post-build-gate.md` names the gate, all seven findings and both producers (`finalize/forms-declaration`, `prep/forms-provision`) in its bullet, checklist row and two recovery rows — criterion 6.
- `gate-input-scope` c6 census stays the regression net for `artifacts: []`; the row's `${dist_root}` is directory-shaped, so the key is required.
- Test-Change trailers on `898139467` and `59cc4846` cover every changed test file.
