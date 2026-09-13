# Implementation report: strip-removed-field

## Changed files and reasons

- `.claude/hooks/validation/validate-handoff-schema.ts` — added `inputs-subroutines-removed` check in `validateHandoffEnvelope` beside `handoff-subroutines-removed`, guarded by `isRecord(h.inputs)` (D3).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — one test posting a `test-verify` direct-mode handoff with `route: 'css-output'` and `inputs.subroutines: ['verify/css-output-coverage']`, asserting the named error (D4).
- 47 markdown files under `.claude/skills/` — rewrote every `handoff.subroutines` mention to resolved-route wording; both dispatch branches preserved (D1).
- 29 of those files — deleted `- key: subroutines` manifest entries under `inputs` (D2).
- Additional prose residue fixed by B after worker pass: `admin-bootstrap-operator-ds` optional-input bullet; `dev-anonymize-dom` SKILL + quickref; `dev-cf-domain-purchase` optional-input bullet; `arch-create-analytics-config/kit/contracts.md` field row; `test-content-quality` catalog use-when; `write-content` 12 catalog rows (`subroutines: [units/x]` → `write-batch` `work.items` `unit_type`); `design-create-mockup/kit/orchestration.md` parallel-flow diagram + handoff bullet; `design-create-components/subroutines/prep/compute-batch-assignments.md`; `meta-create-skill/kit/unit-subroutine-template.md`; `meta-update-skill-subroutines/libraries/dispatcher-contract.md`; `test-audit-deliverable/subroutines/prep/compute-check-batches.md` dead batch-YAML key; `admin-design-mini-blueprint` SKILL + quickref phase-plan examples (`subroutines:` → `route:`); `meta-create-extension` intent-normalization phase field list (`subroutines` → `route`); `meta-create-skill` SKILL + orchestration plural-target wording; `meta-create-skill`/`meta-update-skill-subroutines` feature-subroutine-template frontmatter examples; `when: {subroutines: ...}` examples in `_template`, `skill-template`, `partitioned-skill-template`, `meta-update-skill-subroutines` re-keyed to `route`.

## Representative rewritten blocks (criterion 3)

test-verify (non-empty `default` route), `:99`, `:117`, `:200-202`:

> This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

> 4. If the resolved route carries no entries, local-plan from the objective and resolved inputs before choosing an advertised verification route.

> When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.
>
> When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

test-audit-journey-strategy (`default: []`), `:240-242`:

> If the resolved route carries entries, read each target in array order and execute only those targets inline.
>
> If the resolved route carries no entries, route `scope` through the dispatch map above. Read the selected `subroutines/<partition>/<name>.md` file and execute it inline with the validated handoff.

test-audit-technical-seo (named routes `setup`/`crawl`/`analysis`/`planning-ecommerce`), `:361-363`:

> When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.
>
> When the resolved route carries no entries, local-plan from `handoff.objective`, `handoff.inputs.scope`, and resolved inputs:

## Tests run

- `grep -rln 'handoff\.subroutines' .claude/skills --include='*.md'` → no output, exit 1 (criterion 1)
- `grep -rn -B1 'key: subroutines' .claude/skills --include='*.md'` → no output, exit 1 (criterion 2)
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → red before validator change (1 fail: `inputs.subroutines is rejected with inputs-subroutines-removed`), green after: 269 pass, 0 fail (criterion 5)
- `bun run skills:scan` → exit 0, `compliant=79 exempt=0 failures=0 shape_findings=0 regressions=0 orphans=0` (criterion 4)
- `bun run hooks:selftest` → 1330 pass, 0 fail (criterion 6)
- `bun run hooks:typecheck` → exit 0 (criterion 6)
- `test_changed` (`AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec`, `bun run hooks:parity && bun run contracts:verify`) → parity 13 pass/0 fail; `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio` subroutines, unrelated)

## Known limitations

- `variants[].when: {subroutines: [...]}` conditions in `dev-build-astro/SKILL.md` and `write-content/SKILL.md` are dead: `subroutines` is neither a valid input nor a top-level handoff field, and the variant matcher cannot express resolved-route-entry matching. Re-keying to `route` would not restore per-subroutine semantics. Recorded for the chart; design excludes other handoff-contract-gaps decisions.
- Executable consumers `_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts` and `design-bootstrap-image-slots/scripts/run-bootstrap.mjs` still read `handoff.subroutines`; recorded chart follow-up per design.
- Extension `contributions[].subroutines` is a live schema field (`extension.schema.yaml:102`), untouched.
- Until sibling leaf `plural-residue-guard` lands, nothing blocks reintroducing the field in skill markdown.

## Unverified criteria

None.

## Repair round 1 (check.fix)

- F1 fixed: `meta-update-skill-subroutines/libraries/dispatcher-contract.md` spawn example now uses `route: default` (a declared route) instead of `route: spec/validate-schema` (a subroutine target that resolves to `[]`). Commit c831f700c.
- Verification: `bun run skills:scan` exit 0 (79 compliant, 0 regressions); `bun run hooks:selftest` 1330 pass/0 fail; `bun run hooks:typecheck` exit 0.
- Before: 6dcffbaa1 → After: c831f700c.

## Repair round 2 (check.fix)

- F2 fixed: `_shared/common-boilerplate.md` unit-execution exception now enumerates the real signals from `dispatchCarriesUnitEvidence` (`validate-parallel-execution.ts:365-371`): `work.items`, `inputs.unit_spec_path`, or a resolved `units/*` route entry. Removed `inputs.batch_assignments_path` and `batch/*` entries, which are not evidence post-D9. Commit 114abb058.
- Verification: `bun run skills:scan` exit 0 (79 compliant, 0 regressions); `bun run hooks:selftest` 1330 pass/0 fail; `bun run hooks:typecheck` exit 0.
- Before: c831f700c → After: 114abb058.
