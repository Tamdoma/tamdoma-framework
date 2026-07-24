# Planning Brief

Seed: `issues/open/resume-dispatch-semantics.md`
Issue root: `issues/open/resume-dispatch-semantics/`

## User Intent Snapshot

- Requested change: Make the Workspace Resume State contract represent both legitimate park shapes — the armed-but-unconfirmed handoff gate and the already-ran re-entry reference — so a park taken at an open ◆ operator checkpoint after a completed worker run can be created honestly and resumed without manual `workflow_state` surgery.
- Outcome sought: After the documented resume protocol (digest verification, operator chat authorization, checkpoint re-presentation), canonical spawn-lane dispatch works again; the gate still fail-closes on stale/malformed artifacts, digest mismatches, and any re-dispatch of a `reentry_reference` handoff.
- Why this matters now: Production usage has needed the second park shape at least twice; each time the operator had to hand-author a resume-state artifact that then failed the gate it was written for, ending in manual unpark.
- Constraints and exclusions: Do not weaken checkpoint dominance or typed-PROCEED requirements for armed gates; keep fail-closed posture for unreadable/schema-invalid artifacts; the exposing session's manual unpark is done and out of scope; the slash-command/handoff-lane invocation defect and Task→Agent rename cleanup are separate issues.
- Decision trigger: The four material forks (embargo scope, schema version posture, shape declaration, re-dispatch key) are operator-settled per the grill pass below; planning consultants refine mechanics within those rulings, not the rulings themselves. Both consultant positions and both rebuttals are in; the synthesis below is final and awaits approval.

## Observed Symptom

With `workflow_state: awaiting_operator_resume` set, a canonical spawn-lane (Agent) dispatch was refused at PreToolUse with `[BLOCK][resume-dispatch] predicate=parked_handoff_not_proceeding reason=parked handoff user_confirmation.proceed must be false`. The parked handoff correctly carried `user_confirmation.proceed: true` because it had already run to completion under consumed typed authority and was recorded in `resume-state.md` explicitly as an already-ran re-entry reference. No predicate can pass for this park shape; the only way forward was manual unpark (`workflow_state: active` plus resume-state consumption) before any dispatch — including dispatch unrelated to the parked phase.

## Expected Behavior

The resume gate accepts both park shapes:

1. **Armed-but-unconfirmed park** (`proceed: false`): current behavior, regression-locked — resume re-arms the gate and fresh typed authority is required before that handoff dispatches.
2. **Re-entry-reference park**: the phase's worker run already completed under consumed typed authority, proved by a finalized `authorized_handoffs` ledger record for the parked handoff ID. The open item is an operator checkpoint ruling. Resume follows the documented protocol, then dispatch is permitted — without demanding the historically false claim `proceed: false`; re-dispatch of that specific handoff remains forbidden.

Additionally, per the operator's embargo ruling: after a `reentry_reference` park passes the resume protocol, all canonical-lane dispatch is permitted except re-dispatch of the recorded parked handoff; `armed_gate` parks keep today's full workspace-wide embargo unchanged.

## Scope

- `.claude/schemas/resume-state.schema.yaml` — new discriminator field and version bump posture.
- `.claude/hooks/validation/freshness-predicates.ts` — replace `predicateParkedHandoffNotProceeding` with a role-aware predicate in the same `evaluateResumeReadiness` chain slot; typed `parked_handoff_role` and `id` fields.
- `.claude/hooks/validation/validate-orchestrator-work.ts` (`validateResumeDispatch`) — the labelled secondary re-dispatch assertion for `reentry_reference` handoffs.
- `.claude/hooks/pretool/pretool-agent.ts` — pass the already-normalized invocation's `handoffPath` into `validateResumeDispatch`.
- `.claude/skills/admin-create-resume-state/SKILL.md` — Step 2 validation accepts and stamps both shapes.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — runbook documents when each shape applies at park and at verify.
- `.claude/hooks/tests/test-resume-state-contract.ts` — freshness tests cover both shapes and both enforcement layers.
- Adjacent doc rows: `.claude/docs/reference-index.md` entries for the touched surfaces; `resume-round-trip-example.md` and `framework-overview.md` Session-Boundary Continuity if the protocol wording changes.

## Non-Goals

- No change to checkpoint dominance, typed-PROCEED semantics, or the spawn authorization ledger in `invoke-contract.md` Step 4.
- No removal of fail-closed behavior for unreadable, schema-invalid, or digest-mismatched artifacts.
- No fix for the slash-command/handoff-lane invocation defect or the Task→Agent rename cleanup (tracked separately).
- No retroactive migration tooling: the additive 1.x posture keeps existing artifacts valid, so none is needed.
- No breaking `_schema_version` bump and no mandatory discriminator on existing artifacts.
- No new validation failure for an existing `1.0.0` artifact that happens to carry the optional role field.
- No embargo narrowing for `armed_gate` parks — their full workspace-wide embargo is a preserved behavior, not a target.
- No inference of park shape from handoff contents at creation time.
- No second prompt parser inside `validateResumeDispatch`.
- No new provenance store in `resume-state.md` duplicating the ledger.

## Deliverables

- Two-shape resume-state contract (schema + predicates + skill + runbook) sharing one vocabulary.
- Finalized-ledger provenance as the single evidence of completed execution for `reentry_reference`.
- Two-layer re-dispatch prohibition with an explicit authority order recorded in code and docs.
- Regression-locked armed-gate behavior plus new re-entry-reference coverage in the freshness test suite.

## Inputs Reviewed

- Seed report `issues/open/resume-dispatch-semantics.md` (also lifecycle `seed_path`).
- `planning/claude.md` and `planning/codex.md` — both independent positions plus both rebuttal addendums.
- Live surfaces listed under `## Grounding Anchors`.

## Findings

- `predicateParkedHandoffNotProceeding` fails unconditionally unless `user_confirmation.proceed === false` (`.claude/hooks/validation/freshness-predicates.ts`); it runs inside `evaluateResumeReadiness`'s fixed predicate chain, so no park shape with `proceed: true` can ever pass. This is the sole blocker in the chain.
- `validateResumeDispatch` (`.claude/hooks/validation/validate-orchestrator-work.ts`) returns `allowed: true` for every Agent invocation once `evaluateResumeReadiness` passes; the sole hard-coded exception while readiness fails is `skillName === 'admin-create-resume-state'`. The gate is a freshness gate — the "workspace-wide embargo" describes the readiness-failed mode, not the ready mode.
- `classifyExistingAdmission` returns `{ tier: 'hard-gate', reason: 'duplicate-handoff-id' }` for a finalized admission, and `classifySpawnAuthorization` consults it before any other tier (`.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`). A `reentry_reference` handoff is finalized by definition, so its re-dispatch is already refused there.
- `finalizeProvisionalSpawnAdmission` runs from the PostToolUse Agent hook after the spawn demonstrably ran, promoting a provisional admission into `authorized_handoffs` (`.claude/hooks/infrastructure/hook-state-gates.ts`; `.claude/hooks/posttool/posttool-agent.ts`). A finalized record is therefore the durable proof of completed execution; a provisional record proves admission only.
- `normalizeInvocation`'s `Agent` branch is not a pure read: it calls `prepareHandoffOwnershipForExecution`, which rewrites the handoff JSON via `writeHandoffFile` when resolved ownership differs from the stored value (`.claude/hooks/infrastructure/enforcement/normalize.ts` lines 133–147; `.claude/hooks/infrastructure/shared-promotion.ts` lines 134–167). That write completes before `validateResumeDispatch` runs. A handoff `id` is invariant under that rewrite; a content digest is not.
- `extractHandoffPathFromText` returns `null` for any Agent prompt without a `.spec/.../orchestrator/handoffs/*.json` path (`.claude/hooks/infrastructure/handoff.ts` lines 78–86), so ordinary non-canonical Agent work resolves to no candidate handoff at all.
- `admin-create-resume-state` Step 2.4 validates `user_confirmation.proceed: false` and HALTs `INVALID_HANDOFF` on "already proceeding" — the honest re-entry park is unrepresentable at creation time.
- `invoke-contract.md` Step 4 declares `user_confirmation.proceed` "optional compatibility metadata, not an authorization channel," and Step 5 instructs authors to *omit* `user_confirmation` for ordinary authorized continuations. A legitimately-run handoff may therefore carry no `user_confirmation` object at all.
- `compact-boundary-resume.md` mandates `proceed: false` in three places (Park step 2, Resume step 4, Refresh Stale Resume State).
- `resume-state.schema.yaml` v1.0.0 carries no discriminator; `_schema_version` is a closed enum `["1.0.0"]`. It already requires `operator_authorizations_carried_forward`, so no new provenance array is needed.

## Recommended Direction

Introduce the explicit park-shape discriminator `parked_handoff_role: armed_gate | reentry_reference` in the resume-state contract and replace the single blocking predicate with a role-aware one in the same chain slot. `armed_gate` (including an absent role) keeps the exact `proceed === false` requirement byte-for-byte. `reentry_reference` requires a non-empty handoff `id` plus `getAuthorizedHandoff(id) !== null` — a finalized ledger record, never a provisional one — as the proof that the worker run completed. `user_confirmation.proceed` is never promoted to evidence for either role.

The schema change is additive under 1.x: `parked_handoff_role` is optional, absence means `armed_gate`, the `_schema_version` enum widens to `["1.0.0", "1.1.0"]`, newly created artifacts stamp `1.1.0`, and an existing `1.0.0` artifact carrying the role field stays valid.

The re-dispatch prohibition is enforced in two layers with an explicit authority order. The authoritative refusal is the existing ID-keyed `duplicate-handoff-id` hard gate. In addition, `validateResumeDispatch` gains the operator's literal path-or-digest assertion as a labelled secondary check, fed by the `handoffPath` the pretool surface has already normalized — no second prompt parser. That secondary check allows an unresolvable candidate and defers it to the spawn gate, and it prefers canonical repo-relative path equality over digest equality.

`admin-create-resume-state` takes `parked_handoff_role` as a required input and cross-checks it: `armed_gate` requires `proceed: false` (today's check, unchanged); `reentry_reference` requires a finalized ledger record for the parked handoff ID and does **not** require `proceed: true`. HALT `INVALID_HANDOFF` on mismatch; no inference. `compact-boundary-resume.md` and the adjacent doc rows are rewritten role-conditionally. The gate stays fail-closed for malformed or digest-mismatched artifacts.

## Judge Synthesis

Both consultants converge on the load-bearing decision — finalized-ledger provenance, one role-aware predicate defaulting an absent role to `armed_gate`, an additive schema, a required skill input, a predicate rename, and a boundary round-trip test for ledger durability. Four real forks remained; each is resolved below on evidence, not authorship.

**Fork A — does `validateResumeDispatch` gain a path/digest check?** Claude proved the settled keys are subsumed: in a ready `reentry_reference` state the path and digest predicates have already established that the file at the recorded path hashes to the recorded digest, so path equality implies digest equality implies identical bytes implies an identical `id`, and readiness itself proves that ID carries a finalized record. Every candidate either key can match is one `duplicate-handoff-id` refuses first. The proof holds. It nonetheless argues that an operator-settled acceptance condition is redundant rather than implementing it, which is outside the consultants' remit — the brief says mechanics are refined, rulings are not reopened. Codex's point that the ID gate's key is only `handoff.id` and never reads the recorded path or digest is factually correct and matters for durability of the contract. **Decision: implement both, with a recorded authority order.** The ID-keyed hard gate is authoritative; the path-or-digest comparison ships in `validateResumeDispatch` as an explicitly-labelled secondary assertion so the settled acceptance criterion is literally testable. Both layers get independent tests so a change to one cannot silently erase the other.

**Fork B — how does the candidate reach the validator, and what happens when there is none?** Codex is right that the pretool surface already normalizes before calling the resume validator, so passing the normalized `handoffPath` through is a signature correction, not a new parser — adopted. Codex's ordering requirement is not achievable as stated: the mutation it guards against (`prepareHandoffOwnershipForExecution` → `writeHandoffFile`) happens *inside* `normalizeInvocation`, before any resume-side comparison can run. That same mutation makes the digest key fragile, since an ownership rewrite of the parked file changes its bytes while leaving its `id` untouched. **Decision:** thread the normalized `handoffPath` in; check canonical repo-relative path equality first and treat digest equality as the secondary signal; do not claim an ordering property the runtime cannot provide; record the mutation hazard as a known risk. On fail-closed, Claude wins outright: `extractHandoffPathFromText` returns `null` for ordinary non-canonical prompts, so failing an unresolvable candidate closed would re-impose the exact workspace-wide block this issue exists to lift. **An unresolvable candidate is allowed and left to the spawn gate.**

**Fork C — does creation-time validation require `proceed: true` for `reentry_reference`?** Codex requires it; Claude shows `invoke-contract.md` Step 5 tells authors to omit `user_confirmation` entirely for ordinary authorized continuations, so a legitimately-run handoff would HALT. **Decision: Claude.** Cross-check the ledger only. If `user_confirmation` is present and says `proceed: false` under a `reentry_reference` declaration, that is a genuine contradiction and HALTs; absence is fine, and `proceed: true` is accepted without being required.

**Fork D — is a `1.0.0` artifact carrying the role field a validation failure?** Claude proposed yes, to keep the version field meaningful. Codex objected that this invents a migration failure for otherwise valid existing artifacts and contradicts the settled additive posture. **Decision: Codex.** The settled compatibility rule is behavioral — absent role defaults to `armed_gate`, new artifacts stamp `1.1.0`. Rejecting a valid artifact for a version-field mismatch is a new restriction nobody authorized and buys nothing the default already provides.

Claude's simpler alternative (drop the discriminator; accept either `proceed === false` or a finalized record) is rejected for the reason Claude itself gave: it infers the park shape at validation time, which the operator's "explicit declaration, no inference" ruling excludes, and it leaves the creating skill unable to state what it is parking. Codex's simpler alternative — no new provenance fields in `resume-state.md`, derive execution solely from the ledger — is adopted and folded into the main direction.

## Decision

Adopt the merged direction above. All four forks are resolved; no operator choice remains. The planning phase awaits approval.

## Decision Framing

All four material forks are operator-settled (grill pass, 2026-07-24) and consultants worked within these rulings:

- Embargo scope — settled: narrow for `reentry_reference` only (post-protocol dispatch allowed except re-dispatch of the recorded handoff); `armed_gate` keeps the full embargo, regression-locked.
- Schema version posture — settled: additive optional `parked_handoff_role` under 1.x with `armed_gate` default on absence; enum widens to 1.0.0 + 1.1.0; no breaking bump, no migration tooling.
- Shape declaration — settled: explicit skill input cross-checked against the handoff, HALT on mismatch; no silent classification.
- Re-dispatch prohibition key — settled: match by recorded path or content digest, reusing `next_phase_handoff_path` / `next_phase_handoff_digest`; no new id bookkeeping.

The open mechanics handed to consultants are now resolved in `## Judge Synthesis`: provenance evidence is the finalized `authorized_handoffs` record; the candidate handoff reaches the gate through the already-normalized `handoffPath`; the runbook is rewritten role-conditionally in the three places that currently mandate `proceed: false`.

## Dependencies

- Ledger durability across the compaction boundary gates the whole `reentry_reference` path. Prove it before building on it.

## Detailed Checklist

### Workstream 1 — Gating precondition

- [ ] Prove a finalized `authorized_handoffs` record for a parked handoff ID survives a real park → compact → new-session → resume boundary (`.claude/hooks/infrastructure/hook-state-gates.ts` `getAuthorizedHandoff`; state file `.spec/orchestrator/.hook-state.json`). Treat this as a precondition, not a later regression test. If it does not survive, stop and re-plan the provenance source.

### Workstream 2 — Schema

- [ ] Add optional `parked_handoff_role` with values `armed_gate` and `reentry_reference` to `resume-state.schema.yaml`; absence means `armed_gate`.
- [ ] Widen `_schema_version` from `["1.0.0"]` to `["1.0.0", "1.1.0"]`.
- [ ] Do **not** couple the role field to the version value; a `1.0.0` artifact carrying the role stays valid.
- [ ] Confirm `validate-yaml-frontmatter.ts` strict behavior accepts the optional field and rejects unknown role values.
- [ ] Do not add a provenance array; `operator_authorizations_carried_forward` stays as-is.

### Workstream 3 — Freshness predicate

- [ ] Add typed `parked_handoff_role` to `ResumeStateFrontmatter` and typed `id` to `ParkedHandoff` in `freshness-predicates.ts`; strict types, no `unknown`.
- [ ] Replace `predicateParkedHandoffNotProceeding` with a role-named predicate in the same `evaluateResumeReadiness` chain slot; rename the emitted `predicate=` diagnostic label to match.
- [ ] `armed_gate` (and absent role): keep the exact `handoff.user_confirmation?.proceed !== false` failure and its message text.
- [ ] `reentry_reference`: require a non-empty handoff `id` and `getAuthorizedHandoff(id) !== null`; explicitly reject a provisional-only admission (`getProvisionalSpawnAdmission`).
- [ ] Leave `predicateParkedHandoffPath`, `predicateParkedHandoffDigest`, and `predicateLastGreenVerdictsDoNotClaimParkedPhase` unchanged — all three are already shape-agnostic and correct for an open checkpoint.

### Workstream 4 — Re-dispatch prohibition (two layers)

- [ ] Change `validateResumeDispatch`'s signature to accept the normalized `handoffPath` from `pretool-agent.ts`; do not re-parse the prompt.
- [ ] For a ready `reentry_reference` park only, block when the candidate's canonical repo-relative path equals `next_phase_handoff_path`, or, failing that, when the candidate file's sha256 equals `next_phase_handoff_digest`. Reuse `resolveRepoRelativePath` and `sha256Digest`.
- [ ] Allow an unresolvable or unreadable candidate and defer it to the spawn gate — do **not** fail closed; that would re-impose the workspace-wide block.
- [ ] Label the check in code and in the brief as the secondary assertion; the authoritative refusal is `classifyExistingAdmission`'s `duplicate-handoff-id` hard gate.
- [ ] Leave the `admin-create-resume-state` exception in `validateResumeDispatch` and its `SPAWN_UTILITY_ALLOWLIST` entry unchanged.

### Workstream 5 — Creation skill

- [ ] Add `parked_handoff_role` as a required `admin-create-resume-state` input alongside `workspace` and `next_phase_handoff_path`.
- [ ] Step 2 cross-check: `armed_gate` requires `proceed: false` (unchanged); `reentry_reference` requires a finalized ledger record for the parked handoff ID.
- [ ] `reentry_reference` must not require `proceed: true`; an omitted `user_confirmation` is valid. A present `proceed: false` under `reentry_reference` HALTs `INVALID_HANDOFF`.
- [ ] Stamp `_schema_version: "1.1.0"` on newly created artifacts.

### Workstream 6 — Documentation

- [ ] Rewrite the three `proceed: false` mandates in `compact-boundary-resume.md` (Park step 2, Resume step 4, Refresh Stale Resume State) as role-conditional; add park-time shape selection.
- [ ] Add the ledger-loss recovery note: if the finalized record is gone, the park is unresumable and `admin-create-resume-state` is the exempt recovery lane.
- [ ] Update `framework-overview.md` Session-Boundary Continuity and `resume-round-trip-example.md` only where their one-shape wording is affected.
- [ ] Update `reference-index.md` rows only for surfaces actually touched; add the two-shape vocabulary to `concepts.md`/`llm-context.md` only if "park shape" enters the contract vocabulary.

### Workstream 7 — Tests and verification

- [ ] Regression locks in `test-resume-state-contract.ts`: absent role behaves as `armed_gate`; explicit `armed_gate` with `proceed: true` still fails with the original message; digest mismatch, malformed handoff, missing file, and stale `prepared_at` all still hard-block.
- [ ] New coverage: valid `reentry_reference` passes; no ledger record fails; provisional-only admission fails; missing handoff `id` fails; unknown role value fails.
- [ ] Layer coverage: same-path re-dispatch and byte-identical copied-content re-dispatch are each refused; assert *which* layer refused, so the two enforcement paths are independently pinned.
- [ ] Allowance coverage: an unrelated canonical dispatch and a non-canonical Agent prompt with no handoff path are both permitted under a ready `reentry_reference` park.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify`.

## Acceptance Criteria

- A park taken at an open checkpoint after a completed worker run can be created without HALT and without falsifying `user_confirmation.proceed`, and without requiring `proceed: true` either.
- Resume after such a park, following the documented protocol, permits canonical spawn-lane dispatch without manual `workflow_state` surgery — including dispatches carrying no handoff file at all.
- The gate still hard-blocks: stale/malformed resume-state, digest mismatch, and any attempt to re-dispatch a handoff recorded as `reentry_reference` — matched by recorded path or content digest at the resume layer and by handoff ID at the spawn gate, with tests naming which layer fired.
- The armed-gate park shape behaves exactly as today (regression-locked).
- Existing `1.0.0` artifacts continue to validate and behave unchanged.
- Schema, skill, runbook, and predicates agree on the same two-shape vocabulary; the freshness tests cover both shapes.

## Done Means

Both park shapes are representable, creatable, and resumable end-to-end under the documented protocol, with the armed-gate path regression-locked, the two re-dispatch layers independently tested, and the fail-closed postures intact.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup surface for resume-contract rows (partial read: Skills section page 1 plus grep-targeted resume rows; unrelated sections omitted).
- `.claude/hooks/validation/freshness-predicates.ts` - live predicate chain; `predicateParkedHandoffNotProceeding` and `evaluateResumeReadiness` behavior.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - `validateResumeDispatch` embargo scope and skill exception.
- `.claude/hooks/pretool/pretool-agent.ts` - live dispatch-gate call site; normalizes before calling the resume validator (replaces the seed's nonexistent `pretool-task.ts` anchor).
- `.claude/hooks/infrastructure/enforcement/normalize.ts` - `normalizeInvocation` Agent branch; handoff extraction and ownership preparation.
- `.claude/hooks/infrastructure/shared-promotion.ts` - `prepareHandoffOwnershipForExecution` and its `writeHandoffFile` disk rewrite.
- `.claude/hooks/infrastructure/handoff.ts` - `extractHandoffPathFromText` candidate-resolution contract.
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` - `classifyExistingAdmission` / `classifySpawnAuthorization` `duplicate-handoff-id` hard gate; `SPAWN_UTILITY_ALLOWLIST`.
- `.claude/hooks/infrastructure/hook-state-gates.ts` - `getAuthorizedHandoff`, `getProvisionalSpawnAdmission`, `finalizeProvisionalSpawnAdmission`.
- `.claude/hooks/infrastructure/hook-state-core.ts` - `.spec/orchestrator/.hook-state.json` state path; no TTL or session reset found for `authorized_handoffs`.
- `.claude/skills/admin-create-resume-state/SKILL.md` - creation-time validation contract (Step 2.4).
- `.claude/workflow/orchestrator/compact-boundary-resume.md` - park/resume runbook mandating `proceed: false`.
- `.claude/schemas/resume-state.schema.yaml` - current v1.0.0 frontmatter contract with no discriminator.
- `.claude/workflow/orchestrator/invoke-contract.md` - Step 4 "optional compatibility metadata" language; Step 5 omit-by-default instruction.
- `issues/.scripts/lifecycle.ts` - `createIssueState` used for issue-state creation.

## Doc/Code Tensions

- Confirmed: `freshness-predicates.ts` `predicateParkedHandoffNotProceeding` requires `proceed === false` unconditionally, matching the seed's claim of an unpassable predicate for re-entry parks.
- Confirmed: `admin-create-resume-state` Step 2.4 HALTs `INVALID_HANDOFF` on `proceed: true`, so the honest re-entry artifact is unrepresentable at creation time.
- Confirmed divergence: `invoke-contract.md` Step 4 calls `user_confirmation.proceed` "optional compatibility metadata, not an authorization channel," while the resume gate treats it as the authorization-critical freshness field.
- Confirmed divergence: `invoke-contract.md` Step 5 instructs authors to omit `user_confirmation` for ordinary authorized continuations, so any contract that *requires* `proceed: true` for an already-run handoff contradicts the invoke contract.
- Confirmed: `normalizeInvocation`'s Agent branch calls `prepareHandoffOwnershipForExecution`, which writes the handoff file to disk when ownership changes — normalization is not a pure read, and no doc surface describes it as mutating. Any digest-keyed contract over a handoff file is exposed to that rewrite.
- Confirmed: `extractHandoffPathFromText` returns `null` for prompts with no handoff path, so "the candidate handoff" is absent for ordinary Agent work rather than merely unreadable.
- Diverged: the seed's grounding anchor `.claude/hooks/pretool/pretool-task.ts` does not exist; the live call site is `pretool-agent.ts` (consistent with the Task→Agent rename tracked in a separate issue).
- Confirmed: the seed's "re-entry reference" / "armed-but-unconfirmed" vocabulary has no counterpart in `resume-state.schema.yaml` or the runbook — production practice has outrun the documented contract.

## Addendum Log

- Imported from portable seed `issues/open/resume-dispatch-semantics.md`; grounding anchors re-resolved against live surfaces (one anchor diverged: `pretool-task.ts` → `pretool-agent.ts`).
- Planning grill round 1 (2026-07-24): operator settled embargo scope (narrow for reentry_reference only), schema posture (additive 1.x, armed_gate default), shape declaration (explicit cross-checked input), and re-dispatch key (path + digest).
- Planning synthesis: both consultant positions and both rebuttals merged. Resolved four forks — two-layer re-dispatch enforcement with the ID gate authoritative, normalized `handoffPath` threaded in with unresolvable candidates allowed, no `proceed: true` requirement at creation for `reentry_reference`, and no version/role coupling.
