# Review A: binding-form-rule

## Scope

- Base: `45c0e04784eb0e6f1627c743f91f0a9be7fad71b` (origin/main)
- Reviewed head: `fe1369b88fa866a7e104441668274d5677351a38`
- Diff: `candidate-binding.js` (product) + action-check/extraction fixture cases (tests committed `80f2245ce2`)

## Verdict: ready

No Fixes, no Nits, no operator actions.

## Findings per criterion

1. `isForm` = `shown ∪ bindingProps` keys matching `ACTION_PROP|SUBMIT_PROP`, inside the CTA block — matches plan D1 and the Buffalo hunk; `shown` is in scope there (the pre-move placement crashes, as the planning T1a run proved). Optional unshown form props give 0 findings through both checkers (`form-optional-unshown` x2 green; same case failed on base, `check-plan-criteria`/`check-plan-extraction-case` logs).
2. Sweep hoisted unconditional, filtered to `props[name].required`, honoring `outside` — criterion 2's only sound reading; `form-required-unbound` emits exactly `blank-shown action`. Verified the sweep runs before `if (isForm)` so required-catch holds on formless bindings.
3. Link branch unchanged; `formless-link-unpaired-label` emits `blank-shown ctaText` via bound optional `ctaHref` — correct stem-pairing (cta→ctaText only, submitLabel excluded).
4. `form-unwired`/`marker-missing-submit` `shown` edits port Buffalo verbatim; expectations identical — green both on base (shown-loop findings) and head.
5. `isForm` arm guards present and proven: `form-bound-unshown` (props arm, binds `ctaHref` so the branch choice is observable) and `form-shown-branch` (shown arm). T2/T3 violation runs in plan.md's proof log show each arm missing re-fails — the cases catch their named violation, no mutation theater.
6. Replay suites: 330/330 on the committed head (`check-impl-replays`); inspected replay inputs carry no action/submit Props — no verdict flip reachable. `akrogon verify` green on `fe1369b88`.

## Checks

- No `AREA.md` or doc files in the diff; docs that describe the CTA rule (`kit/contracts.md`, `composition-validator.md`, `forms-provision.md`) state binding-side outcomes that remain accurate — no documented behavior changed.
- `Test-Change:` trailers present on the two edited existing fixture files.
- No test mocks the unit; all new cases are CLI-boundary fixtures, the smallest real boundary.
- Model-choice reading: none needed — all criteria are mechanical.
- Grant audit: no grants, no paid or live launches; count lines consistent (zero).
- No lessons touched.

## Evidence

`implementation/report.md`, run-check logs under `implementation/` (impl-criteria/impl-extraction/impl-replays all `check ...: 0`), `verify leaf fe1369b88f: green`.
