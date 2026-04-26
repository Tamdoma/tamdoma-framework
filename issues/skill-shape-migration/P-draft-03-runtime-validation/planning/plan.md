# 03 Runtime Validation Planning

## User Intent Snapshot

**Requested change:** Make skill/subroutine targeting enforceable in runtime-adjacent validation.
**Outcome sought:** Handoffs, blueprints, and hooks agree on the optional ordered `subroutines` array (0..N exact targets) when entries are present, while Direct Mode can omit/empty `subroutines` and let the skill choose from its advertised catalog.
**Why this matters now:** Documentation and generators need validation to prevent drift.
**Constraints and exclusions:** Do not migrate skills or build the scanner in this issue.
**Decision trigger:** Approve validation work after the contract and generation changes exist.

## Scope

- Plan hook/schema validation for the optional `subroutines` ordered array on handoffs and blueprint phases (each entry is `<partition>/<name>`, exists on disk, same-skill).
- Plan handoff/blueprint alignment checks (when a phase carries non-empty `subroutines:`, the spawned handoff must carry the same ordered array).
- Preserve optional/empty `subroutines` for delegated execution.
- Plan validation for advertised subroutine catalog entries used by SKILL.md local planning.

## Deliverables

- Runtime validation scope.
- Regression checks for Direct Mode.
- Contract verification targets.
- Direct Mode local planning validation boundaries.

## Decision

Proceed with validation that enforces selected targets without requiring every invocation to select one.

## Detailed Checklist

- [ ] Validate every entry in `handoff.subroutines` when the array is non-empty: shape `<partition>/<name>`, kebab-case segments, file exists at `.claude/skills/<skill>/subroutines/<partition>/<name>.md`, same-skill only.
- [ ] Preserve skill-only invocation (omitted/empty `subroutines`).
- [ ] Keep validation aligned with blueprint and handoff schemas after the additive expansion (singular scalar → optional ordered array).
- [ ] Validate advertised subroutine catalog entries without requiring handoffs to populate `subroutines`.
- [ ] Validate blueprint-to-handoff continuity: when a phase carries non-empty `subroutines:`, the spawned handoff must carry the same ordered array (no reorder, no skip, no substitute).
- [ ] Leave size scanning to issue 04.

## Acceptance Criteria

- Any invalid entry in `handoff.subroutines` (bad shape, missing file, cross-skill) fails validation.
- Omitted or empty `subroutines` remains valid for broad/delegated work.
- Direct Mode and Blueprint-delegated handoffs (no `subroutines` entries) remain valid and are handled by SKILL.md local planning.
- Validation enforces array order as execution order; it does not invent ordering or fall back to alternate orderings.

## Done Means

Planning is complete when implementation can add validation while preserving Direct Mode.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- 2026-04-25: After issue 01's contract publishes, this issue inherits the deprecation of singular `handoff.subroutine` (migration of `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and hook tests; accept-with-warning during transition; removal by end of 03). The Compatibility subsections published in `handoff-schema.md` and `invoke-contract.md` are the canonical legacy surfaces to migrate.
- Planning file restored during canonical issue-structure migration.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Runtime validation must validate advertised subroutine catalog entries and explicit handoff targets, while preserving omitted `subroutine` in Direct Mode so the spawned skill can choose best-fit advertised subroutine(s) without orchestrator context expansion.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Validator must check each entry (shape, file existence, same-skill) and treat array order as execution order. Schema work is an additive expansion of the existing optional field, coordinated with `handoff-schema.md` and the resolver. Blueprint-to-handoff continuity (non-empty phase array carried verbatim) is now an enforceable rule. Issue 03 Codex draft predates this reversal and designs the validator around the singular field; the next consult-issue pass should re-evaluate the validator design under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
