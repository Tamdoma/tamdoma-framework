# Report: sub-brief 2 — handoff-schema skipped_phases + docs

## Changed files and reasons

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - `validateSkippedPhases(h, phaseContext, resolvedPhase, errors)`: direct-mode rejection, `skipped-phases-invalid` shape check, `skipped-phase-unknown` membership check, `skipped-phase-not-prior` index check. Runs only when `phaseContext.phases` and the resolved target phase exist (criterion 1).
  - `declaredPathTemplateRegex` + `absentByDecisionKeys(h, resolvedPhase)`: builds the anchored template regex (normalize, escape literal segments, each `[key]` segment → `[^/]+`) and returns keys whose `h.inputs[key]` string matches its phase-declared path (criterion 2).
  - `validateManifestInput` / `validateInputsAgainstManifest` / `validateManifestInputs`: thread `absentByDecision`; set membership joins the `forwardPath` computation so a missing declared-path input takes `validateForwardPathInput` (security checks only). Array `items_type: path` items untouched.
  - `validateVerifiedInputs(h, manifest, errors, warnings, absentByDecision?)`: exempts set keys from `enforceEntry` and from `manifestHasVerifiableEntries` (criterion 3).
  - `validateRouteContracts` returns `{ entries, phase }`; single caller destructures both (criterion 4).
  - New import: `escapeRegex` from `./validate-spec-path`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: new nested `handoff-schema-skipped-phases` describe inside `handoff-schema-subroutine-contracts` (reuses `createPlaceholder`, `resolvedEffectivePhases`, temp project root). Fixture: `[mockups, component-build, deploy]` phases; `component-build` (skill `design-create-components`) declares `inputs: { chosen_variant_path: '/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/final.html' }`; the skill manifest requires `chosen_variant_path` as `type: path`. 13 new tests.
- `.claude/workflow/orchestrator/blueprint-call.md`: Drive Rule step 2 and Abort Rule now record `skipped_phases` on the next/resuming handoff.
- `.claude/workflow/orchestrator/handoff-schema.md`: `skipped_phases` row in Contextual Fields; new `### Phase Skip Records` section after Delta Handoffs (shape, sequence effect, absent-by-decision, `verified_inputs` exemption).

## Tests run

- Red (before implementation): `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` → 254 pass, 7 fail. Failures: `skipped_phases in direct mode is rejected`, `skipped_phases non-array is rejected`, `skipped_phases with empty or non-string entries is rejected`, `skipped_phases naming an unknown phase is rejected`, `skipped_phases naming the target or a later phase is rejected`, `declared-path input missing on disk passes as absent by decision with a skip record`, `absent-by-decision keys are exempt from verified_inputs listing`.
- Green (after implementation): same command → `261 pass, 0 fail, 652 expect() calls`.
- Typecheck: `bun x tsc@5.9.3 --noEmit -p tsconfig.hooks.json` → clean (no output). `bun run hooks:typecheck` unavailable in this worktree (no node_modules).
- Changed-test command: `AKROGON_BASE=aadfaff6fa93f95990818268c6caba8a0c3703ca bun run hooks:parity` → `36 pass, 0 fail`; `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only).

## Known limitations

- Absent-by-decision relaxes any declared-path input missing on disk while a skip record exists; it does not attribute the missing path to a specific skipped phase (recorded plan limitation — blueprint phases declare no outputs).
- `skipped_phases` shape/membership checks are skipped when the target phase fails to resolve, per criterion 1; the handoff already fails on `phase-not-in-blueprint`.

## Unverified criteria

None. Criteria 1–6 verified: field validation errors, absent-by-decision pass/fail pair, `verified_inputs` exemption, `validateRouteContracts` signature, doc edits, red-then-green tests with existing tests green.
