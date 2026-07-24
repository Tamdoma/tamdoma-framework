# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Make the Workspace Resume State contract represent both park shapes — the armed-but-unconfirmed handoff gate and the already-ran re-entry reference — so a park taken at an open ◆ operator checkpoint after a completed worker run can be created honestly and resumed without manual `workflow_state` surgery.
- Execution outcome sought: A `reentry_reference` park passes `evaluateResumeReadiness`, canonical spawn-lane dispatch resumes under the documented protocol, and re-dispatch of the parked handoff stays refused at two independently tested layers.
- Why this implementation matters now: Production has needed the second shape at least twice; each time the operator hand-authored an artifact that failed the gate written for it, ending in manual unpark that discards every freshness guarantee.
- Constraints and exclusions: Armed-gate behavior is regression-locked byte-for-byte, including its operator-visible message text. Fail-closed posture stays for unreadable, schema-invalid, digest-mismatched, and stale artifacts. No inference of park shape. No second prompt parser inside `validateResumeDispatch`. No new provenance store duplicating the ledger. No migration tooling.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved and issue advanced to `I-ready`.

## Implementation Scope

- `.claude/schemas/resume-state.schema.yaml` — additive `parked_handoff_role`, widened `_schema_version` enum.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — narrowly scoped reshape of the resume-state version special case. **Added during implementation synthesis**; the planning brief assumed no validator change was needed.
- `.claude/hooks/validation/freshness-predicates.ts` — typed role and handoff `id`; role-aware predicate replacing `predicateParkedHandoffNotProceeding` in the same chain slot.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — `validateResumeDispatch` signature change and the labelled secondary re-dispatch assertion.
- `.claude/hooks/pretool/pretool-agent.ts` — pass `invocation.handoffPath` into `validateResumeDispatch`.
- `.claude/skills/admin-create-resume-state/SKILL.md` — required role input, role-conditional Step 2 validation, `1.1.0` stamp.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — three `proceed: false` mandates rewritten role-conditionally, plus park-time shape selection and ledger-loss recovery.
- `.claude/docs/framework-overview.md` — `Session-Boundary Continuity` one-shape wording.
- `.claude/docs/reference-index.md`, `resume-round-trip-example.md` — rows and wording for surfaces actually touched.
- `.claude/hooks/tests/test-resume-state-contract.ts` — all new and regression coverage.

## Non-Goals

- No change to checkpoint dominance, typed-PROCEED semantics, or `invoke-contract.md` Step 4.
- No embargo narrowing for `armed_gate` parks.
- No replacement of the resume-state version special case with the generic `compareVersions` / legacy-compatibility path.
- No modification to `classifyExistingAdmission` or `SPAWN_UTILITY_ALLOWLIST`.
- No unknown-field rejection added to the frontmatter validator.
- No new validation script registration; `test-resume-state-contract.ts` is already wired into `hooks:selftest`.
- No fix for the slash-command/handoff-lane invocation defect or the Task→Agent rename.

## Deliverables

- Two-shape resume-state contract sharing one vocabulary across schema, predicates, skill, and runbook.
- Finalized-ledger provenance as the sole evidence of completed execution for `reentry_reference`.
- Two-layer re-dispatch prohibition with the authority order recorded in code.
- A resume-state validator that accepts both declared schema versions with full field validation for each.
- Regression-locked armed-gate behavior plus new re-entry coverage, with layer attribution asserted.

## Risks

- **The settled additive-schema posture is not reachable without a validator edit.** `validateFrontmatter` short-circuits on `schemaFile === 'resume-state.schema.yaml' && docVersion !== currentVersion`, where `currentVersion` is the schema file's own `version:` key, and returns before the `required_fields` loop, the `fields` loop, and the legacy branch. Widening the `_schema_version` enum alone is inert: `version: "1.0.0"` rejects every `1.1.0` artifact, `version: "1.1.0"` rejects every existing `1.0.0` artifact. (`.claude/hooks/validation/validate-yaml-frontmatter.ts` `validateFrontmatter`, `getSchemaVersion`)
- **A declared enum is mandatory unless `nullable: true`.** The `fields` loop skips a field only on `rules.nullable`; otherwise `rules.values.includes(undefined)` fails and errors. A `parked_handoff_role` declared without `nullable: true` rejects every armed-gate artifact in existence. The array `item_fields` path honors `required: false`, but the top-level `fields` path does not. (`.claude/hooks/validation/validate-yaml-frontmatter.ts` `validateFrontmatter` field loop)
- **The legacy-compatibility branch would silently skip the new field rules.** With `version: "1.1.0"`, a `1.0.0` document scores `isLegacy` and returns `{ errors: [] }` before any field is checked. Reaching field validation for both versions requires the resume-state path to bypass that branch, not merely to pass the version check. (`.claude/hooks/validation/validate-yaml-frontmatter.ts` `validateFrontmatter` legacy branch)
- **The secondary assertion can fail open silently.** `resolveRepoRelativePath` returns an absolute `path.join(repoRoot(), …)` with platform separators; the normalized candidate arrives forward-slashed and repo-relative. A literal comparison never matches on Windows — and because `duplicate-handoff-id` still refuses, every end-to-end test stays green over an unimplemented acceptance condition. Mitigation: both sides through the same helper, separator-normalized, and tests assert which layer emitted the refusal. (`.claude/hooks/validation/freshness-predicates.ts` `resolveRepoRelativePath`; `.claude/hooks/infrastructure/handoff.ts` `extractHandoffPathFromText`)
- **The spawned-probe call site is invisible to `tsc`.** The EBUSY probe builds its `validateResumeDispatch` call inside a template literal written to disk and run by `bun`; a stale argument shape fails at runtime during `hooks:selftest`, not at typecheck. (`.claude/hooks/tests/test-resume-state-contract.ts`)
- **Ownership rewrite moves the bytes.** `normalizeInvocation` calls `prepareHandoffOwnershipForExecution` before resume validation, so the digest branch can observe post-rewrite bytes. Path is first and digest second for this reason; state it in code as a known limitation, never as an ordering guarantee. (`.claude/hooks/infrastructure/enforcement/normalize.ts` `normalizeInvocation`; `.claude/hooks/infrastructure/shared-promotion.ts` `prepareHandoffOwnershipForExecution`)
- **Fixture bleed across role tests.** `resetFixture` clears `.spec` but finalized-ledger fixtures are new state; a re-entry test could pass on a record left by a prior case. Mitigation: reset hook state alongside the `.spec` teardown. (`.claude/hooks/tests/test-resume-state-contract.ts` `resetFixture`)
- **Ledger loss makes a `reentry_reference` park unresumable.** Recovery is the existing exempt lane, `admin-create-resume-state`; the runbook must say so for this shape.

## Ordered Execution Structure

### Step 1 — Gating precondition, no production edit

- [x] Prove a finalized `authorized_handoffs` record for a parked handoff ID is readable after a real park → new-process → resume boundary. `getAuthorizedHandoff` re-reads persisted hook state on every call, so an in-process write-then-read passes trivially and attests nothing; the second reader must be a genuinely separate process. (`.claude/hooks/infrastructure/hook-state-gates.ts` `getAuthorizedHandoff`, `finalizeProvisionalSpawnAdmission`)
- [x] Write the proof in `test-resume-state-contract.ts`, reusing the existing `bun` subprocess-against-`tempRoot` pattern already present there for the EBUSY probe. Do not place it in `test-spawn-gate-rule.ts` — that separates the proof from the parked resume state, workspace state, and handoff fixtures it exists to attest.
- [x] If the record does not survive, stop and re-plan the provenance source. Every later step depends on this.

### Step 2 — Schema and validator, together

- [x] `resume-state.schema.yaml`: add `parked_handoff_role` under `fields` with `type: enum`, `values: ["armed_gate", "reentry_reference"]`, and **`nullable: true`**. Do not add it to `required_fields`. Absence means `armed_gate`.
- [x] `resume-state.schema.yaml`: widen `fields._schema_version.values` to `["1.0.0", "1.1.0"]` and set the file's own `version:` key to `"1.1.0"`.
- [x] `validate-yaml-frontmatter.ts`: reshape the resume-state special case to reject only a missing `_schema_version` or one absent from the schema's declared `_schema_version` enum, instead of one unequal to `getSchemaVersion(schemaFile)`. Keep both error message shapes distinguishable.
- [x] `validate-yaml-frontmatter.ts`: ensure the resume-state path does **not** enter the `isLegacy` compatibility branch. A `1.0.0` document under a `1.1.0` schema must receive full `required_fields` and `fields` validation, not an early empty-error return.
- [x] Leave every other schema's version handling untouched; the reshape is scoped to the existing `schemaFile === 'resume-state.schema.yaml'` condition.
- [x] Do not add unknown-field rejection. The validator iterates only `required_fields` and declared `fields`, so a `1.0.0` artifact carrying the role field is already valid — that guarantee needs a regression test, not code.

### Step 3 — Types and the role-aware predicate

- [x] `freshness-predicates.ts`: add `parked_handoff_role?: 'armed_gate' | 'reentry_reference'` to `ResumeStateFrontmatter` and `id?: string` to `ParkedHandoff`. Strict types; no `unknown`.
- [x] Replace `predicateParkedHandoffNotProceeding` in place at its existing slot in the `evaluateResumeReadiness` chain. Rename the identifier and the emitted `predicate=` diagnostic label to the role contract.
- [x] `armed_gate` and absent role: keep the `handoff.user_confirmation?.proceed !== false` failure and the literal message `parked handoff user_confirmation.proceed must be false` byte-for-byte — it is the operator-visible diagnostic.
- [x] `reentry_reference`: require a non-empty handoff `id` and `getAuthorizedHandoff(id) !== null`. Explicitly reject a provisional-only admission; `getProvisionalSpawnAdmission` proves admission, not completion. Give each failure its own message.
- [x] Do not re-guard the role string inside the predicate. `predicateResumeStateArtifact` runs `validateYamlFrontmatter` before any later predicate, so the role is boundary-validated once and the predicate branches on it.
- [x] Leave `predicateParkedHandoffPath`, `predicateParkedHandoffDigest`, and `predicateLastGreenVerdictsDoNotClaimParkedPhase` unchanged.

### Step 4 — Dispatch threading and the secondary assertion

- [x] Change `validateResumeDispatch(toolInput, skillName)` to `validateResumeDispatch(handoffPath: string | null, skillName: string | null)`. `toolInput` is dead in the current body — the function resolves the workspace, loads workspace state, checks `workflow_state`, checks the skill exception, and calls `evaluateResumeReadiness`. Replace it rather than adding a third parameter; keeping it invites a second prompt parser. (`.claude/hooks/validation/validate-orchestrator-work.ts` `validateResumeDispatch`)
- [x] Pass `invocation.handoffPath` from `prepareAgentInvocation`. (`.claude/hooks/pretool/pretool-agent.ts`)
- [x] Update both existing call sites in `test-resume-state-contract.ts`, including the one embedded in the spawned-probe template string, in the same edit.
- [x] Under a ready `reentry_reference` park only: resolve both the candidate and `next_phase_handoff_path` through `resolveRepoRelativePath`, compare separator-normalized. Failing that, read the candidate and compare `sha256Digest(content)` to `next_phase_handoff_digest` — `sha256Digest` already returns the `sha256:`-prefixed form, so this is direct string equality with no prefix handling.
- [x] Allow a null, unreadable, or non-matching candidate through to normal enforcement. Failing an unresolvable candidate closed would re-impose the workspace-wide block this issue exists to lift.
- [x] Label the check in code as the secondary assertion; the authoritative refusal is `classifyExistingAdmission`'s `duplicate-handoff-id` hard gate. Do not modify that gate.
- [x] Leave the `admin-create-resume-state` exception and its `SPAWN_UTILITY_ALLOWLIST` entry unchanged.

### Step 5 — Creation skill

- [x] Add `parked_handoff_role` as a required input alongside `workspace` and `next_phase_handoff_path`. No inference.
- [x] Step 2 cross-check: `armed_gate` requires `proceed: false` (today's check, unchanged); `reentry_reference` requires a finalized ledger record for the parked handoff ID.
- [x] `reentry_reference` must not require `proceed: true`; an omitted `user_confirmation` is valid. A present `proceed: false` under `reentry_reference` HALTs `INVALID_HANDOFF`.
- [x] Stamp `_schema_version: "1.1.0"` on newly created artifacts.

### Step 6 — Documentation

- [x] `compact-boundary-resume.md`: rewrite the three `proceed: false` mandates (Park step 2, Resume step 4, Refresh Stale Resume State) role-conditionally; add park-time shape selection.
- [x] `compact-boundary-resume.md`: add the ledger-loss recovery note — if the finalized record is gone the park is unresumable, and `admin-create-resume-state` is the exempt recovery lane.
- [x] `framework-overview.md` `Session-Boundary Continuity`: the live text states the one-shape contract as fact — the orchestrator "verifies that the parked handoff is unchanged and still has `user_confirmation.proceed: false`." Rewrite role-conditionally; this is the document a reader trusts first.
- [x] `resume-round-trip-example.md`: update only where its one-shape wording is affected.
- [x] `reference-index.md`: update rows only for surfaces actually touched. Add "park shape" vocabulary to `concepts.md` / `llm-context.md` only if it enters the contract vocabulary.

### Step 7 — Tests and verification

- [x] Regression: absent role behaves as `armed_gate`; explicit `armed_gate` with `proceed: true` still fails with the original message text; digest mismatch, malformed handoff, missing file, and stale `prepared_at` all still hard-block.
- [x] Schema/version: a `1.0.0` artifact validates; a `1.0.0` artifact carrying `parked_handoff_role` validates; a `1.1.0` artifact validates; a missing `_schema_version` is rejected; `0.9.0` and an unknown future version are rejected; an unknown role value is rejected.
- [x] Version depth: assert a `1.0.0` artifact with a genuine field violation still errors — this pins that the compatibility branch was bypassed rather than silently passing the document.
- [x] Predicate: valid `reentry_reference` passes; no ledger record fails; provisional-only admission fails; missing handoff `id` fails.
- [x] Layer attribution: same-path re-dispatch and byte-identical copied-content re-dispatch are each refused, and each test asserts *which* layer emitted the refusal by matching the message — not merely `allowed === false`.
- [x] Allowance: an unrelated canonical dispatch and a non-canonical Agent prompt with no handoff path are both permitted under a ready `reentry_reference` park.
- [x] Reset hook state in `resetFixture` alongside the `.spec` teardown so ledger fixtures cannot leak between cases.
- [x] Run `bun run hooks:typecheck` and `bun run hooks:verify`. Both pass; full verify required temporary LF normalization of the unrelated worktree checkout of `parallel.md`, which was restored afterward.

## Review Addendum

- [x] Contract scope, changed-file inventory, naming/layout, duplication, and overscope reviewed against the active worktree.
- [x] Focused resume-state contract suite reproduced: 42 passed, 0 failed.
- [x] `bun run hooks:typecheck` reproduced successfully.
- [x] Full `bun run hooks:verify` failure inspected and attributed to branch-baseline drift outside this issue's diff: the worktree's CRLF `parallel.md` does not satisfy the test's LF-only multiline byte match even though the visible prompt text is present; the same test passes on current control-root `main` and none of the implicated files are changed by this issue.
- [x] Quality Self-Check inventory and non-applicable/not-measured bases reviewed; unsupported complexity and size values corrected below.
- [x] `bun run hooks:verify` passes end to end after temporarily normalizing the unrelated CRLF checkout of `parallel.md`; the original bytes were restored after verification.

### Quality Self-Check

Changed-file inventory assessed: TypeScript runtime changes in `.claude/hooks/validation/validate-yaml-frontmatter.ts`, `.claude/hooks/validation/freshness-predicates.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`, and `.claude/hooks/pretool/pretool-agent.ts`; TypeScript test changes in `.claude/hooks/tests/test-resume-state-contract.ts`; the YAML schema `.claude/schemas/resume-state.schema.yaml`; and Agent Markdown changes in `.claude/skills/admin-create-resume-state/SKILL.md`, `.claude/workflow/orchestrator/compact-boundary-resume.md`, `.claude/workflow/orchestrator/resume-round-trip-example.md`, `.claude/docs/framework-overview.md`, and `.claude/docs/reference-index.md`. The measurement basis was `git diff --stat`, `git diff --check`, manual changed-function decision-point inspection, `bun run hooks:typecheck`, the focused resume contract suite, and `bun run hooks:verify`.

- AQ-COMPLEXITY-01 — medium — Complexity — manual decision-point count using the advisory method measured `predicateParkedHandoffRole` at 9 and `validateResumeDispatch` at 12 versus the threshold 10 (McCabe/NIST); the latter count includes six `if` statements before the re-dispatch body, the `||` and `&&` short-circuits, the nested candidate/read branches, and `catch`. The exceedance is justified by the required fail-closed readiness sequence plus secondary path-or-digest assertion; the smallest optional remedy is extracting the secondary assertion.
- AQ-SIZE-01 — low — Function size — `validateResumeDispatch` is 54 physical lines (lines 350–403 inclusive) after the required secondary assertion, above the 50-line advisory threshold; smallest optional remedy is extracting the path-or-digest comparison if later changes enlarge it, but no mandatory refactor is justified for this issue.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because no compatible Sonar analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not computed; the smallest optional analyzer is a TypeScript code-metrics tool that reports Halstead inputs and Visual Studio rebased MI.
- AQ-DRY-01 — low — DRY — no qualifying 100-token/10-line clone family was found by manual diff inspection; exact duplicate-line density was not measured, and the smallest optional analyzer is `jscpd`.
- AQ-DEAD-CODE-01 — low — Dead code — reference inspection confirms the new role values, schema field, predicate, threaded path parameter, and test helpers all have consumers; no new unused export or dependency was introduced.
- AQ-MARKDOWN-01 — low — Agent Markdown — modified documents preserve one-H1/ordered-heading structure and machine-parsed identifiers; the existing `admin-create-resume-state/SKILL.md` remains below the 500-line skill-body band, while the already-large reference index is an indexed table rather than newly duplicated prose.
- AQ-SPEED-01 — low — Execution speed — no declared runtime budget exists; qualitative hot-loop inspection found no new loop, and the only new I/O is one finalized-ledger read during readiness plus a candidate read only when path equality does not establish re-dispatch.
- AQ-APPLICABILITY-01 — low — HTML, accessibility, CSS, and web-performance dimensions are not applicable to this diff because it changes hook TypeScript, tests, schema YAML, and Agent Markdown only.

## Regression Checklist

- [x] Armed-gate readiness failure message is byte-identical to today's.
- [x] All five other predicates in `evaluateResumeReadiness` are unmodified and still fire in the same order.
- [x] Every existing `1.0.0` resume-state artifact validates unchanged.
- [x] Every non-resume-state schema's version handling is unchanged.
- [x] `classifyExistingAdmission` and `SPAWN_UTILITY_ALLOWLIST` are unmodified.
- [x] `admin-create-resume-state` remains the exempt lane while readiness fails.
- [x] `hooks:selftest` passes without new script registration.

## Rollout Notes

- Steps 2, 3 and 4 must land together. Step 2 alone stamps artifacts no predicate reads; Step 3 alone reads a field no schema admits; Step 4 alone changes a signature with no role to gate on.
- Step 1 is a stop-the-line precondition, not a regression test. A failure there invalidates the provenance source for the whole `reentry_reference` path.
- The `version:` bump to `1.1.0` takes effect the moment the schema file changes, so the validator reshape in the same step is what keeps existing artifacts valid. Do not split them across commits.

## Done Means

Both park shapes are representable, creatable, and resumable end-to-end under the documented protocol; the armed-gate path is regression-locked including its message text; both re-dispatch layers are independently pinned by tests that name which layer fired; both schema versions validate fully; and the fail-closed postures are intact.

## Grounding Anchors

- `.claude/hooks/validation/validate-yaml-frontmatter.ts` - resume-state version short-circuit, `getSchemaVersion`, the `fields` loop's `nullable`-only skip, and the legacy-compatibility early return.
- `.claude/schemas/resume-state.schema.yaml` - `version:` key, `required_fields`, and `_schema_version` declared under `fields` as an enum.
- `.claude/hooks/validation/freshness-predicates.ts` - `evaluateResumeReadiness` chain, `predicateParkedHandoffNotProceeding`, `predicateResumeStateArtifact`, `resolveRepoRelativePath`, `sha256Digest`, `ResumeStateFrontmatter`, `ParkedHandoff`.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - `validateResumeDispatch` body and its dead `toolInput` parameter.
- `.claude/hooks/pretool/pretool-agent.ts` - `prepareAgentInvocation` call site.
- `.claude/hooks/infrastructure/handoff.ts` - `extractHandoffPathFromText` forward-slashed repo-relative return.
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - `normalizeInvocation` Agent branch ownership preparation.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - `classifyExistingAdmission` `duplicate-handoff-id` hard gate.
- `.claude/hooks/infrastructure/hook-state-gates.ts` - `getAuthorizedHandoff` reads persisted state per call; `getProvisionalSpawnAdmission`; `finalizeProvisionalSpawnAdmission`.
- `.claude/hooks/tests/test-resume-state-contract.ts` - `dispatchResult` call sites, EBUSY probe subprocess template, `resetFixture`.
- `.claude/docs/framework-overview.md` - `Session-Boundary Continuity` one-shape wording.
- `.claude/skills/admin-create-resume-state/SKILL.md` - Step 2 creation-time validation.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` - three `proceed: false` mandates.
- `package.json` - `hooks:selftest`, `hooks:verify:core` wiring.

## Doc/Code Tensions

- Confirmed: `validateFrontmatter` rejects any resume-state `_schema_version` unequal to the schema file's own `version:` key and returns before field validation, so the planning brief's assumption that widening the enum suffices does not hold against live code.
- Confirmed: the top-level `fields` loop skips a field only on `rules.nullable`; the array `item_fields` path honors `required: false` but the top-level path does not. "Optional field" means `nullable: true` here.
- Confirmed: the validator iterates only `required_fields` and declared `fields`, with no unknown-field rejection, so the settled Fork D guarantee already holds today.
- Confirmed: `.claude/docs/framework-overview.md` `Session-Boundary Continuity` states the one-shape contract as fact and diverges from the shipped role-aware runtime once this issue lands.
- Confirmed: `resolveRepoRelativePath` returns a platform-separator absolute path while `extractHandoffPathFromText` returns a forward-slashed repo-relative string; the two are not directly comparable.
- Carried forward from planning, unchanged: the `invoke-contract.md` Step 4/5 divergence on `user_confirmation.proceed`, and the `normalizeInvocation` handoff-file rewrite that no doc surface describes as mutating.

## Addendum Log

- Scaffold created at import; content pended planning approval.
- Implementation synthesis merged both consultant positions and both rebuttals. Added `validate-yaml-frontmatter.ts` to scope: the settled additive-schema posture is unreachable without a narrowly scoped reshape of the resume-state version special case, and `parked_handoff_role` requires `nullable: true` to be optional at all. Both consultants independently confirmed the same two blockers against live code.
- Implementation pass added the role-aware runtime, schema/version compatibility, dispatch assertion, creation/runbook vocabulary, focused regression coverage, and the required advisory Quality Self-Check; QA review remains pending.
- Mandatory QA reviewer pass found no implementation defect or scope drift; focused tests and typecheck pass, Quality Self-Check measurements were corrected, and full verification remains blocked only by pre-existing branch-baseline parallel worker prompt parity drift outside this issue diff.
- Full `hooks:verify` passed after temporary LF normalization of the unrelated `parallel.md` checkout; the file was restored byte-for-byte and remains outside the issue diff.
