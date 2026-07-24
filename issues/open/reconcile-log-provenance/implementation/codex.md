# Position

The planning synthesis is implementable as one focused extension of the existing pure-core/thin-CLI structure. The safest patch is to add typed pure helpers beside the current reconciliation helpers, keep directory enumeration and mutation in `import.meta.main`, and extend the existing fixture runner rather than introducing a second harness. `run-reconcile.ts` already presents that architecture explicitly, and `run-fixtures.ts` tests its exported decisions without executing the CLI. (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`; `.claude/skills/admin-apply-framework-update/test/run-fixtures.ts`)

Implementation should preserve the synthesized decisions exactly: execution-date basenames with 12-character range endpoints; a separate rehearsal suffix; same-mode range collision detection across dates; writer-local canonical-path validation; live-only move migration with recorded conflicts; mode-honest rendering; and exclusive final creation. The handoff schema requires `outputs.log_path` to remain an explicit file, so the factory must continue authoring the complete path and the writer must reject disagreement rather than derive a replacement silently. (`.claude/workflow/orchestrator/handoff-schema.md`, `### Outputs`; `.claude/skills/admin-factory-update/SKILL.md`, reconciliation handoff)

One checklist detail needs sharpening during implementation: the declared-path assertion cannot compare against one fully computed expected path while also accepting an execution date supplied by the factory. It should parse the declared basename once, validate the canonical parent directory, fixed stem, date shape, normalized SHA values, mode suffix, and `.md` extension, then return the parsed basename/date for reuse. That makes the illegal path unrepresentable after the boundary and avoids separately implemented regex checks drifting.

# Recommended Direction

1. Export `PREFIX_TO_CATEGORY` additively from `skill-registry.ts`, preserving its current consumers and value shape. The writer can derive `administration` from the established mapping without touching the validator's private duplicate. (`.claude/hooks/infrastructure/skill-registry.ts`, `PREFIX_TO_CATEGORY`; `.claude/hooks/validation/validate-spec-path.ts`, `PREFIX_TO_CATEGORY`)
2. Add strict log-domain types and pure helpers to `run-reconcile.ts`: run mode, parsed declared-log identity, range key, basename construction, same-mode collision selection, migration planning, collision diagnostics, and rendering inputs.
3. Parse and validate `outputs.log_path` at the CLI boundary before enumerating or mutating workspace state. The validator currently permits root-scoped output patterns even when a workspace is active, so the writer's root-scoped destination is consistent with live enforcement; the architecture prose is the divergent surface. (`.claude/hooks/validation/validate-spec-path.ts`, `buildValidSpecPatterns`; `.claude/docs/architecture.md`, `## Deliverable Placement`)
4. Read both canonical and legacy log directories once, feed immutable basename lists to the pure collision and migration planners, and retain the resulting plan for rendering. Treat an absent legacy directory as an empty input; this is an actual external filesystem state, not fallback behavior.
5. Apply live mutations in the synthesized order, then create the rendered log with `flag: "wx"`. Map only `EEXIST` to `HALT: LOG_ALREADY_EXISTS`; propagate every other filesystem error with its path and operation context. The existing writer is unconditional and therefore currently permits clobbering. (`.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `import.meta.main`)
6. Update the two skill documents, architecture wording, and reference-index rows in the same patch so the authored handoff, runtime parser, artifact template, and indexed description remain one contract.

# Risks

- **Path-validation drift:** constructing one expected path and separately regex-validating another creates two contracts. Return a parsed identity from one boundary function and reuse it for collision checks and rendering.
- **Mode collision mistakes:** range scans must compare both endpoint SHAs and mode. Otherwise a rehearsal can incorrectly block its live execution, contradicting the approved plan.
- **Partial migration:** migration conflicts are non-blocking, but ordinary move errors are not. Do not classify permission, I/O, or malformed-source failures as benign conflicts; only an already-occupied destination belongs in `blocked`.
- **Write-race residue:** the preflight scan is advisory; `wx` is authoritative. If another process creates the log after state writes begin, the run can repair state and then HALT without its own log. The approved plan accepts final exclusive creation as the race closer, so implementation should not invent lock files or rollback. The limitation should remain explicit in implementation verification rather than being hidden by broad error handling.
- **Documentation overreach:** only correct the false active-workspace restriction. Root patterns are unconditionally included by `buildValidSpecPatterns`; no wider placement redesign is needed. (`.claude/hooks/validation/validate-spec-path.ts`, `buildValidSpecPatterns`; `.claude/docs/architecture.md`, `## Deliverable Placement`)

# Simpler Alternative

The smallest acceptable implementation is the synthesized plan itself with pure helpers added to the current script and fixture file. Do not add a logging service, migration framework, CLI subprocess harness, shared path-policy module, or validator refactor. Those abstractions do not reduce this issue's net complexity and would expand the change beyond one reconciliation lane.

# Checklist

- [ ] Export the existing category map without changing registry behavior.
- [ ] Add strict run-mode and log-identity types.
- [ ] Implement one parser/validator for canonical parent, date shape, stem, SHA endpoints, rehearsal suffix, and extension.
- [ ] Implement range-key construction and same-mode collision scanning over canonical basenames.
- [ ] Implement pure legacy migration planning with distinct `moves` and occupied-destination `blocked` results.
- [ ] Export mode-aware `renderLog` with `created`, `mode`, `status`, repair tense, migration evidence, and unmigrated evidence.
- [ ] Wire preflight before all mutations; keep dry-run mutation-free.
- [ ] Use move-only live migration and preserve blocked source files.
- [ ] Use exclusive final log creation and a specific `EEXIST` diagnostic.
- [ ] Preserve `DONE\nLog: <path>` and existing workspace repair behavior.
- [ ] Update factory and owner skill docs, architecture placement wording, and reference-index descriptions.
- [ ] Add fixtures for different ranges, cross-date identical ranges, rehearsal/live coexistence, malformed and noncanonical paths, migration idempotence/conflicts, mode-honest bytes, and collision diagnostics.
- [ ] Run `bun run test:apply-framework-update-reconcile`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

## Rebuttal Addendum

Claude found two material omissions that should be adopted. First, the current verification list does not type-check `run-reconcile.ts` or its fixture: `tsconfig.hooks.json` excludes skill scripts and `skills:typecheck` names only the pre-update-check pair. Appending the reconcile script and fixture to the existing `skills:typecheck` command is the host-native fix, and the proposed command already passes against the current tree. (`tsconfig.hooks.json`, `include`; `package.json`, `skills:typecheck`) Second, expected-path construction must use `rootSpecPath`, not `resolveInRepo`, because `resolveRepoPathField` resolves `.spec` through the same `specBaseDir()` and therefore honors `TAMDOMA_TEST_SPEC_ROOT`. (`.claude/hooks/infrastructure/paths.ts`, `resolveRepoPathField`, `rootSpecPath`)

I also agree that the factory-authored filename date is the only date the writer should use. Parsing it once and threading it into both basename reconstruction and `renderLog` preserves purity and prevents a midnight split between filename and frontmatter. Claude's `extractLogDate` plus full expected-path equality is a sound refinement of my parsed-identity recommendation, provided the SHA inputs are validated and normalized before basename construction. Its suggestion to compare the date-stripped canonical basename identity is likewise simpler than teaching the collision scanner a second range/mode grammar.

Two proposed changes should not enter the synthesis unchanged:

1. `mkdirSync` must not move ahead of all collision preflight. The approved planning order explicitly performs destination validation, range-collision detection, and migration planning before mutation. Creating the canonical directory is itself a filesystem mutation, so placing it before the collision scan weakens the no-mutation-on-HALT boundary. Read an absent canonical directory as an empty basename list, finish preflight, then create it immediately before the first live migration move or final log creation. This still guarantees a migration destination exists without changing the approved transaction shape. (`issues/open/reconcile-log-provenance/planning/plan.md`, `Workstream 5 — Wiring and docs`; `.claude/skills/admin-apply-framework-update/scripts/run-reconcile.ts`, `import.meta.main`)
2. The `EEXIST` diagnostic should not unconditionally claim that state repairs were written. A racing exclusive-create failure can occur during a rehearsal, during a live run with no repaired workspaces, or during a live run after repairs. The approved diagnostic contract requires the existing path and merge range; adding a universal state-write disclosure would be false in two of those cases. If synthesis wants mutation disclosure, it must be derived from actual mode and applied outcomes, not hardcoded into `logAlreadyExistsHalt`.

Claude's typecheck and index-coverage observations should expand verification to include `bun run skills:typecheck` and add the missing fixture index row. Its warning about filesystem fixtures is also correct: keep migration tests at the pure-planner boundary because the dedicated fixture command has no spec-sandbox preload. (`package.json`, `test:apply-framework-update-reconcile`, `hooks:selftest`; `.claude/docs/reference-index.md`, admin fixture rows)

## Addendum Log

- 2026-07-24: Scaffold created during seed import.
- 2026-07-24: Added Codex's independent implementation position from the approved planning synthesis and live runtime surfaces.
- 2026-07-24: Added Codex's implementation rebuttal, adopting the missing typecheck/root-spec/date refinements while preserving mutation-free preflight and mode-accurate race diagnostics.
