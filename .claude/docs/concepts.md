# Framework Concepts

| Concept | Meaning |
|--------|---------|
| Handoff | Structured invoke contract between phases or direct runs |
| Checkpoint | Explicit user approval boundary |
| Deterministic verification | Hook-owned existence and placeholder checks after skill completion |
| Verification phase | Explicit `test-verify` skill phase for deeper cross-reference checks |
| Shared deliverable | Runtime output promoted from project-local scope into `/.spec/shared/deliverables/` |
| Verification gate script | Skill-owned post-skill script that blocks progression on contract violations |
| Phase-boundary contract coverage | Blueprint-authored `## Phase Contracts` section scanned by `framework:verify` |
| Render-layer slice | A named region of rendered HTML a verifier subroutine reads. Named slices: body, meta, head, script, head-link. |

## Phase-Boundary Contract Coverage

Blueprints declare cross-phase promises in `## Phase Contracts` with `### Blocking`, `### Advisory`, and `### No Blocking Cross-Phase Contract` tables. Blocking rows use `enforced_by` values `handoff-schema`, `hook`, `deterministic-deliverable-verification`, `skill-gate-script`, `test-verify`, or `framework-verify` to name the layer that owns the promise. This is an authoring coverage discipline: handoff-shape validation still validates handoff JSON, deterministic deliverable verification still checks produced files, `test-verify` still performs deeper cross-reference checks, and skill-shape conformance still scans skill structure.
