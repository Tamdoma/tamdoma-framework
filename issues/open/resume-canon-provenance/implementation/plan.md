# Implementation Plan

## Inherited Intent Snapshot

Requested change: Make compact-boundary park/resume carry decision *provenance*, so orchestrator judgment calls stop resuming with operator-grade authority.
Execution outcome sought: Schema `1.1.0` carries a `decisions_register` tagged by authority; the validator accepts both `1.0.0` and `1.1.0` **through the full field-validation body**; the parking skill authors classified registers at `1.1.0`; both resume protocols re-ground boundary-touching `judgment` entries and report the verdict before the operator is asked to choose.
Why this implementation matters now: A wrong orchestrator artifact-placement judgment survived a dozen parks/resumes byte-exact and was inherited by six blueprint phases; every integrity check passed while the decision itself was never re-examined.
Constraints and exclusions: Operator authority is final and never re-validated; digest/path/timestamp/`proceed` verification stays byte-exact and untouched; the six-predicate readiness chain is unchanged; no new artifacts, skills, or halt codes; no general per-field, per-version requiredness framework; the placement error itself is a separate seed.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Approve this execution brief; the issue then advances to `I-ready` and `implement-issue` executes the ordered structure below.

## Implementation Scope

- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `validateFrontmatter`: one version-gated required field. The accepted-version set and the resume-state legacy-short-circuit exclusion now come from `main`; see `## Rebase Reconciliation`.
- `.claude/schemas/resume-state.schema.yaml` — `decisions_register` field + `required_fields` entry, `version:` bump to `1.2.0`, `_schema_version` enum widening.
- `.claude/skills/admin-create-resume-state/SKILL.md` — Step 3 authoring contract (including the hardcoded version literal) and Step 5 verification notes.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — `## Resume After Compact` re-grounding step and renumbering.
- `.claude/workflow/orchestrator/startup.md` — `## Session Resume Protocol` mirrored step and renumbering.
- `.claude/hooks/tests/test-resume-state-contract.ts` — fixture-builder extension, one assertion update, the new deterministic cases.
- `.claude/hooks/tests/test-write-lane-reachability.ts` — `VALID_RESUME_STATE` is a preservation target, not an edit target.
- `.claude/skills/admin-create-resume-state/kit/fixtures/` + its `README.md` — one scenario fixture.
- `.claude/docs/reference-index.md` — the `validate-yaml-frontmatter.ts` row description.

## Non-Goals

- No edit to `.claude/hooks/validation/freshness-predicates.ts`. All six predicates, their names, and their failure messages stay exactly as they are; the seventh predicate remains a named follow-up shape only.
- No change to digest, path, timestamp, or `proceed: false` verification.
- No re-validation of `operator_authorizations_carried_forward` or `last_green_verdicts` at any schema version.
- No general per-field, per-version requiredness mechanism in the validator.
- No new halt code in `admin-create-resume-state`; classification shortfall is not a halt condition.
- No mutation of `resume-state.md` during resume.
- No retro-tagging of decisions embedded in existing `1.0.0` prose surfaces.
- No `parked_handoff_role` work; that is the sibling `resume-dispatch-semantics`.

## Rebase Reconciliation

The branch was rebased onto `main` on 2026-07-25 after two siblings landed on the same surfaces. The delta the issue actually contributes changed shape; the outcome it was written to secure did not.

- **Schema version is `1.2.0`, not `1.1.0`.** `resume-dispatch-semantics` merged its own `1.1.0` first, carrying `parked_handoff_role`, `next_phase_dispatch_cue`, `open_items_register`, `operator_authorizations_carried_forward`, and `mini_blueprints_completed`. Re-claiming `1.1.0` for a different field set would have given one version string two contracts, so `decisions_register` lands at `1.2.0` and the `_schema_version` enum reads `["1.0.0", "1.1.0", "1.2.0"]`.
- **The validator rewrite is dropped in full.** `frontmatter-parser-divergence` solved the accepted-version problem generically on `main`: `validateFrontmatter` reads the accepted set from `schema.fields._schema_version.values` and excludes resume-state from the legacy short-circuit via `isLegacy = !isResumeState && ...`. That supersedes this branch's `RESUME_STATE_SCHEMA` / `RESUME_STATE_ACCEPTED_VERSIONS` constants and its eight-helper extraction of the same function. Both are gone; `main`'s structure stands. The extraction was an operator-promoted advisory item (AQ-COMPLEXITY-01, AQ-FUNCTION-SIZE-01), never a contract requirement, so no declared deliverable is lost.
- **The version-gated required field survives, re-expressed.** The single contribution left in the validator is a four-line exemption in `main`'s required-fields loop: `decisions_register` is not required when a resume-state document declares a version below `1.2.0`. It replaces the branch's `1.0.0`-keyed literal with a `compareVersions` bound so `1.1.0` artifacts already on disk stay valid.
- **Runbook legacy wording generalized.** Both protocols now say "pre-`1.2.0` artifacts that carry no decision register" where the brief said "`1.0.0` artifacts"; the re-grounding obligation, report contents, halt consequence, and permanent exclusions are unchanged.
- **Both resume protocols keep `main`'s role verification.** The re-grounding step inserts after `armed_gate` / `reentry_reference` verification rather than replacing it; renumbering follows as planned.

## Deliverables

- Validator accepting `{1.0.0, 1.1.0, 1.2.0}` for resume-state with every accepted version running required-field, pattern, enum, and nested-item validation; every other version hard-failing as today. **Delivered by `frontmatter-parser-divergence` on `main`, not by this branch** — see `## Rebase Reconciliation`.
- Schema `1.2.0` with `decisions_register` (`decision`, `authority`, `evidence` required; `touches_boundary` with explicit `required: false`) and a widened `_schema_version` enum.
- A parking skill that authors `1.2.0` artifacts with classified registers, an anti-laundering prohibition, and classification counts in the park log.
- Identical re-grounding prose in both resume protocols, placed before the operator's choice, with a stated rejected-verdict consequence.
- A deterministic test lane that pins legacy acceptance, the new register shape, and the runbook language — plus one scenario fixture that documents the semantic obligation without claiming to prove it.
- A corrected `reference-index.md` validator row.

## Risks

Severity-ordered. Each names the failure and the smallest check that catches it.

1. **Executing the brief without changing the parking skill's Step 3 version literal.** `.claude/skills/admin-create-resume-state/SKILL.md` `### Step 3: Write Resume State` hardcodes `_schema_version: "1.0.0"`. If only the `decisions_register` wording is added, the sole producer authors legacy artifacts forever, the version gate keeps exempting them, every test stays green, and the issue delivers nothing. Both consultants independently flagged this as the top risk. Catch: the literal edit is a named step below **and** a deterministic assertion that the skill's documented version is an accepted version carrying `decisions_register`.
2. **The legacy short-circuit swallowing resume-state validation.** If `isLegacy` is computed unchanged, `compareVersions('1.0.0', '1.1.0') < 0` is true after the bump and `validateFrontmatter` returns `{ errors: [] }` before any field rule runs; `predicateResumeStateArtifact` delegates its whole schema check there and would report `resume_state_artifact: ok` on an unvalidated artifact. Catch: step 1 makes the branch unreachable for resume-state; step 5's pattern-violating-digest case proves it end to end through the dispatch result.
3. **Writing the digest canary as a mismatch instead of a malformation.** A well-formed digest that does not match the parked handoff is caught by `predicateParkedHandoffDigest`, which recomputes the sha256 itself and never consults the validator — that path passes under the bypass and proves nothing. Only a value violating `^sha256:[a-fA-F0-9]{64}$` exercises the skipped field-rule loop. Catch: the test case below specifies a pattern-violating value explicitly.
4. **Verifying with `hooks:verify` alone.** `hooks:verify` resolves to `hooks:verify:core`, which is typecheck, state-fixture typecheck, selftest, parity, libraries, mojibake, image-prop wiring, and handoff fixtures. It contains neither `test:schema-version-bumps` nor `test:schema-version-gate`, and this change bumps a schema, edits a SKILL.md, and edits the reference index. A green `hooks:verify` here reads as "safe to land" while the schema gate has not run. Catch: the verification block names every command.
5. **Omitting `required: false` from `touches_boundary`.** Nested `item_fields` are required unless the annotation is explicit, so omitting it inverts the operator-settled absent-means-`true` contract into a park-time hard failure. Catch: the case asserting that a `1.1.0` entry omitting the field validates.
6. **Skipping the required-fields loop rather than the single field.** An over-broad exemption for `1.0.0` recreates risk 2 by another route. Catch: the exemption is written as an exact three-term condition; the pattern-violating-digest case is on a `1.0.0` fixture and so exercises the loop it must not skip.
7. **Renumbering the runbooks and leaving stale cross-references.** Both target lists are explicitly numbered; insertion renumbers compact steps 5-6 to 6-7 and startup steps 5-9 to 6-10. Catch: a grep-before-renumber item.
8. **The widened `_schema_version` enum looking like dead code.** After the accepted-set early return, a resume-state document can never reach the field-level enum check to fail on it — but leaving `values:` at `["1.0.0"]` fails every valid `1.1.0` artifact. The redundancy makes it look deletable. Catch: a passing-`1.1.0` case pins it.
9. **Loose runbook language assertions.** The prose lane has no predicate behind it by explicit exclusion, so the language assertions are the only durable proof. A single-word match would pass against a runbook that dropped the obligation. Catch: assert the specific obligations — absence-means-`true`, the three report contents, the halt consequence.
10. **Sibling collision.** `resume-dispatch-semantics` edits the same schema, skill, and runbooks. Catch: this issue lands first; the sibling extends the accepted-version set rather than introducing a second single-version bump.

## Ordered Execution Structure

Seven steps. Steps 1 and 2 form one compatibility unit and must never be separated by other work; commit granularity within that unit is the executor's choice, but **the validator edit is applied and typechecked before the schema `version:` moves**, and the schema's four edits are atomic because the producer gate rejects a changed schema whose top-level `version` did not move.

**Step 1 — Validator (`.claude/hooks/validation/validate-yaml-frontmatter.ts`, `validateFrontmatter`).**

- Add module constants `RESUME_STATE_SCHEMA = 'resume-state.schema.yaml'` and `RESUME_STATE_ACCEPTED_VERSIONS = ['1.0.0', '1.1.0']`. The accepted-set constant is the sibling issue's single extension point and the single source of the error-message version list.
- Replace the `docVersion !== currentVersion` equality check with membership in the accepted set, preserving both existing message branches: the missing-version branch keeps its exact current text, and the unsupported-version branch becomes `_schema_version: must be one of [...]`. Keep the explicit `docVersion === undefined` test — `docVersion` is typed `string | undefined` and `Array.includes` will not accept it under `tsconfig.hooks.json`; this is a type obligation, not a defensive guard.
- Make the generic legacy short-circuit unreachable for resume-state: `isLegacy` becomes false whenever the schema file is `RESUME_STATE_SCHEMA`. This is the load-bearing line of the whole issue.
- Gate the one required field inside the existing `required_fields` loop as an exact condition — resume-state **and** `field === 'decisions_register'` **and** `docVersion === '1.0.0'`. Do not introduce a second version registry; the approved decision explicitly rejects a general per-field version mechanism, and exact equality already prevents any future version from inheriting the exemption. Skip the single field, never the loop.
- Update the one assertion this breaks: `blocks resume artifact with legacy schema version` asserts `_schema_version: must be "1.0.0"` verbatim against a `0.9.0` fixture. Assert the stable prefix `_schema_version: must be one of` so the sibling's set extension does not re-break it.
- Gate: `bun run hooks:typecheck` and `bun run hooks:verify` green **with the schema still at `1.0.0`**. This proves the change is behavior-preserving with the exemption dormant, so any failure after step 2 can only come from the bump.

**Step 2 — Schema (`.claude/schemas/resume-state.schema.yaml`), four atomic edits.**

- Add `decisions_register` to `fields` as `type: array` with `item_fields`: `decision` (string), `authority` (enum `operator`/`framework`/`judgment`), `evidence` (string), `touches_boundary` (boolean, **explicit `required: false`**).
- Add `decisions_register` to `required_fields`.
- Bump top-level `version:` to `"1.1.0"`.
- Widen the `_schema_version` field enum `values:` to `["1.0.0", "1.1.0"]`.
- Record in the item descriptions that `evidence` carries a quote for `operator`, a doc path for `framework`, and the inference basis for `judgment`, and that an absent `touches_boundary` means `true`.
- Gate: `bun run test:schema-version-bumps`, `bun run test:schema-version-gate`, and `bun run hooks:verify` green. A green `hooks:verify` here is the direct confirmation that the step 1 exemption holds under the bump.

**Step 3 — Deterministic tests (`.claude/hooks/tests/test-resume-state-contract.ts`).**

- Extend the existing `writeResumeState` options with a `decisionsRegisterYaml` field and reuse the existing `yamlArrayField` helper; do not add a second artifact builder.
- Leave the builder's `schemaVersion: '1.0.0'` default in place. That default is what keeps the legacy-acceptance path continuously exercised by every unrelated test in the file; pass `'1.1.0'` explicitly for register cases.
- Cases:
  - A `1.0.0` artifact whose `next_phase_handoff_digest` **violates the schema pattern** (not a well-formed mismatch) still blocks, asserted against the dispatch result so the case traverses validator → `predicateResumeStateArtifact` → `evaluateResumeReadiness`.
  - A `1.0.0` artifact with no `decisions_register` validates and dispatches.
  - A plain `1.1.0` artifact validates — pins the widened enum against later deletion.
  - A `1.1.0` artifact with a bad `authority` blocks, naming `decisions_register[0].authority`.
  - A `1.1.0` entry omitting `touches_boundary` validates.
  - A `1.1.0` artifact missing `decisions_register` entirely blocks.
  - An unsupported version (`1.2.0`) still hard-fails.
  - Runbook language assertions against both protocols: absence-means-`true`, the three report contents, the rejected-verdict halt — asserted as specific phrases, not single words.
  - An assertion that the parking skill's documented `_schema_version` literal is an accepted version and that its Step 3 frontmatter list carries `decisions_register`. This is an addition to, never a replacement for, the direct edit in step 4.

**Step 4 — Parking skill (`.claude/skills/admin-create-resume-state/SKILL.md`).**

- `### Step 3: Write Resume State` — change the hardcoded literal `_schema_version: "1.0.0"` to `"1.1.0"`. This is the single edit that makes the issue non-inert.
- Same step — add `decisions_register` to the required frontmatter list with: the classification obligation for every carried decision; authority-appropriate evidence (`operator` = quote, `framework` = doc path, `judgment` = inference basis); the `touches_boundary` stamp with unclear resolving to `true`; and the anti-laundering prohibition against recording carried decisions only in `open_items_register` descriptions, `next_phase_dispatch_cue`, or body prose.
- `### Step 5: Emit Log` — add classification counts to the verification notes.
- Halt codes unchanged.
- Note: the resume-state suite copies this SKILL.md into its temp root for the log-write test, so a frontmatter mistake here surfaces there as well as in `skills:scan`.

**Step 5 — Runbooks, both edited identically.**

- Grep the workflow tree for numbered references to `Resume After Compact` steps 5-6 and `Session Resume Protocol` steps 5-9 **before** renumbering.
- `.claude/workflow/orchestrator/compact-boundary-resume.md`, `## Resume After Compact`: insert the re-grounding step between step 4 (parked-handoff verification) and step 5 (dispatch-cue presentation); existing steps 5-6 renumber to 6-7.
- `.claude/workflow/orchestrator/startup.md`, `## Session Resume Protocol`: insert immediately after step 4 so the report precedes the step-8 resume-options presentation; existing steps 5-9 renumber to 6-10.
- Both insertions state the same four things in the same words: scope (`judgment` entries whose `touches_boundary` is true or absent); the report contents (decision, framework path consulted, `confirmed`/`rejected` verdict); the rejected-verdict consequence (dependent dispatch halts and authorization is not requested until the recovered next action is repaired or the operator explicitly decides it); and the bounded `1.0.0` legacy rule (re-ground the `next_phase_dispatch_cue` and the `open_items_register` entries about to be acted on; `operator_authorizations_carried_forward` and `last_green_verdicts` excluded at every version).

**Step 6 — Scenario fixture (`.claude/skills/admin-create-resume-state/kit/fixtures/`).**

- Add one seed-failure fixture alongside the existing ones, following their naming pattern: a register carrying a wrong artifact-placement `judgment` entry.
- Register it in the fixture `README.md` inventory with an explicit note that it documents the shape and the runbook obligation, not that an orchestrator semantically rejected the judgment.

**Step 7 — Index and full verification.**

- `.claude/docs/reference-index.md` line 594: the `validate-yaml-frontmatter.ts` row's "strict resume-state versioning" becomes accepted-version-set wording. Spot-check the schema, skill, runbook, and test rows while there.
- Run all of: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run test:schema-version-bumps`, `bun run test:schema-version-gate`, `bun run skills:scan`.
- Verify the reference-index row by direct read. `docs:audit-drift` is `--self-test` only and audits the auditor, not live index rows; it does not substitute for reading the corrected row.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-25
- Checked by agent: Claude
- Checker LLM: claude-opus-5 (Claude Code session)
- Addendum authored by: Claude
- Issue state: D-merge
- Merge readiness: merge-ready
- Summary: Post-rebase re-check clean. The branch was re-baselined onto `main` after `resume-dispatch-semantics` and `frontmatter-parser-divergence` landed on the same surfaces; the reconciliation is recorded in `## Rebase Reconciliation`. Every declared deliverable is still present, the delta shrank from 274 changed validator lines to 7, and all named gates plus the six shared-validation consumer suites are green.

#### Fix Checklist

- [x] Reconcile the `1.1.0` schema-version collision. `main` already carries its own `1.1.0`; this branch now lands `decisions_register` at `1.2.0` with `_schema_version` widened to `["1.0.0", "1.1.0", "1.2.0"]`, so no version string carries two contracts.
- [x] Drop this branch's superseded validator rewrite. `RESUME_STATE_ACCEPTED_VERSIONS` and the eight-helper extraction are gone; `main`'s schema-driven accepted-version read and `isLegacy = !isResumeState && ...` stand unmodified. Verified the remaining delta is a single four-line exemption inside the required-fields loop.
- [x] Confirm no `1.1.0` literal survives in the deliverables. Grep over the skill, both runbooks, and both overview docs returns nothing.
- [x] Confirm `main`'s `armed_gate` / `reentry_reference` role verification survives in both runbooks and that the re-grounding step inserts after it. Both protocols carry identical prose; renumbering is correct (compact 5-6 → 6-7, startup 5-9 → 6-10).
- [x] Re-run the shared-validation consumer suites, since the required-fields loop is used by every mapped schema: `test-blueprint-extension-points` 4/4, `test-blueprint-pack-refs` 5/5, `test-phase-decomposition-rules` 16/16, `test-write-lane-reachability` 33/33, `test-validate-mode-source` 20/20, `test-parallel-with-phase-flow` 7/7.
- [x] Re-run the declared gate set: `hooks:typecheck` clean, `hooks:verify` green, resume-state contract 52/52, `test:schema-version-bumps` with `unbumped_paths: []`, `test:schema-version-gate` 52 assertions, `skills:scan` compliant=68 failures=0.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — medium — Complexity — `validateFrontmatter` measures 82 against the advisory 10 and hard 15 bands (McCabe/NIST). This is `main`'s pre-existing condition, not introduced here: the diff contributes 3 of those 82 (two `&&` in the exemption predicate, one in the guarded `if`). **Do not promote this one.** The previous review cycle promoted it, the resulting eight-helper extraction rewrote the shared validation body, and that rewrite is exactly what collided head-on with `frontmatter-parser-divergence` and blocked the merge. Refactoring this function belongs in its own issue against `main`, not inside a schema change.
- AQ-FUNCTION-SIZE-01 — medium — Function size — `validateFrontmatter` measures 152 lines against the 50-line ESLint `max-lines-per-function` threshold; the diff contributes 6. Same provenance and same recommendation as AQ-COMPLEXITY-01.
- AQ-NESTING-01 — low — Nesting — maximum depth 6 against the depth-4 ESLint `max-depth` threshold, entirely inside `main`'s pre-existing nested `item_fields` loop. The diff adds no nesting.
- AQ-MARKDOWN-01 — low — Agent Markdown — `startup.md` 193 lines against the 200-line always-loaded band; `compact-boundary-resume.md` 38 and `SKILL.md` 133 are well inside their bands.
- AQ-DEAD-CODE-01 — low — Dead code — no unreferenced surface. `decisions_register` is consumed by the schema, the skill's authoring contract, both runbooks, and six tests; no new exports, files, or dependencies.
- AQ-DRY-01 — low — DRY — the re-grounding paragraph is duplicated verbatim across `startup.md` and `compact-boundary-resume.md`. This is deliberate and pinned by the runbook language assertion: both are always-loaded orchestrator surfaces that must not depend on each other. Duplicate-line density is `not measured` — no clone analyzer is configured; `jscpd` is the smallest one that would produce it.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no declared timing budget. The exemption adds one `compareVersions` call per required field on resume-state documents only; the resume-state suite wall time did not regress.
- AQ-COGNITIVE-01 — low — Readability — `not measured`: `eslint-plugin-sonarjs` is not configured.
- AQ-MAINTAINABILITY-01 — low — Maintainability — `not measured` because Halstead Volume was not computed.

### Review - Codex

- Last review date: 2026-07-24
- Checked by agent: Codex
- Checker LLM: Codex (current session)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Final QA found no contract defects, regressions, omissions, overreach, or verification gaps. Focused reviewer verification passed, and the operator-confirmed parity repair cleared the full `hooks:verify` suite.

#### Fix Checklist

- [x] Confirm the repaired parallel-worker prompt parity test and obtain a successful completion result for `bun run hooks:verify`; no production/code defect was found in this review.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No advisory threshold exceedance was reproduced. The implementation Quality Self-Check inventory matches the diff, the Agent Markdown line bands were reproduced (`SKILL.md` 130 lines; compact runbook 37; startup runbook 192), and the stated dependency/export/file-reference observations match the changed surface. Cyclomatic complexity, Sonar cognitive complexity, duplicate-line density, clone families, and Maintainability Index remain not measured because compatible analyzers or required inputs are not configured; no timing budget exists, and qualitative inspection found no new loop or I/O in the validator path.

## Regression Checklist

- [x] `VALID_RESUME_STATE` in `.claude/hooks/tests/test-write-lane-reachability.ts` stays at `_schema_version: "1.0.0"` with no `decisions_register`, and stays passing. It is a second live fixture outside the resume suite and the cross-harness proof that the new requirement is not unconditional.
- [x] `blocks resume artifact missing schema version` message text unchanged.
- [x] All six predicate names unchanged in `evaluateResumeReadiness` failure messages.
- [x] Digest, path, timestamp, and `proceed` verification untouched.
- [x] `selected_extension_ids` recovery rule untouched.
- [x] `admin-create-resume-state` halt codes unchanged.
- [x] `resume-state.md` never mutated during resume.
- [x] Every resume-state test that does not opt into `1.1.0` still passes on the builder's `1.0.0` default.
- [x] `bun run hooks:typecheck`
- [x] `bun run hooks:verify`
- [x] `bun run test:schema-version-bumps`
- [x] `bun run test:schema-version-gate`
- [x] `bun run skills:scan`
- [x] Corrected `reference-index.md` row read back directly.

## Rollout Notes

- Steps 1 and 2 are one compatibility unit. Do not interleave other work between them: a tree carrying step 2 without step 1 turns the resume suite red wholesale and invites a "fix the tests" reflex that could reintroduce the legacy branch.
- The schema's four edits land together. `admin-schema-sync`'s producer gate rejects a changed schema whose top-level `version` did not move, so field additions cannot precede the bump.
- Nothing in this issue migrates existing parked artifacts. Every `1.0.0` artifact on disk keeps validating and resuming; it is simply treated as fully untagged at the runbook layer.
- `resume-dispatch-semantics` must not bump `resume-state.schema.yaml` until this lands. Once `RESUME_STATE_ACCEPTED_VERSIONS` exists, the sibling's bump is a one-line set extension.
- The semantic act — judging whether a carried decision is still valid — has no predicate behind it by explicit exclusion. The language assertions prove the obligation is written down; they cannot prove it was followed. State this, do not imply it.

## Done Means

A newly parked resume state declares `1.1.0` and lists every carried decision with who authorized it; resuming re-checks only boundary-touching orchestrator judgment against framework docs and reports the verdict before the operator is asked to choose; every existing `1.0.0` artifact still validates through the full field-validation body and still resumes with zero added friction.

## Grounding Anchors

- `.claude/hooks/validation/validate-yaml-frontmatter.ts` - `validateFrontmatter`: the resume-state exact-version early return, the generic legacy short-circuit that follows it, `getSchemaVersion`, `compareVersions`, the required-fields loop, field-level enum/pattern rules, and nested `item_fields` requiredness. The surface all three validator edits land on.
- `.claude/schemas/resume-state.schema.yaml` - live field inventory, `version: "1.0.0"`, the `_schema_version` enum, `required_fields`, and the `next_phase_handoff_digest` `pattern` rule that makes the digest canary load-bearing.
- `.claude/hooks/validation/freshness-predicates.ts` - `predicateResumeStateArtifact` delegating schema validity to the validator, `predicateParkedHandoffDigest` recomputing the sha256 independently, and `evaluateResumeReadiness` ordering the chain. Establishes the two distinct digest failure mechanisms and is the file this issue must not edit.
- `.claude/hooks/tests/test-resume-state-contract.ts` - fixture bootstrap copying the live schema into the temp root, `writeResumeState` and `yamlArrayField`, and the `blocks resume artifact with legacy schema version` assertion string.
- `.claude/hooks/tests/test-write-lane-reachability.ts` - `VALID_RESUME_STATE`, the second live `1.0.0` fixture outside the resume suite.
- `.claude/skills/admin-create-resume-state/SKILL.md` - `### Step 3: Write Resume State` (the hardcoded version literal and the required-frontmatter list) and `### Step 5: Emit Log`.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` - `## Resume After Compact` numbered step order.
- `.claude/workflow/orchestrator/startup.md` - `## Session Resume Protocol` numbered step order, including the options-before-summary defect.
- `.claude/skills/admin-schema-sync/scripts/run-producer-gate.ts` - the gate requiring a moved top-level `version` on any changed schema; the reason the schema edits are atomic.
- `package.json` - `hooks:verify` / `hooks:verify:core` composition, and `test:schema-version-bumps`, `test:schema-version-gate`, `skills:scan`, `docs:audit-drift` as standalone scripts.
- `.claude/docs/reference-index.md` - the `validate-yaml-frontmatter.ts` row to repair (read, partial: schema/validator rows consulted; unrelated rows skipped).

## Doc/Code Tensions

- **Index drift confirmed live.** `.claude/docs/reference-index.md` line 594 describes the validator as carrying "strict resume-state versioning". Accurate today, wrong the moment the accepted-version set lands. Repaired in step 7.
- **`docs:audit-drift` cannot verify that repair.** The script resolves to `audit-reference-index-drift.ts --self-test`, which exercises the auditor rather than auditing live index rows. Claude's independent position left this as an open question; it resolves against relying on the script. The corrected row is verified by direct read.
- **`hooks:verify` does not police schema bumps.** `hooks:verify` resolves to `hooks:verify:core`, which composes typecheck, state-fixture typecheck, selftest, parity, library verification, mojibake scan, image-prop wiring, and handoff fixtures. `test:schema-version-bumps` and `test:schema-version-gate` are standalone scripts outside that chain, so a change that bumps a schema and passes `hooks:verify` has not been gate-checked.
- **Two distinct digest failure mechanisms, easily conflated.** A malformed-shape digest fails inside `validateFrontmatter` via the schema `pattern` field rule and is therefore skipped by the legacy short-circuit. A well-formed but mismatching digest fails inside `predicateParkedHandoffDigest`, which recomputes the sha256 itself and never calls the validator — that path is immune to the bypass. Only the first kind proves the legacy exemption holds, which is why step 3 specifies a pattern-violating value.
- **Nested `item_fields` are required by default.** Carried forward from planning and re-confirmed: absent an explicit `required: false`, a missing item field errors. `touches_boundary` needs the annotation or the settled absent-means-`true` contract inverts into a park-time failure.
- **The `_schema_version` enum widening is unreachable-but-mandatory.** After the accepted-set early return, no resume-state document reaches the field-level enum check, so the widened `values:` list can never fail one. Left un-widened it fails every valid `1.1.0` artifact. It reads as dead code and must be pinned by a test.

### Quality Self-Check

Changed-file inventory and method: inspected `git diff --stat`, `git diff --check`, and the complete diff for the validator, resume-state tests, schema, parking skill, two runbooks, fixture inventory and new fixture, and reference-index row. TypeScript uses the TypeScript Tier-2 context plus Tier 1; YAML uses Tier 1 contract-shape checks; the skill, runbooks, fixture, and index use the Agent Markdown band. The change adds no dependency and creates one documentation fixture referenced once by its inventory.

- AQ-COMPLEXITY-01 — low — Complexity — `validateFrontmatter` gains two bounded resume-state conditions and no loop or nested-loop path; exact whole-function cyclomatic and cognitive complexity were not measured because no compatible analyzer is configured, and the smallest optional analyzers are ESLint `complexity` and `eslint-plugin-sonarjs`.
- AQ-FUNCTION-SIZE-01 — low — Function size — `validateFrontmatter` was already over the 50-line advisory threshold before this diff; the change adds 13 focused lines at existing version and required-field seams rather than creating a parallel validator, so the pre-existing size is context and the smallest optional remedy is a separately approved extraction of version-policy logic.
- AQ-DRY-01 — low — DRY — the two runbooks intentionally repeat one semantic obligation so each standalone resume protocol is complete; no clone family was mechanically measured and no duplicate-code analyzer is installed, while the accepted versions remain one code constant and the tests reuse `writeResumeState`/`yamlArrayField`.
- AQ-DEAD-CODE-01 — low — Dead code — direct reference inspection found every new schema value consumed by validator tests and the new fixture listed in `README.md`; no new export, dependency, or unused file was introduced.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased MI was not measured because Halstead Volume inputs were not produced; the smallest optional analyzer is a TypeScript metrics tool that reports Halstead Volume and cyclomatic complexity.
- AQ-MARKDOWN-01 — low — Agent Markdown — `admin-create-resume-state/SKILL.md` remains below the 500-line skill-body band, the changed runbooks remain below the 200-line always-loaded-context band, headings were not added to existing documents, and machine-parsed identifiers and halt codes were preserved.
- AQ-EXECUTION-SPEED-01 — low — Execution speed — no timing budget exists for this validation branch; qualitative inspection found constant-time accepted-version membership and no new loop, I/O, parsing, or allocation inside a hot loop.
- AQ-ELEGANCE-01 — low — Elegance — focused contract tests pass, the change extends existing schema and validator seams, and no single-use abstraction or information-free comment was added.

## Addendum Log

- Scaffold created at issue import.
- Implementation synthesis: authored from the approved planning decision plus both independent implementation positions and both rebuttal addendums. Resolved commit granularity as adjacency plus schema atomicity rather than a mandatory commit count (merged), the register exemption as an exact inline condition rather than a second version registry (Codex), the digest canary as pattern-violating rather than mismatching (Claude), and the verification block as the full gate list rather than `hooks:verify` alone (Claude, conceded by Codex). Adopted from both sides: the Step 3 version literal as a named edit, `VALID_RESUME_STATE` as a preservation target, and the skill-version assertion as an addition to rather than a replacement for the direct edit. Recorded the `docs:audit-drift --self-test` finding that closes Claude's open question.
- Implementation pass completed the quality self-check against the changed-file inventory before independent QA.
- 2026-07-24 — Full verification initially failed on an unchanged parallel-worker prompt parity test; implementation paused before finalization.
- 2026-07-24 — Operator confirmed the external block was fixed; the focused parity test and full `bun run hooks:verify` suite passed in the managed worktree.
- 2026-07-24 — Final QA found no code defects or verification gaps; required checklist complete and advisory item count 0.
- 2026-07-25 — Review - Claude; checked by agent Claude using claude-opus-5 (Claude Code session): post-rebase re-check clean after re-baselining onto main and resolving the `1.1.0` schema-version collision at `1.2.0`; superseded validator rewrite dropped, leaving a 7-line delta; all declared gates plus the six shared-validation consumer suites green; advisory item count 9, of which 6 are measured (2 medium threshold exceedances inherited from main's pre-existing `validateFrontmatter`, explicitly recommended against promotion) and 3 remain measurement gaps (Sonar cognitive complexity, Maintainability Index, clone-family density).
