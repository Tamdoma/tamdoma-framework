# 03 Runtime Validation Planning

## User Intent Snapshot

**Requested change:** Make the plural `subroutines` array enforceable end-to-end in runtime-adjacent validation.
**Outcome sought:** Handoffs, blueprints, and hooks agree on the optional ordered `subroutines` array (0..N exact targets) when entries are present, while Direct Mode and intentionally-delegated Blueprint phases can omit/empty the array and let the spawned skill choose from its advertised catalog.
**Why this matters now:** Issue 01 published the plural-on-handoff contract with an explicit instruction that issue 03 owns the deprecation of singular `handoff.subroutine`, the migration of every named runtime consumer, and the runtime continuity rule. Without this issue, blueprint phases and handoff JSON can drift, `inputs.subroutine` mirrors stay live, and skills can advertise nonexistent subroutines.
**Constraints and exclusions:** Do not migrate skills, do not build the size scanner, do not change the Task invocation envelope, do not introduce a state.md spawn ledger, do not invent fallback target choice or fuzzy matching.
**Decision trigger:** Approve once the migration scope, the four-branch continuity rule, the deprecation-bridge sequence, and the bounded static catalog check are recorded as the execution contract for implementation.

## Scope

- Centralize plural target reading for `handoff.subroutines` and fold legacy singular `handoff.subroutine` (plus the `handoff.inputs.subroutine` mirror) through one helper during the deprecation bridge.
- Migrate the five live runtime consumers of the legacy singular field — `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and the resolver CLI `handoff-resolver.ts` — to plural-aware behavior.
- Add per-entry handoff validation: format `<partition>/<name>`, lowercase kebab-case segments, file existence under the named skill, duplicate-entry detection.
- Add blueprint-to-handoff continuity validation: when a blueprint phase carries a non-empty `subroutines` array, the spawned blueprint-mode handoff must carry the same array verbatim (length, order, content).
- Preserve Direct Mode and delegated Blueprint behavior when `subroutines` is omitted or empty.
- Add a bounded static check inside `bun run framework:verify` (or the existing `bun run contracts:verify` path) for advertised `## Subroutines` catalog entries on skills whose catalog has parseable structure.
- Retire singular compatibility by the end of issue 03 behind a repo-wide grep gate.

## Non-Goals

- Skill migration (owned by 05/06/07/08).
- Size or shape scanning thresholds (owned by 04).
- Task envelope or `Task` invocation API changes.
- Cross-mode active-phase enforcement (Direct Mode handoffs spawned during a blueprint workflow are already gated by `phase-actor.ts`).
- A spawn ledger or "first spawn" runtime signal — the continuity rule is anchored on what the handoff itself carries.
- Locking helper names or specific error-code strings — the brief specifies behavior; identifiers are advisory and the implementer may match existing local conventions.

## Deliverables

1. A single centralized reader for `handoff.subroutines` that folds legacy singular during the bridge and emits a deprecation warning until cleanup.
2. Plural-aware `validate-handoff-schema.ts` with per-entry validation, the tightened kebab-case regex, and the four-branch continuity rule.
3. Plural-aware `library-injection.ts` rule producing the union of always plus per-entry library sets, blocking `legacy_full + plural` and uncovered targets.
4. Plural-aware `context-embed.ts` triggering on any `units/*` entry.
5. Plural-aware `shared-promotion.ts` ownership resolution, blocking on cross-entry ownership conflict.
6. Plural-aware `handoff-resolver.ts` CLI accepting an ordered list of targets and dropping the `inputs.subroutine` mirror write.
7. Bounded static catalog audit invoked from `framework:verify` or `contracts:verify` covering parseable `## Subroutines` tables only.
8. Test coverage spanning per-entry validation, the four continuity branches, plural library-injection paths, plural context-embed and shared-promotion paths, and the deprecation-bridge before/after states.
9. Cleanup commit removing the singular accept path, the `inputs.subroutine` mirror semantics, the `--subroutine` resolver flag, and the `handoff-schema.md` Compatibility subsection — gated by a repo-wide grep check.
10. Tracker update on `issues/skill-shape-migration/README.md` reflecting issue 03 done evidence on completion.

## Inputs Reviewed

- Phase brief: this `planning/plan.md` (pre-synthesis).
- Inherited contract: `.claude/workflow/skill-shape-contract.md` frozen anchors `#blueprint-phase-target-encoding`, `#field-shape-relationship`, `#plural-subroutines-field`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#mode-independent-dispatch`.
- Sibling issue 01 synthesis (`P-synth-01-skill-shape-contract/planning/plan.md`) — decision 8 reverses singular to plural and instructs issue 03 to remove singular by end of phase.
- Live runtime surfaces: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`, `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`, `.claude/hooks/infrastructure/subroutine-registry.ts`, `.claude/hooks/infrastructure/phase-actor.ts`.
- Schema and docs: `.claude/schemas/blueprint.schema.yaml`, `.claude/workflow/orchestrator/handoff-schema.md`, `.claude/workflow/orchestrator/invoke-contract.md`.
- Independent positions: `claude.md`, `codex.md`.
- Rebuttal addendums: `claude.md ## Rebuttal Addendum`, `codex.md ## Rebuttal Addendum`, plus the user-authorized counter-rebuttal round in both files.

## Findings

- After the rebuttal round, both consultant positions converged on the same plural-first migration shape, the same four-branch continuity rule, the same deprecation-bridge sequencing, and the same per-entry validation contract. Codex's independent position carried pre-reversal singular framing; its rebuttal accepted the plural reframing. Claude's independent position dropped advertised-catalog auditing entirely; its counter-rebuttal accepted Codex's compromise to keep a bounded static check inside `framework:verify`.
- The five legacy consumers cannot be migrated piecemeal. Mixed singular/plural readers across hooks would produce non-deterministic dispatch behavior across spawns of the same skill, which is the failure mode issue 01's reversal addendum warned issue 03 to resolve.
- The validator's existing regex `/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/` is too permissive — it accepts uppercase and underscore variants the contract forbids. The tightened regex `^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$` matches the contract's lowercase kebab-case requirement.
- Same-skill enforcement is already implicit because `subroutineFileExists` resolves under the handoff's `skill`. No cross-skill check needs to be added.
- The continuity rule must filter phases by `(name, scope)` because `parseBlueprintPhases` returns `scope` and a single blueprint can use the same skill in multiple phases. Filtering by name alone would block legitimate handoffs at random.
- `library-injection.ts` has no plural concept today and `legacy_full` skills have no per-target loading semantics. Pairing `legacy_full` with non-empty `subroutines` must block; conditional skills must compute the union of `always ∪ subroutines[entry_i]` while keeping `force_load` additive.
- `shared-promotion.ts` ownership semantics across multiple entries must be: agree → use; disagree → block with an explicit error. Silent first-entry-wins corrupts deliverable promotion.
- `context-embed.ts` must trigger when **any** entry starts with `units/`, not just the first slot, because every entry executes inline in array order.
- The deprecation bridge needs a repo-wide grep gate (`rg "handoff\.subroutine\b" .claude` and `rg "inputs\.subroutine\b" .claude`) before the singular accept path is removed; a residual singular writer in any skill or library file will fail-closed silently after removal.
- Direct Mode is exempt from continuity by design — `handoff.blueprint` and `handoff.phase` are null, so the phase lookup never runs. Cross-mode active-phase enforcement is a separate orchestrator-discipline concern owned elsewhere.

## Judge Synthesis

The two consultants ended in convergence after exactly one rebuttal round plus a user-authorized counter-rebuttal. There is no remaining decision fork. The synthesized direction adopts the union of both positions:

- From the converged shape: five-consumer plural migration with one centralized reader; per-entry validation with tightened kebab-case regex, file existence, and duplicate detection; four-branch continuity rule with `(name, scope)` phase resolution and `phase-not-in-blueprint` block; deprecation-bridge sequence with repo-wide grep gate; preserved Direct Mode and delegated Blueprint behavior; size-scanning deferred to issue 04.
- From Codex's catalog-placement compromise: a bounded static catalog audit lives inside `framework:verify` or `contracts:verify`, parses only structured catalogs, and is part of issue 03 deliverables — the per-handoff validator does not read catalogs.
- From Codex's caution on identifiers: helper names and error codes are exemplars, not contract. Behavior is what is specified.

## Decision

Proceed with the plural-first runtime validation migration described above. The execution contract is:

1. One centralized reader for `handoff.subroutines` that folds legacy singular during the bridge and emits deprecation warnings until cleanup.
2. Per-entry handoff validation (format, file existence, duplicate detection) using the tightened lowercase-kebab regex.
3. Four-branch blueprint-to-handoff continuity rule, gated on blueprint mode plus `(phase.name, phase.scope)` resolution, with `phase-not-in-blueprint` as a hard block when the phase cannot be resolved.
4. Plural-aware migration of `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and the resolver CLI in the same issue, with explicit handling of `legacy_full + plural`, target-uncovered, units/* anywhere in the array, and ownership conflicts.
5. Deprecation bridge ends inside this issue: helper folds singular → migrate every consumer → repo grep gate clean → remove singular accept path, `inputs.subroutine` mirror, `--subroutine` resolver flag, and Compatibility doc subsection.
6. Bounded static catalog audit added to `framework:verify` (or `contracts:verify`) covering structured `## Subroutines` tables only; unstructured catalogs are left for issue 04 cleanup.

Helper names, error codes, and the question of whether continuity lives inside `validate-handoff-schema.ts` or a sibling validator file are implementation choices. Behavior is contractual; identifiers are advisory.

## Dependencies

- Inbound: issue 01 (`D-merge-01-skill-shape-contract`) merged. Provides the canonical contract anchors and the singular→plural reversal that defines this issue's surface.
- Outbound: issue 04 (size scanner) consumes the same plural reader and the same centralized helper; issue 05 (dev-build-astro migration) is gated on this issue because it is the first migrated consumer of the plural execution contract at the skill level.

## Detailed Checklist

### Workstream A — Centralize the read

- [ ] Add a single helper in `.claude/hooks/infrastructure/subroutine-registry.ts` (or extend an existing helper there if one fits) that returns the ordered string array of subroutine targets from a handoff.
- [ ] Helper returns `handoff.subroutines` when it is a non-empty array of non-empty strings.
- [ ] During the bridge only, helper folds `handoff.subroutine` (and the `handoff.inputs.subroutine` mirror with current topLevel/mirror parity) into a one-element array and emits a deprecation warning to the hook log.
- [ ] After the cleanup step, helper drops the singular branch and surfaces the legacy field as a blocking error.
- [ ] Every consumer in this issue calls this helper. No site reimplements singular/plural folding.

### Workstream B — Per-entry handoff validation

- [ ] Tighten the entry regex to lowercase kebab-case only: `^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$`.
- [ ] For each entry: validate format, validate file existence via `subroutineFileExists(h.skill, entry)`, block duplicates with an explicit error.
- [ ] Resolve manifest from the **first** entry's subroutine inputs (preserving current `loadSubroutineInputs` precedence). Subsequent entries' frontmatter is consulted by library-injection, not by handoff input validation.
- [ ] Move the legacy `getCanonicalSubroutineId` block behind the centralized reader; delete it during cleanup.
- [ ] Skill existence remains checked before subroutine existence (preserve the current `getSkillByName(h.skill)` precedence).

### Workstream C — Blueprint-to-handoff continuity

- [ ] Trigger only when `h.mode === 'blueprint'` and both `h.blueprint` and `h.phase` are present.
- [ ] Resolve the phase via `parseBlueprintPhases(h.blueprint)` then match on `(phase.name, phase.scope)` — falling back to name alone when `phase.scope` is null on both sides.
- [ ] Compare `phase.subroutines || []` against the centralized reader's return value with these branches:
  - Phase non-empty AND handoff non-empty: arrays must be deeply equal (same length, same order, same strings) — block any mismatch with a precise diff in the error message.
  - Phase non-empty AND handoff empty/omitted: block — the orchestrator stripped a contractually-required ordered set.
  - Phase empty/omitted AND handoff non-empty: block — the orchestrator manufactured targets the blueprint did not authorize.
  - Phase empty/omitted AND handoff empty/omitted: pass (delegated local planning).
- [ ] Block when blueprint resolves but the phase does not (no fall-open).
- [ ] Direct Mode skips continuity entirely; per-entry validation still runs.
- [ ] Blueprint resolution failure is already covered by the existing "Blueprint mode requires blueprint field" path; continuity skips to avoid double-error.

### Workstream D — Library injection plural

- [ ] In `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, replace the singular `selectedLoadSet` path with a plural-aware path.
- [ ] `legacy_full` skills paired with non-empty `subroutines`: block. The skill must declare conditional mode to receive selected targets.
- [ ] Conditional skills with non-empty `subroutines`: for each entry, look up `contract.subroutines[entry]`. Any uncovered entry blocks with all missing entries listed.
- [ ] Compute the loaded library set as the union of `always ∪ subroutines[entry_1] ∪ … ∪ subroutines[entry_n]`, preserving first-seen order, de-duplicating by path.
- [ ] Tag each loaded library with its source set (`always`, `target:<entry>`) for log clarity.
- [ ] Empty/omitted `subroutines` continues to use today's `targets.full` path.
- [ ] `force_load` continues to apply additively after target-set resolution.

### Workstream E — Context-embed and shared-promotion plural

- [ ] `context-embed.ts`: trigger when **any** entry in the centralized reader's array starts with `units/`. The existing `unit_spec_path` plus manifest `embed_as` logic is unchanged.
- [ ] `shared-promotion.ts` `resolveEffectiveOwnership`: iterate entries, run `matchSubroutineOwnership` per entry, then:
  - Exactly one entry yields a non-null ownership: use it (`source: 'subroutine'`).
  - Multiple entries yield ownership values that all agree: use that value.
  - Multiple entries yield disagreeing ownership values: block before execution with an explicit error listing entries and their declared ownership.
  - Otherwise fall through to the existing skill / skill-manifest / default chain.

### Workstream F — Resolver CLI and singular cleanup

- [ ] Add a plural CLI flag to `.claude/hooks/infrastructure/handoff-resolver.ts` accepting an ordered comma-separated list of targets; populate `draftHandoff.subroutines` as an ordered array.
- [ ] Drop the `inputs.subroutine` mirror write in the resolver.
- [ ] Keep the legacy `--subroutine <a/b>` flag accepting one entry mapped to a one-element array during the bridge; remove it in the cleanup step alongside the validator's singular branch.
- [ ] Cleanup (gated by the repo grep check below): remove `getCanonicalSubroutineId`, the `inputs.subroutine` mirror semantics, the singular branch in the centralized reader, the `--subroutine` flag, and the Compatibility subsection in `handoff-schema.md`.

### Workstream G — Tests

- [ ] Per-entry format errors: uppercase, underscore, missing slash, extra slash, empty segment, leading digit/hyphen.
- [ ] Per-entry file existence: one entry missing, last entry missing, all missing.
- [ ] Per-entry duplicate detection.
- [ ] Continuity matching: blueprint phase `[a, b, c]` + handoff `[a, b, c]` passes.
- [ ] Continuity mismatches: order swapped, length diff, content diff, phase-empty-handoff-populated, phase-populated-handoff-empty.
- [ ] Continuity scope disambiguation: same skill in two phases of the same blueprint — only `(name, scope)`-matching phase compares.
- [ ] Phase-not-in-blueprint block when blueprint resolves but the phase does not.
- [ ] Direct Mode plural per-entry validation runs; continuity skipped.
- [ ] Direct Mode delegated: omitted/empty `subroutines` passes.
- [ ] Library injection: union with three entries and overlap; `force_load` additive on top.
- [ ] Library injection: `legacy_full + plural` blocks.
- [ ] Library injection: target-uncovered blocks.
- [ ] Context-embed: `units/*` in first slot, last slot, middle slot — all trigger spec validation.
- [ ] Shared-promotion: agreeing ownership across two entries; disagreeing entries block.
- [ ] Resolver CLI: plural flag round-trips ordered targets; legacy `--subroutine` flag still works during the bridge phase.
- [ ] Deprecation bridge phase: legacy singular `handoff.subroutine` accepted with warning, plural empty.
- [ ] Post-cleanup phase: legacy singular rejected with a blocking error.
- [ ] Static catalog audit: structured catalog with valid IDs passes; structured catalog with a bad shape, a non-existent file, or a cross-skill ID fails; unstructured catalog is skipped (not failed).

### Workstream H — Documentation alignment

- [ ] Remove the `Compatibility` subsection in `handoff-schema.md` during cleanup.
- [ ] Update `invoke-contract.md` lines that still reference the legacy singular resolver flag after the resolver CLI migration.
- [ ] Verify `skill-shape-contract.md` frozen anchors `#blueprint-phase-target-encoding`, `#field-shape-relationship`, `#plural-subroutines-field`, `#explicit-target-execution`, `#omitted-target-local-planning`, `#mode-independent-dispatch` are still valid (no edits expected).
- [ ] If `blueprint.schema.yaml` description for `subroutines` still says "selectable set, not ordered", update it to match the contract.

### Workstream I — Static catalog audit

- [ ] Add a bounded check inside `bun run framework:verify` (or `bun run contracts:verify`, whichever already owns skill-tree audits) that walks every skill's `## Subroutines` table parseable structure.
- [ ] For each parseable advertised entry: confirm `<partition>/<name>` shape, lowercase kebab-case, and that the file resolves under `.claude/skills/<skill>/subroutines/<partition>/<name>.md`.
- [ ] Skip skills whose catalog is unstructured prose; record skipped skills as audit-deferred for issue 04.
- [ ] Audit runs as a verify-time check, never per-spawn.

### Workstream J — Sequencing and gates

- [ ] Land Workstream A first (helper added, no consumers swapped).
- [ ] Land Workstream B (validator per-entry).
- [ ] Land Workstream C (continuity rule).
- [ ] Land Workstream D (library injection migrated).
- [ ] Land Workstream E (context-embed and shared-promotion migrated).
- [ ] Land Workstream F additive phase (plural CLI flag added; singular still accepted).
- [ ] Land Workstream G test backfill across migrated sites.
- [ ] Run the repo grep gate: `rg "handoff\.subroutine\b" .claude` and `rg "inputs\.subroutine\b" .claude` must return only the centralized helper itself plus deprecation tests.
- [ ] Land Workstream F cleanup phase plus Workstream H docs.
- [ ] Land Workstream I static catalog audit (can land in parallel after Workstream A).
- [ ] Run `bun run hooks:verify`, `bun run contracts:verify`, and `bun run framework:verify` at end-of-issue.
- [ ] Update `issues/skill-shape-migration/README.md` Subissue Status row 03 and any affected Migration Status entries with done evidence.

## Acceptance Criteria

- Any invalid entry in `handoff.subroutines` (bad shape, non-existent file, duplicate within the array) fails validation with an explicit error.
- Omitted or empty `handoff.subroutines` remains valid for broad/delegated work in Direct Mode.
- A blueprint-mode handoff whose phase carries a non-empty `subroutines` array must carry that same array verbatim, in the same order; deviations are blocked. A handoff under a phase with empty/omitted `subroutines` may itself be empty/omitted (delegated) and pass.
- A blueprint-mode handoff whose `(phase.name, phase.scope)` does not resolve in the blueprint is blocked, never falls open.
- Direct Mode handoffs are validated per entry only; continuity does not fire.
- All five named runtime consumers route through the centralized reader; no consumer reads `handoff.subroutine` or `handoff.inputs.subroutine` directly after cleanup.
- Library injection produces the correct union for plural targets, blocks `legacy_full + plural`, blocks target-uncovered, and preserves `force_load` additivity.
- Context-embed triggers on `units/*` in any array slot.
- Shared-promotion blocks on cross-entry ownership conflict and uses the agreed value when entries agree.
- The static catalog audit fails when an advertised parseable subroutine ID has bad shape, references a missing file, or crosses skills; it does not fire per-spawn.
- After cleanup, repo-wide grep for `handoff\.subroutine\b` and `inputs\.subroutine\b` returns no live references outside the centralized helper and its deprecation tests.
- `bun run hooks:verify`, `bun run contracts:verify`, and `bun run framework:verify` all pass clean at end-of-issue.

## Done Means

Implementation can land the migration in the sequence above, retire the legacy singular field by end of issue 03, and leave the runtime in a state where every plural target is enforced at handoff time, every non-empty blueprint phase is preserved verbatim into its handoff, every named runtime consumer reads through one helper, and the advertised catalog of every structured skill is statically verified.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log

- 2026-04-26: Planning synthesis. Both consultant files converged on plural-first migration after one rebuttal round plus a user-authorized counter-rebuttal. No live decision fork remains. Plan rewritten to merge the converged scope, the four-branch continuity rule, the deprecation-bridge sequence, the bounded static catalog audit, and the advisory-identifiers convention. Issue root advancing to `P-synth-03-runtime-validation` once both checkouts are renamed.
- 2026-04-26: Counter-rebuttal round (Claude) and rebuttal-of-rebuttal (Codex) added at user request for a deeper debate. Both addendums confirm convergence on the plural migration, the strict no-omission continuity rule for non-empty blueprint phases, and the bounded static catalog audit in `framework:verify`/`contracts:verify`.
- 2026-04-26: Initial independent positions and rebuttal round written.
- 2026-04-25: After issue 01's contract publishes, this issue inherits the deprecation of singular `handoff.subroutine` (migration of `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and hook tests; accept-with-warning during transition; removal by end of 03). The Compatibility subsections published in `handoff-schema.md` and `invoke-contract.md` are the canonical legacy surfaces to migrate.
- 2026-04-25: Updated after issue 01 Direct Mode clarification. Runtime validation must validate advertised subroutine catalog entries and explicit handoff targets, while preserving omitted `subroutine` in Direct Mode so the spawned skill can choose best-fit advertised subroutine(s) without orchestrator context expansion.
- 2026-04-25: Issue 01 contract reversal — `handoff.subroutine` (singular scalar) replaced with `handoff.subroutines` (optional ordered array, 0..N). Validator must check each entry (shape, file existence, same-skill) and treat array order as execution order. Schema work is an additive expansion of the existing optional field, coordinated with `handoff-schema.md` and the resolver. Blueprint-to-handoff continuity (non-empty phase array carried verbatim) is now an enforceable rule. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
- Planning file restored during canonical issue-structure migration.
