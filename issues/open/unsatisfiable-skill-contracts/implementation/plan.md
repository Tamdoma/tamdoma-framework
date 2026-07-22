# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Execute the approved planning synthesis — fix the partner-identity comparison field, make Lens handoffs canonically valid with an explicit log-only posture, universalize the canonical log lane, and land the three closure checks with a full fleet sweep.
- Execution outcome sought: A correctly activated install runs every connector subroutine end-to-end, writes its execution log, and passes the framework's own validators, with no operator edits to frontmatter, hooks, hook state, or the registry.
- Why this implementation matters now: The shipped skill is unusable as delivered on any tenant whose partner id differs from its display name, and the halt it emits recommends a destructive identity rewrite.
- Constraints and exclusions: Stored partner identity stays the partner `id`; gates not weakened; doctor stays read-only; no per-install remediation; no consumer-side binding declaration surface; window mechanism unchanged.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — including removing the connector runner's duplicate envelope validator and its duplicate required-input table rather than formalizing them.
- Execution trigger: Implementation synthesis approved and issue marked `I-ready`.

## Implementation Scope

Six ordered steps over the surfaces named in the planning synthesis: doctor comparison + executable identity gate; posture loader + deliverable exemption + fixture normalization + canonical-validator adoption in the connector runner; the coupled log-lane gate change and write-lane probe universalization; the remaining closure checks (shared-state binding, posture/output cross-check, shared fixture scanner); fleet sweep; documentation.

## Non-Goals

Inherited unchanged from `planning/plan.md` `## Non-Goals`, plus two synthesis-settled exclusions:

- No consumer-side shared-state frontmatter declaration in `connectors/doctor.md` — the producer-owned `ProducesConsumerBinding` extension is the single declaration authority; executable comparison behavior is proven by connector fixtures, not metadata.
- No retained `REQUIRED_INPUTS_BY_TARGET` duplicate once the runner calls `validateHandoffSchema` — required-input diagnostics are owned by the canonical manifest validation; the Lens second pass keeps only genuinely Lens-specific semantics (target allowlist, partner-identity gate).

## Deliverables

1. `connectors/doctor.md` Step 3 comparing stored value vs partner record `id`; comparison field named in both skills' prose; new executable identity-agreement gate in `verify-connector-fixtures.ts` with positive (id matches, display name differs) and negative (id mismatch → `INVALID_PARTNER_IDENTITY` only on genuine mismatch) fixtures.
2. `loadSubroutineHandoffOutputMode` in `subroutine-registry.ts` with distinct outcomes (missing-file / unparseable / absent-default / log-only); deliverable exemption in `validateHandoffOutputs` via the pure `getCanonicalSubroutines`; `handoff_output_mode: log-only` on `connectors/doctor.md` and `connectors/verify-closures.md` only.
3. All six `fixtures/handoffs/*.json` canonical-envelope complete; `client-review.json` carries `deliverable_dir` in both `inputs` (manifest requirement) and `outputs` (envelope requirement); `verify-closures.json` outputs stay log-only; runner validates via `validateHandoffSchema` with one fixture-owned validation context.
4. `validate-orchestrator-work.ts` canonical-log branch without the `outputType === 'log'` condition, coupled in the same change with the universalized direct-log probe in `checkSkillWriteLanes`.
5. Producer-side discriminated shared-state variant on `ProducesConsumerBinding`; partner-name→record-id pairing registered on `admin-activate-partner`; posture/output cross-check keyed on envelope-deliverable semantics; new shared handoff-fixture scanner (pure check + live scan + test runner) with stable finding codes.
6. Fleet sweep record in `## Review Addendum`; documentation updates (`validation.md`, `handoff-schema.md`, skill prose, touched `reference-index.md` rows).

## Risks

1. **Sweep-order blast radius (highest).** Universalizing the write-lane probe without the gate change (or vice versa) flips every artifact-typed skill to `DIRECT_LOG_CONTRACT_MISSING` fleet-wide. Mitigation: Step C is one coupled change — `validate-orchestrator-work.ts:241` and `validate-write-lane-reachability.ts:91` together — verified by `test-write-lane-reachability.ts` in the same step.
2. **Exemption leaks wider than intended.** A loader that collapses malformed posture values to a default could silently waive the deliverable requirement. Mitigation: distinct loader outcomes; only an explicit valid `log-only` exempts; unparseable/malformed propagates as a validation error; negative tests for malformed, mixed, empty, and undeclared selections.
3. **Canonical validator is stricter than the three known gaps.** `validateHandoffSchema` also runs delta, output-path, manifest, verified-inputs, operator-invariant, and business-data checks; normalized fixtures may trip requirements beyond `id`/`skill`/deliverable. Mitigation: normalize against full validator output; pin expected warnings explicitly.
4. **Diagnostic masking after validator replacement.** An `invalid-*` fixture failing for an incidental envelope reason instead of its named diagnostic hides regressions. Mitigation: after normalization, assert each named diagnostic fragment against the canonical validator's actual error output; only genuinely Lens-specific diagnostics remain asserted in the Lens layer.
5. **Future consumer drift on the identity comparison.** With a producer-side-only binding declaration, a rewrite of doctor Step 3 changing the comparison field is not caught by the binding scanner. Accepted per planning fork 5; mitigated by the executable identity fixtures (deliverable 1) asserting the comparison targets `record.id`.
6. **Runner time budget.** The canonical validator reads skill/subroutine registries per fixture. Mitigation: one shared fixture-owned validation context for explicit deterministic state; keep the 20 000 ms budget assertion; measure the canonicalized runner and optimize only if the measured run needs it.
7. **Documentation/index drift.** `validation.md` and the `reference-index.md` row for `validate-orchestrator-work.ts` correctly describe the current `log`-only restriction; both must change in the same patch as the gate.

## Ordered Execution Structure

**Step A — field agreement (first).**
- A1: Edit `connectors/doctor.md` Step 3 to compare the partner YAML `name` (which holds the partner `id`) against the returned partner record's `id`; name the comparison field explicitly in `admin-activate-partner/SKILL.md` and `connectors/doctor.md` prose; verify the halt text never recommends rewriting a correct identity.
- A2: Add an executable identity-agreement gate to `verify-connector-fixtures.ts` (today's `validatePartnerIdentity` checks YAML shape only): positive fixture (id matches, display name differs → pass) and negative fixture (id mismatch → `INVALID_PARTNER_IDENTITY`).

**Step B — canonical handoff validity (second; restores the window path).**
- B1: Add `loadSubroutineHandoffOutputMode` to `subroutine-registry.ts` with distinct outcomes: missing-file, unparseable, absent (default), `log-only`. Closed value set. Do not template on `loadSubroutineInputs`' collapse-to-null-and-warn semantics — malformed posture must surface as an error outcome that output validation propagates, never a silent default.
- B2: Amend `validateHandoffOutputs` in `validate-handoff-schema.ts`: keep `log_path` unconditional; exempt the deliverable requirement only when the handoff's explicit subroutine selection (via the pure `getCanonicalSubroutines(h)` — no validator reordering) is non-empty, error-free, and every selection resolves to `log-only`. Empty, mixed, locally planned, undeclared, or errored selections keep the requirement. Batch (`work.items`) requirements unchanged.
- B3: Add `handoff_output_mode: log-only` to `connectors/doctor.md` and `connectors/verify-closures.md` frontmatter only.
- B4: Normalize all six `fixtures/handoffs/*.json` to the canonical envelope (`id`, `skill: dev-lens-connector`, mode/output/confirmation fields as applicable), validating each against the full canonical validator output. `client-review.json` gains `outputs.deliverable_dir` and keeps `inputs.deliverable_dir` (manifest and envelope are different contracts); `verify-closures.json` outputs stay log-only.
- B5: Replace the runner's local `validateHandoff` envelope subset AND its `REQUIRED_INPUTS_BY_TARGET` table with a `validateHandoffSchema` call using one fixture-owned `createHandoffValidationContext` per runner invocation. Required-input diagnostics (e.g. `Missing required input: applied_annotations_path`) are asserted against the canonical validator, which owns them via effective-manifest validation. The Lens second pass retains only the target allowlist and partner-identity gate. Re-assert every `invalid-*` fixture's named diagnostic against its owning layer after normalization. Keep the 20 000 ms budget assertion; measure before optimizing.

**Step C — universal log lane, one coupled change (third).**
- C1: Remove only `&& owner.outputType === 'log'` from `decideSkillOutputPath`'s canonical-log branch (`validate-orchestrator-work.ts:241`); exact-name lookup, category match, malformed-entry refusal, and all other classifications unchanged.
- C2 (same change): Drop the `outputType !== 'log'` early return in the pure `checkSkillWriteLanes` (`validate-write-lane-reachability.ts:91`) so the direct-log probe runs for every valid registered contract — the pure check is the surface the hook tests exercise; the live scan delegates to it.
- C3: Regression-prove both writer paths: extend `test-declared-output-window.ts` and orchestrator-write tests with an artifact-typed-skill canonical-log-write fixture (canonical lane with no window; window-admitted `outputs.log_path`); `test-write-lane-reachability.ts` green in the same step.

**Step D — remaining closure checks (warn-first).**
- D1: Extend `ProducesConsumerBinding` (`contracts.ts`) with the minimal discriminated shared-state variant (`{ skill, shared_state: { stored_field, record_field } }`), preserving the existing `{ skill, input }` variant. Register the pairing on `admin-activate-partner`'s `produces` entry only (`stored_field: name`, `record_field: id`, consumer `dev-lens-connector`). Teach `checkProducerConsumerBindings` to verify the variant with a new violation code; malformed bindings are violations. No consumer-side declaration surface.
- D2: Add the posture/output cross-check: a `log-only` subroutine must not declare envelope-deliverable-class outputs (`deliverable_dir`/`deliverable_path` semantics) — scratch-artifact outputs like verify-closures' `closure_audit` are permitted; the check keys on envelope-deliverable semantics, not on any path-typed output.
- D3: Add the shared handoff-fixture scanner as a pure-check + live-scan pair under `.claude/hooks/validation/` with a `test-*.ts` runner, mirroring the `checkSkillWriteLanes`/`scanLiveWriteLaneReachability` split: discover `.claude/skills/*/fixtures/handoffs/*.json`; non-`invalid-*` fixtures must pass `validateHandoffSchema`, `invalid-*` fixtures must fail it. Severity in the runners: Lens-connector/activate-partner findings block; other skills emit structured warnings with stable finding codes.

**Step E — fleet sweep.** Run the three extended checks fleet-wide via `bun run hooks:verify` / `bun run framework:verify`; record every finding with its code in `## Review Addendum`; fix mechanically equivalent in-class findings; record out-of-class failures without absorbing them; escalate findings requiring new semantic contracts or runtime-ownership changes.

**Step F — documentation.** `.claude/docs/validation.md` (canonical log lane valid for every registered skill; window remains exact handoff authority), `.claude/workflow/orchestrator/handoff-schema.md` (log-only posture rule), both skills' prose, and every touched `.claude/docs/reference-index.md` row.

## Review Addendum

None yet.

## Regression Checklist

- [ ] A: doctor comparison targets `record.id`; identity fixtures (positive id/name-differ, negative mismatch) pass; halt fires only on genuine mismatch.
- [ ] B: malformed/mixed/empty/undeclared posture selections keep the deliverable requirement (negative tests each); all-log-only explicit selection exempts; `log_path` requirement unconditional; batch handoffs unchanged.
- [ ] B: all six fixtures pass or fail exactly as named through `validateHandoffSchema`; `client-review.json` dual `deliverable_dir` intact; runner under the 20 000 ms budget.
- [ ] C: artifact-typed skill writes its canonical log with no window; window-admitted `outputs.log_path` still works; wrong skill name, wrong category, aliases, malformed paths still block; `test-declared-output-window.ts` and `test-write-lane-reachability.ts` green.
- [ ] D: existing deliverable bindings unbroken (`test-producer-consumer-bindings.ts`); malformed shared-state bindings are violations; posture cross-check passes verify-closures (scratch output) and fails a log-only subroutine declaring an envelope deliverable; fixture scanner blocks on Lens path, warns elsewhere with stable codes.
- [ ] E/F: `bun run hooks:typecheck`, `bun run hooks:verify`, `bun run framework:verify` green; every sweep finding dispositioned in `## Review Addendum`; docs and index rows match behavior.

## Rollout Notes

- Steps land in order A → B → C → D → E → F; C's two edits are one atomic change (risk 1).
- Warn-first severity for non-Lens findings is inherited operator-locked posture; stable finding codes are required so warn-first cannot decay into permanent noise.
- No migration residue expected: the removed duplicate validator and required-input table are deleted, not deprecated.

## Done Means

A fresh install following the documented activation and preflight sequence completes every connector subroutine, writes every log via the canonical lane, all shipped fixtures validate canonically through the connector runner, and the three closure classes are caught by automated verification — blocking on the Lens path, warning fleet-wide — with all verification suites green.

## Grounding Anchors

- `.claude/hooks/validation/validate-handoff-schema.ts` - validator call order, `validateHandoffOutputs`, unconditional `loadEffectiveManifest`/`validateManifestInputs` ownership of required-input diagnostics, `createHandoffValidationContext` injection seam.
- `.claude/hooks/validation/validate-orchestrator-work.ts` - canonical-log-lane condition (`:241`) and window override the gate change preserves.
- `.claude/hooks/validation/validate-write-lane-reachability.ts` - pure `checkSkillWriteLanes` probe gate (`:91`) and live-scan delegation; the coupled edit's second half.
- `.claude/hooks/validation/validate-producer-consumer-bindings.ts` - binding scanner extended with the shared-state variant.
- `.claude/hooks/types/contracts.ts` - `ProducesConsumerBinding`/`ProducesEntry` types the discriminated variant extends.
- `.claude/hooks/infrastructure/subroutine-registry.ts` - home of the new posture loader; `getCanonicalSubroutines` purity; `loadSubroutineInputs`' collapse-to-null semantics rejected as the loader template.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - duplicate envelope validator and `REQUIRED_INPUTS_BY_TARGET` both replaced; identity gate extended; 20 000 ms budget.
- `.claude/skills/dev-lens-connector/subroutines/connectors/verify-closures.md` - `closure_audit` scratch output grounding the envelope-deliverable-semantics cross-check definition.
- `.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md` - consumer comparison defect; log-only posture target.
- `.claude/skills/admin-activate-partner/SKILL.md` - producer contract; binding registration site.
- `.claude/hooks/tests/test-fixture-consumer-state-isolation.ts` - precedent for fixture-owned validation-context isolation.
- `issues/.scripts/lifecycle.ts` - lifecycle phase and transition authority.

## Doc/Code Tensions

- **Confirmed (synthesis pass):** `validateHandoffSchema` runs `loadEffectiveManifest` + `validateManifestInputs` unconditionally over the canonical subroutine selection, emitting `Missing required input: <key>` errors — required-input diagnostics for normalized fixtures are canonical-validator-owned, so the runner's `REQUIRED_INPUTS_BY_TARGET` is a duplicate to remove, not a layer to keep. (Corrects the layer split asserted in Claude's independent position.)
- **Confirmed (synthesis pass):** `loadSubroutineInputs` collapses missing/absent/malformed to `null` with a console warning — unsuitable semantics for an authority-bearing exemption loader; the new posture loader keeps distinct outcomes.
- Inherited tensions from `planning/plan.md` `## Doc/Code Tensions` remain accurate and binding.

## Addendum Log

- 2026-07-22: Scaffold created during portable seed import.
- 2026-07-22: Implementation synthesis — merged both independent positions and rebuttals; six forks resolved on live evidence (diagnostic ownership → canonical validator; binding stays producer-side per planning fork 5; probe edit pinned in the pure check, coupled with the gate change; posture loader gets distinct outcomes; validation context is for determinism not perf; cross-check keys on envelope-deliverable semantics).
