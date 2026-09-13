# Plan: empty-park-shape

## Read first

- `issues/open/workspace-state-parks/empty-park-shape/brief.md` — done-criteria 1-7.
- `issues/open/workspace-state-parks/empty-park-shape/design.md` — locked decisions; owned surfaces.
- `.claude/schemas/resume-state.schema.yaml` — current 1.2.0 contract; `required_fields` and `parked_handoff_role` enum.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `validateFrontmatter` required-field loop (~line 185) and field-rules loop; resume-state version gate at ~line 168.
- `.claude/hooks/validation/freshness-predicates.ts` — `ResumeStateFrontmatter`, the four parked predicates, `evaluateResumeReadiness` chain.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `validateResumeDispatch` reentry secondary assertion at ~line 369.
- `.claude/hooks/tests/pretool-agent.test.ts` — `resume-state-contract` describe block (lines ~180-1115): fixture writers `writeResumeState`/`writeHandoff`/`writeWorkspaceState`, all existing verdict cases.
- `.claude/skills/admin-create-resume-state/SKILL.md` — inputs manifest, Step 2, Step 3, halt table.
- `.claude/skills/admin-create-resume-state/kit/quickref.md` — decision tree and required-evidence list that currently assume a handoff candidate always exists.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — park steps 2-3, resume step 4.
- `.claude/workflow/orchestrator/startup.md` — step 4 (~line 157) asserts path/digest verification for every park.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `variantConditionMatches` (~line 704) and `manifestHasVerifiableEntries` (~line 896): `inputs.variants` is the existing conditional-required mechanism.
- `learnings/LESSONS.md` — verbatim-assertion and sibling-doc-claim lessons apply directly (see D7, D8).

## Decisions

- **D1 — Schema 1.3.0, conditional requirement expressed declaratively.** Bump `version` to `"1.3.0"`, add `"1.3.0"` to `_schema_version.values`, add `"empty"` to `parked_handoff_role.values`. Remove `next_phase_handoff_path` and `next_phase_handoff_digest` from `required_fields`; give each field rule `required_unless: {field: parked_handoff_role, in: ["empty"]}` and `forbidden_when: {field: parked_handoff_role, in: ["empty"]}`. `next_phase_dispatch_cue` stays in `required_fields`. `required_unless` keeps both fields required for absent roles and for every pre-1.3.0 document, so 1.0.0/1.1.0/1.2.0 verdicts are unchanged (criterion 3). No `archive` field — retention owns that on top of 1.3.0.
- **D2 — Validator gains two generic rule keys.** In `validate-yaml-frontmatter.ts` `validateFrontmatter`, after the `required_fields` loop: for each field rule, evaluate `required_unless` (error `Missing required field: <field> (parked_handoff_role: "<value>")` when absent and the referenced field's value is not in `in`) and `forbidden_when` (error `<field>: must be absent when parked_handoff_role is "empty"` when the value is not `undefined` and the condition matches). `null` counts as present for `forbidden_when` and as absent for `required_unless`. The condition object shape is `{field: string, in: string[]}`; ignore malformed rules (schema is repo-authored, not external input).
- **D3 — Predicates branch on role; parked fields become optional.** `ResumeStateFrontmatter.parked_handoff_role` gains `'empty'`; `next_phase_handoff_path` and `next_phase_handoff_digest` become `string | undefined`. Add `ParkedResumeStateFrontmatter` (`Omit` + required path/digest) and an `asParkedResumeState` type guard that returns null when either field is missing. `evaluateResumeReadiness` runs artifact, `prepared_at_fresh` and `last_green_verdicts_consistent` for every role; when `parked_handoff_role !== 'empty'` it runs the guard, fails `parked_handoff_shape` naming `resume-state.md` and the role when the guard returns null, then runs the four parked predicates against the narrowed value. The four parked predicates keep their names and verdict strings; they take the narrowed parked state (or explicit `handoffPath`/`digest`/`role` parameters — implementer's choice, whichever is the smaller diff).
- **D4 — Refusal text names artifact and shape.** `predicateResumeStateArtifact` prefixes schema failures with the artifact path (`resume-state.md at <path>: <schema message>`). Combined with D2's role-naming message this satisfies criterion 4's "names resume-state.md and the role" for the missing-digest case. In `validate-orchestrator-work.ts`, guard the `reentry_reference` secondary assertion with `asParkedResumeState` (exported) or an inline presence check so the optional fields typecheck; behavior unchanged.
- **D5 — Skill manifest uses `inputs.variants`, not a weaker `optional`.** Move `next_phase_handoff_path` from `inputs.required` to `inputs.variants` with `when: {parked_handoff_role: [armed_gate, reentry_reference]}`. This is the existing conditional-required mechanism enforced by `validateHandoffSchema` and `activeRequiredEntries`, so a missing path for a non-empty role fails at handoff validation, before the skill's Step 2 halt. `parked_handoff_role` stays required; its description gains `empty`. `verified_inputs` enforcement is unaffected (`manifestHasVerifiableEntries` scans variants).
- **D6 — SKILL.md procedure.** Step 2: for `empty`, require `next_phase_handoff_path` to be absent (a supplied path is contradictory → `HALT: INVALID_HANDOFF`); keep `MISSING_NEXT_HANDOFF_CANDIDATE` for `armed_gate`/`reentry_reference`; extend the role list to three. Step 3: write `_schema_version: "1.3.0"`; `next_phase_handoff_path`/`next_phase_handoff_digest` listed as required only for non-empty roles and omitted for `empty`; add the self-validation sentence — after writing, validate the artifact against `.claude/schemas/resume-state.schema.yaml` and halt `INVALID_ARTIFACT` on failure before `DONE`. Halt table gains `INVALID_ARTIFACT`. Update `kit/quickref.md` decision tree and required-evidence list for the three shapes (same skill directory; leaving it stale contradicts the edited SKILL.md).
- **D7 — Runbooks name the empty shape.** `compact-boundary-resume.md`: park step 2 documents `empty` (nothing queued, no handoff candidate, no path/digest); resume step 4 scopes path/digest/role verification to non-empty roles. `startup.md` step 4 gets the same scoping clause — the existing runbook contract test asserts identical resume obligations in both files, and leaving startup.md's unconditional "verify path, digest" claim live is the sibling-doc-claim failure mode.
- **D8 — Tests live in the existing owner file.** All new cases go in `pretool-agent.test.ts`'s `resume-state-contract` block using its fixture writers; extend `writeResumeState` with an `empty`-shape option (omit path/digest lines) and `parkedHandoffRole: 'empty'`. Forced edits to existing assertions: the two version-list messages become `[1.0.0, 1.1.0, 1.2.0, 1.3.0]`; `resume schema rejects unsupported versions` moves to `1.4.0`; `parking skill authors accepted decision provenance artifacts` asserts `_schema_version: "1.3.0"`. No other existing case changes (criterion 3).

## Interfaces

- `ResumeStateFrontmatter.parked_handoff_role?: 'armed_gate' | 'reentry_reference' | 'empty'`; `next_phase_handoff_path?: string`; `next_phase_handoff_digest?: string`.
- `ParkedResumeStateFrontmatter` = `ResumeStateFrontmatter` with required `next_phase_handoff_path: string` and `next_phase_handoff_digest: string`; `asParkedResumeState(s): ParkedResumeStateFrontmatter | null` exported for `validate-orchestrator-work.ts`.
- Schema field-rule keys: `required_unless: {field, in: [...]}`, `forbidden_when: {field, in: [...]}`.
- Skill manifest: `inputs.variants[0].when.parked_handoff_role: [armed_gate, reentry_reference]` gating `next_phase_handoff_path`.

## Ordered checklist

1. `.claude/schemas/resume-state.schema.yaml` — D1.
2. `.claude/hooks/validation/validate-yaml-frontmatter.ts` — D2.
3. `.claude/hooks/validation/freshness-predicates.ts` — D3, D4 (message prefix).
4. `.claude/hooks/validation/validate-orchestrator-work.ts` — D4 (narrowing guard).
5. `.claude/skills/admin-create-resume-state/SKILL.md` — D5 manifest, D6 steps/halt table.
6. `.claude/skills/admin-create-resume-state/kit/quickref.md` — D6.
7. `.claude/workflow/orchestrator/compact-boundary-resume.md` and `.claude/workflow/orchestrator/startup.md` — D7.
8. `.claude/hooks/tests/pretool-agent.test.ts` — D8 plus new cases below.

## Acceptance criteria → tests

- C1: 1.3.0 `empty` fixture (no path, no digest) passes `validateResumeDispatch`/`dispatchResult()` → allowed.
- C2a: 1.3.0 `armed_gate` without digest → `validateYamlFrontmatter` rejects, message names `next_phase_handoff_digest` and `armed_gate`.
- C2b: 1.3.0 `empty` with `next_phase_handoff_path` (and separately digest) → rejects, message names the field and `empty`.
- C3: all existing 1.0.0/1.1.0/1.2.0 cases unchanged and green (only the three forced assertion edits in D8).
- C4: missing digest under `armed_gate` blocks dispatch; message contains `resume-state.md` and `armed_gate`. Malformed artifact, unreadable path, digest mismatch cases stay green.
- C5: feed `validateYamlFrontmatter` a 1.3.0 artifact missing `next_phase_dispatch_cue` → rejected; assert SKILL.md Step 3 names the self-validation and the halt table contains `INVALID_ARTIFACT`; assert SKILL.md and both runbooks name `empty` (runbook loop mirrors the existing re-grounding test).
- C6: schema enum contains 1.3.0; the predicates' accepted-version list is the same enum consumed via `validateYamlFrontmatter` — one edit covers both halves of the criterion.
- C7: `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify` exit 0; also `bun run hooks:typecheck` for the optional-field narrowing.

## Verification

- `bun test --isolate ./.claude/hooks/tests/pretool-agent.test.ts`
- `bun run hooks:selftest && bun run hooks:parity && bun run contracts:verify && bun run hooks:typecheck`

## Open limitations and notes for review

- The `parked_handoff_shape` assertion in `evaluateResumeReadiness` is unreachable in practice — schema validation inside `predicateResumeStateArtifact` rejects missing path/digest first. It exists for TypeScript narrowing and fail-closed depth, per the design's "asserted present by the predicate chain."
- `startup.md` and `kit/quickref.md` are edited beyond the design's owned-surfaces list; both carry claims that become false under the `empty` shape (unconditional path/digest verification; decision tree that halts when no candidate exists). Flagged for review per the sibling-doc-claim lesson.
- `reentry_redispatch` path-before-digest matching remains a known limitation (existing code comment), unchanged.
- Dependency `remaining-module-tests` is merged at base `247b664`; no ordering constraint remains inside this leaf.
