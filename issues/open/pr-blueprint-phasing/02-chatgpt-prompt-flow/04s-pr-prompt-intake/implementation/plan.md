# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the approved prompt-intake phase — load the current master prompt for a client run, fill its variable block from client business data, carry anti-index framing (title/framing variety, not removal of index analysis), and confirm ChatGPT readiness.

Execution outcome sought: A run that references the immutable master prompt, fills the `VARIABLES TO FILL IN` block with per-variable provenance, carries anti-index steering through the sanctioned variable fields, runs a read-only ChatGPT precondition check, and emits the artifacts leaf `05s-pr-angle-checkpoint` consumes.

Why this implementation matters now: Prompt input-quality controls must exist before campaign ideation starts; the Good Gene Medical run proved the prompt works but needed manual steering off crowded index angles.

Constraints and exclusions: Do not edit the master-prompt body, including its scoring weights. Do not automate ChatGPT login. Do not invent business facts.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the intake artifact model and the wave-1 contract barrier is satisfied.

## Implementation Scope

- Implement prompt-source resolution and an immutable snapshot with a content hash.
- Implement business-data resolution through the discovery lane and the variable-block fill with provenance.
- Implement the anti-index variable steering and the read-only ChatGPT precondition check.
- Implement the artifact set and the leaf-05 handoff contract.

## Ordered Execution Structure

1. Resolve the prompt source and snapshot it with a content hash.
2. Resolve client context through the business-data discovery lane, with web fallback and provenance.
3. Fill the `VARIABLES TO FILL IN` block; carry anti-index framing through the sanctioned fields.
4. Run the read-only ChatGPT precondition check; HALT to operator when logged out.
5. Emit the artifact set: snapshot + hash, provenance ledger, filled prompt, precondition evidence.
6. State the artifact contract leaf 05 consumes.

## Regression Checklist

- [ ] The master-prompt body is unchanged in the filled prompt.
- [ ] `.temp/pr-prompt.md` is never overwritten by a run.
- [ ] Per-variable provenance is complete: every filled variable is tagged with its source tier.
- [ ] The HALT path (unresolved core identity or logged-out ChatGPT) writes a resumable record.
- [ ] No credential / login-automation op is authored.

## Rollout Notes

This phase is safe to implement before the final deliverable leaves because it only prepares prompt-reference, client-context, and filled-prompt artifacts plus a read-only precondition check; it executes no live campaign.

## Done Means

- Intake produces the prompt snapshot, filled variable block with provenance, and precondition evidence according to contract.
- The handoff into `05s-pr-angle-checkpoint` is defined: the filled prompt plus precondition evidence.

## Framework Anchors

### Skills

- `browser-core` global skill.
- `.claude/skills/_shared/business-data-discovery.md` — the business-data resolution lane the intake consumes.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
