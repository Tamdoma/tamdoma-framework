# Intake: handoff-draft-outputs

## Scope
A resolver draft never reports RESOLVED when handoff validation would reject its missing outputs. One standalone issue, completion owner for #108.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#108
- Operator: 2026-09-30 chart-issues note "3 new issues pulled about the /admin-factory-update settings. Let's chart it out. Use slot B (codex, already exisiting as a pane)."

## Source: Tamdoma/tamdoma-framework#108
# handoff-resolver draft omits outputs required by handoff validation

Source: Tamdoma/tamdoma-framework#108
URL: https://github.com/Tamdoma/tamdoma-framework/issues/108

Unverified intake.

## Observation
`bun .claude/hooks/infrastructure/handoff-resolver.ts draft admin-fetchmerge --mode direct` returned `status: RESOLVED` with a draft handoff that has no `outputs` object:

```json
{ "$schema": "handoff-v1", "id": "…", "mode": "direct", "skill": "admin-fetchmerge", "inputs": {} }
```

Invoking the skill with that draft was blocked by `handoff-schema-invalid`, one field at a time:
- `Missing outputs object (required for deterministic handoffs)`
- then `Missing outputs.log_path (required for log enforcement)` and `Missing outputs.deliverable_dir (required unless the skill output-type is log)`

The resolver reports RESOLVED with no missing fields, but validation (`.claude/hooks/validation/validate-handoff-schema.ts`, `validateHandoffEnvelope` / `validateHandoffOutputs`) rejects its output.

Observed at consumer Stopsol commit `3bef508e`, before updating to release `2ea28369`. Not checked on the new release.

## Location
`.claude/hooks/infrastructure/handoff-resolver.ts` (draft) vs `.claude/hooks/validation/validate-handoff-schema.ts`. Hit through the canonical skill-crossing lane that `admin-factory-update` step 3 prescribes.

## Reproduction
1. `bun .claude/hooks/infrastructure/handoff-resolver.ts draft admin-fetchmerge --mode direct`
2. Save `draft_handoff` as a handoff file under the orchestrator handoffs folder.
3. Invoke the skill with that path. The pretool hook blocks it with `handoff-schema-invalid`.

## Expected behavior
Not provided.

## Urgency
Every direct-mode crossing through the resolver needs hand-added outputs, found by trial and error.

Known workaround: add `outputs.log_path` (administration logs lane for the skill) and `outputs.deliverable_dir` (administration deliverables lane for the skill) by hand.

## Source: operator 2026-09-30
3 new issues pulled about the /admin-factory-update settings. Let's chart it out. Use slot B (codex, already exisiting as a pane).

## Agent findings
See ../legacy-update-adoption/slots/map-merged.md F4. Resolver never drafts or counts outputs (handoff-resolver.ts:612,623,861,924); validator requires outputs, log_path and deliverable_dir unless output-type log (validate-handoff-schema.ts:1239,1301). Reproduced RESOLVED without outputs for admin-project-status (A) and cast-draft-changelog (B). Not on the current updater path: admin-factory-update is positional and needs no handoff. handoff-drafting.md:84 forbids guessing output paths. Stale example at input-resolution.md:203 uses removed outputs.deliverable_path.
