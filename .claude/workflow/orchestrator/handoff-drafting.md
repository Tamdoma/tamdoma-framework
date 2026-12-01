# Handoff Drafting

## Scope

**Read this when:** Running invoke-contract Step 2 for a skill handoff.
**Skip this when:** Verifying files, handling dispatch gating, or processing post-skill results.

## Resolver Command

```bash
bun .claude/hooks/infrastructure/handoff-resolver.ts draft <skill-name> --mode <blueprint|direct> [--blueprint <name>] [--phase <name>] [--scope <name>] [--workspace <name>] [--project <name>] [--overlay <json-file>] [--existing-handoff <json-file>] [--delta-scope <json-file>] [--state <json-file>]
```

The resolver is an internal drafting tool. It emits one `ResolverReport` JSON document on stdout. Malformed args, unknown overlay top-level keys, and path-security-invalid overlay output paths exit non-zero and emit no stdout JSON.

### Compatibility

The handoff carries no `subroutines` field; the `--subroutines` flag is removed and errors when passed. Subroutine selection comes from the blueprint phase `route:` key, or from `route` in the overlay JSON for a targeted dispatch that overrides the phase route.

## ResolverReport

```json
{
  "status": "RESOLVED | AMBIGUOUS | MISSING",
  "draft_handoff": {},
  "resolved_fields": [],
  "ambiguous_fields": [],
  "missing_fields": [],
  "verification_actions": [],
  "orchestrator_next_steps": []
}
```

`RESOLVED` means the draft has a deterministic value. Invoke-contract Step 3 checks the receiving input contract. File existence and content checks belong to the receiving reader before its first real change.

## Outputs

The resolver fills `outputs.log_path` on the resolved draft when the skill's registry entry serves a canonical path; it is not caller-supplied. Other missing output keys return in `missing_fields` with one `provide_output` next step per key. The orchestrator supplies them via the existing handoff or overlay per invoke-contract Step 5, asking the user only when no authorized destination exists.

## Operator Invariant Refs

When root state selects an active workspace, the resolver loads `/.spec/workspaces/<workspace>/orchestrator/invariants/INV-N.md`, filters applicable declarations for the current phase, skill, and scope, and writes the ids into `draft_handoff.operator_invariant_refs`.

This field is resolver-owned. Do not put `operator_invariant_refs` in `user_overlay`; unknown overlay top-level key validation rejects it.

## Precedence

| Level | Source | v1 behavior |
|-------|--------|-------------|
| 1 | `--existing-handoff` | Preserved first. Delta excluded items are not re-resolved. |
| 2 | `user_overlay` | Preserved verbatim when valid. Missing overlay paths become `AMBIGUOUS`, except a `path_class: write-destination` input, which is kept when it does not exist yet; defaults are not substituted. |
| 3 | Prior-log inspection | v1 pass-through through existing handoff or overlay. |
| 4 | Rich blueprint phase contract parsing | v1 pass-through through existing handoff or overlay. |
| 5 | Skill manifest and `skill-dependencies.yaml` | Required inputs, producer-skill next steps, and candidate paths. |
| 6 | Canonical paths | Machine-readable `canonical_paths` in `skill-dependencies.yaml`. |
| 7 | Ambiguous | `ambiguous_fields` plus `orchestrator_next_steps`. |
| 8 | Missing | `missing_fields` plus producer/user next steps. |

`[project]` and `[project_slug]` interpolate only from a real project source: `--project`, the blueprint's `project_binding`, or the existing handoff's `inputs.project_name`. With none, the placeholder stays literal and the input reports `ambiguous_fields` with reason `unresolved_project_placeholder`. A supplied `--workspace` writes `inputs.workspace` only when the receiving skill declares a `workspace` input in the active variant of its SKILL.md receiving manifest or of any entry of the resolved route; a differing existing value is refused (`WORKSPACE_BINDING_CONFLICT`) whether or not the receiver declares it, and no `--workspace` writes nothing. |

## User Overlay

Allowed top-level keys:

- `objective`
- `inputs`
- `outputs`
- `libraries`
- `fidelity_sources`
- `work`
- `options`
- `delta`

Overlay values are user intent. Do not rewrite them from blueprint defaults. If an overlay path other than a `write-destination` input passes path security but is missing on disk, ask the user to fix the overlay or provide the intended path.

## Shared Business

Shared-business inputs resolve only when `skill-dependencies.yaml` declares an exact contract, such as `business_data_path: /.spec/shared/business/`. Candidate-style shared-business folders are ambiguous by default because folder names alone are not enough authority to choose a file.

## Media Path

`media_path` is declared with `resolver_skip: true`. The resolver records that boundary and leaves the value unset. `input-resolution.md` Step 2.6 remains the v1 owner for automatic media photo discovery.

## Anti-Patterns

| Anti-pattern | Correct behavior |
|--------------|------------------|
| Treating `RESOLVED` as a file-content check | Pass resolved paths to the receiving reader for loading and checking. |
| Replacing a user overlay path with a blueprint default | Report `AMBIGUOUS` and fix the overlay. |
| Guessing output paths from naming conventions | Mark missing unless the path came from existing handoff, overlay, or explicit phase contract. |
| Writing `user_confirmation.proceed` from the resolver | Leave optional compatibility metadata to invoke-contract Steps 4 and 5. The resolver never authors authority. |
| Choosing among shared-business candidates by folder name | Ask the user or add an exact canonical contract. |
