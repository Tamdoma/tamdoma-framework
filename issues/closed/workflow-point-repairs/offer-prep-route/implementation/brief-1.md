# Brief 1 — validator refusal + validator tests (plan D2, D6 part 1)

## 1. Goal

Add the bound-`offer_slug` refusal to `.claude/hooks/validation/validate-handoff-schema.ts` and extend `.claude/hooks/tests/validate-handoff-schema.test.ts` so plan done-criteria 1 and 3 are proven at validator level. Implements plan decisions D2 and D6(1).

## 2. Acceptance criteria

1. A `dev-build-astro` handoff with `route: 'data-extraction-prep'` and `inputs.offer_slug: 'offer-b'` fails validation with an error string containing `offer-route-required` and `offer-data-extraction-prep`.
2. A `dev-build-astro` handoff with `route: 'offer-data-extraction-prep'` and all reservation inputs present (`offer_slug`, `workspace`, `output_path`, `form_intake_path`, `variants`) produces no `offer-route-required` error and no `Missing required input` for those five keys. This case is green only once the sibling unit's route+manifest lands; write it anyway — the lane goes green after both wave-1 commits.
3. Same handoff minus `variants` fails with `Missing required input: variants`; minus `form_intake_path` fails with `Missing required input: form_intake_path`. (One parametrized or two cases; at minimum cover `variants` and `form_intake_path`.)
4. A `dev-build-astro` `route: 'data-extraction-prep'` handoff with no `offer_slug` and the skill's existing required inputs supplied produces no `offer-route-required` error and no `Missing required input: workspace`. This proves criterion 1's validation half and must fail at HEAD (today `prep/offer-reservation` is on the route and `workspace` is required) — record the fail-before output, then it goes green when the sibling unit's route map lands.
5. `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` (~line 1781-1810): the entry `dev-build-astro/prep/offer-reservation.inputs.optional.output_path` becomes `dev-build-astro/prep/offer-reservation.inputs.required.output_path`. Green only after the sibling manifest change; still make it now.
6. All other existing expectations in the file keep passing unchanged.

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` — `validateRouteContracts` (~:1380-1408), `resolveEffectiveInputManifest` (~:1197), `validateManifestInput` (:875-897, error string `Missing required input: <key>`), imports block (:11-50)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `validateHandoffSchema` helper (:121-127), `makeValidHandoff` (:140), manifest-matrix table (:4441), `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` (:1781+)
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` — current frontmatter inputs block
- `.claude/skills/dev-build-astro/SKILL.md` — routes map (:255+)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `validate-handoff-schema.ts`: inside `validateRouteContracts`, after `resolveRouteEntries` and the `phase-route-unknown` check (~:1401-1405), add:

```ts
if (
  h.skill === 'dev-build-astro'
  && route === 'data-extraction-prep'
  && typeof h.inputs?.offer_slug === 'string'
  && h.inputs.offer_slug.trim() !== ''
) {
  errors.push('offer-route-required: inputs.offer_slug is bound but route data-extraction-prep does not reserve offers; use route offer-data-extraction-prep');
}
```

- `validate-handoff-schema.test.ts`: new test cases beside the existing route/manifest cases (use the file's own `validateHandoffSchema` + `makeValidHandoff`/`assertContains` helpers; the file runs against the real skill registry, so `skill: 'dev-build-astro'` + `route` in the handoff is enough — look at how ~:2768/:2785 pass `route: 'default'`). Reuse `handoffValidator.validateHandoffSchema` with `VALIDATION_CONTEXT` for blueprint-mode shape or the direct-mode call at ~:2785 — pick whichever the file already uses for `dev-build-astro` with a `route` field, and copy that pattern exactly.
- No other files. You own: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`.

## 5. Do-not

- Do not touch `resolveEffectiveInputManifest` (~:1197) or any union-manifest code — the design locks it unchanged. Reason: locked design. Exception: a revised brief from A.
- Do not reject `offer_slug` on any route other than `data-extraction-prep`, and do not require `offer_slug` anywhere — join-mode handoffs legitimately carry it on later routes. Reason: join mode is the working design. Exception: none.
- Do not change existing assertions other than the one bindings-matrix line in criterion 5. Reason: every existing expectation pins live behavior. Exception: a cited test failure showing the expectation was already wrong.
- Do not create new test files. Reason: repo convention extends `validate-handoff-schema.test.ts`. Exception: none.
- If the acceptance criteria contradict what the code actually does, return a mismatch with evidence instead of changing scope. Exception: a revised brief authorizes it.

Reasons and exceptions restated: the union validator is a locked surface, route scoping protects join-mode routes, existing assertions pin live behavior, tests extend the existing file; the only authorized changes are inside this brief or a revised one.

## 6. Ordered steps

1. Read the read-first files. (~5 files)
2. Write the four new test cases (criteria 1-4) + the bindings-matrix edit (criterion 5). Run them; record which are red at HEAD (expect case 2 partially green-red, case 4 red on `workspace`, matrix line red) and paste the fail-before output into your report.
3. Add the validator check. Re-run the file; case 1 must be green immediately.
4. Run the full test file and report which cases remain red pending the sibling unit (expected: anything requiring the offer route or new manifest). State that explicitly in your report — do not "fix" by editing skill files.

Advisory size: ~2 files, under 20 turns.

## 7. Commands

```bash
export AKROGON_BASE=e715b9961b4aeefc8082370757541afa453219b7
: "$AKROGON_BASE" && bun run hooks:parity && bun run contracts:verify
```

Plus, for iterating on your own changed tests (cheaper, run freely):

```bash
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts
```

## 8. Done-when, evidence and report

Done when the validator refuses bound `offer_slug` on `data-extraction-prep` naming `offer-data-extraction-prep`, the new test cases exist and pass to the extent the sibling unit's output permits (state which are pending), and no existing expectation regressed. Commit only your two files on this worktree's HEAD with a `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added offer-route and manifest cases; bindings-matrix entry moved optional→required for prep/offer-reservation; no existing expectation changed` trailer (and the `Test-Change:` trailer applies because `src/test-files.ts` matches `.claude/hooks/tests/**`; keep it as the final trailer block). Report the commit SHA.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
