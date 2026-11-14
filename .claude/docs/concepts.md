# Framework Concepts

| Concept | Meaning |
|--------|---------|
| Handoff | Structured invoke contract between phases or direct runs |
| Checkpoint | Explicit user approval boundary |
| Deterministic verification | Hook-owned existence and resolution checks on declared outputs after skill completion |
| Verification phase | Explicit `test-verify` skill phase for deeper cross-reference checks |
| Shared deliverable | Runtime output promoted from project-local scope into `/.spec/shared/deliverables/` |
| Verification gate script | Skill-owned post-skill script that blocks progression on contract violations |
| Extension | Named declarative blueprint composition unit in `.claude/extensions/<id>/` that inserts phases and contributes to target phases when selected. See [extensions](extensions.md). |
| Render-layer slice | A named region of rendered HTML a verifier subroutine reads. Named slices: body, meta, head, script, head-link. |
| Operator invariant | Workspace-scoped `INV-N.md` declaration that resolver-populates into handoff `operator_invariant_refs[]` until superseded |
| Workspace Resume State | Workspace-scoped `resume-state.md` artifact that preserves the park shape across a context boundary with an explicit park role: `armed_gate` for an unconfirmed next-phase handoff, or `empty` for a park with nothing queued (the handoff path and digest apply to the non-empty role). Registers retire superseded or closed entries into a digest-pinned `resume-state-archive.md` sidecar so the live artifact stays bounded. Unlike Handoff it is not the invoke payload, unlike Checkpoint it is not approval, unlike Deterministic verification it does not re-verify deliverables, unlike an Approval Log entry it is machine-read, unlike a Correction it is not cross-run learning, and unlike an Operator invariant it is one-shot resume evidence. |
| Regeneration ownership | A baseline producer creates the full initial artifact; a downstream enricher writes its owned region later; an owned region is the declared subtree assigned to that enricher; the regeneration invariant requires a producer rerun to preserve valid downstream-owned regions or halt before mutation. |

## Operator Invariants

Operator invariants are proactive run-scoped contracts declared under `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md`. They bind subsequent active-workspace handoffs through resolver-owned `operator_invariant_refs[]` and hook validation, remaining active until explicitly superseded.
