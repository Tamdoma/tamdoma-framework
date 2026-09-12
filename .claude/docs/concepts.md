# Framework Concepts

| Concept | Meaning |
|--------|---------|
| Handoff | Structured invoke contract between phases or direct runs |
| Checkpoint | Explicit user approval boundary |
| Deterministic verification | Hook-owned existence and placeholder checks after skill completion |
| Verification phase | Explicit `test-verify` skill phase for deeper cross-reference checks |
| Shared deliverable | Runtime output promoted from project-local scope into `/.spec/shared/deliverables/` |
| Verification gate script | Skill-owned post-skill script that blocks progression on contract violations |
| Extension | Named declarative blueprint composition unit in `.claude/extensions/<id>/` that inserts phases and contributes to target phases when selected. See [extensions](extensions.md). |
| Phase-boundary contract coverage | Blueprint-authored `## Phase Contracts` section scanned by `framework:verify` |
| Render-layer slice | A named region of rendered HTML a verifier subroutine reads. Named slices: body, meta, head, script, head-link. |
| Operator invariant | Workspace-scoped `INV-N.md` declaration that resolver-populates into handoff `operator_invariant_refs[]` until superseded |
<<<<<<< HEAD
| Workspace Resume State | Workspace-scoped `resume-state.md` artifact that preserves the park shape across a context boundary with an explicit park role: `armed_gate` for an unconfirmed next-phase handoff, or `empty` for a park with nothing queued (the handoff path and digest apply to the non-empty role). Unlike Handoff it is not the invoke payload, unlike Checkpoint it is not approval, unlike Deterministic verification it does not re-verify deliverables, unlike an Approval Log entry it is machine-read, unlike a Correction it is not cross-run learning, and unlike an Operator invariant it is one-shot resume evidence. |
=======
| Workspace Resume State | Workspace-scoped `resume-state.md` artifact that preserves the park shape across a context boundary with an explicit park role: `armed_gate` for an unconfirmed next-phase handoff, `reentry_reference` for an already-run handoff retained only as resume provenance, or `empty` for a park with nothing queued (the handoff path and digest apply to the two non-empty roles). Registers retire superseded or closed entries into a digest-pinned `resume-state-archive.md` sidecar so the live artifact stays bounded. Unlike Handoff it is not the invoke payload, unlike Checkpoint it is not approval, unlike Deterministic verification it does not re-verify deliverables, unlike an Approval Log entry it is machine-read, unlike a Correction it is not cross-run learning, and unlike an Operator invariant it is one-shot resume evidence. |
>>>>>>> 802cbbbb3 (feat(resume-state-retention): digest-pinned archive sidecar for retired registers)
| Regeneration ownership | A baseline producer creates the full initial artifact; a downstream enricher writes its owned region later; an owned region is the declared subtree assigned to that enricher; the regeneration invariant requires a producer rerun to preserve valid downstream-owned regions or halt before mutation. |

## Phase-Boundary Contract Coverage

Blueprints declare cross-phase promises in `## Phase Contracts` with `### Blocking`, `### Advisory`, and `### No Blocking Cross-Phase Contract` tables. Blocking rows use `enforced_by` values `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, or `framework-verify` to name the layer that owns the promise. This is an authoring coverage discipline: handoff-shape validation still validates handoff JSON, deterministic deliverable verification still checks produced files, `test-verify` still performs deeper cross-reference checks, and skill-shape conformance still scans skill structure.

Cross-phase contracts must name the artifact shape at the producer/consumer boundary, not only the phase names. A producer writes and verifies its own evidence shape before the consumer mutates downstream state; the consumer references that evidence rather than recreating its facts. For iterative review, this means source application produces an applied-annotations manifest, deployment produces commit/build/probe evidence, and only then may the connector authorize closure.

## Operator Invariants

Operator invariants are proactive run-scoped contracts declared under `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md`. They bind subsequent active-workspace handoffs through resolver-owned `operator_invariant_refs[]` and hook validation, remaining active until explicitly superseded.
