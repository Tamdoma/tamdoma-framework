# Position

The implementation plan's overall shape is correct: expand handoff to plural `subroutines: string[]`, validate per-entry, enforce blueprint-to-handoff continuity, and run the migration through a deprecation bridge that ends with a grep-gated removal of the singular field. Grounded against the live code, however, three specific facts change the execution sequence:

1. **Five consumers, not four.** The inherited planning addendum and the implementation plan's "Coordinate the additive expansion" step (Ordered Execution Plan #2) name `validate-handoff-schema.ts`, `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, and the resolver as the singular-field consumers. `validate-parallel-execution.ts` is also a live consumer — `resolveSubroutine(handoffSubroutine, inputsSubroutine)` at lines 138–143, plus `[partition] = subroutine.split('/')` at lines 320 and 395 inside `validateParallelExecution`, plus `inferPhaseDefaultSubroutine` at lines 149–184 already reads `phase.subroutines` (plural) from blueprint frontmatter. Missing this surface in the migration would leave plural handoffs failing parallel/unit-execution shape checks. It must be added to the consumer list.

2. **Blueprint side is already plural; the contradiction is the description text, not the parser.** `parseBlueprintPhases` in `.claude/hooks/infrastructure/phase-actor.ts:129–148` already reads `subroutines: string[]` and stores it on `ParsedPhase.subroutines`. `.claude/schemas/blueprint.schema.yaml:58–62` keeps the field but its description currently says "Optional allowlist of callable micro-capabilities (selectable set, **not ordered**)." The new contract treats array order as execution order. Step 3 of the Ordered Execution Plan ("Update blueprint schema if needed so phases can carry an ordered subroutines array") therefore reduces to a description text update plus a per-item kebab-case `pattern`, not a structural addition. The blueprint phase array semantics flip from "selectable set" to "ordered execution allowlist" — a contract semantic change that must land in lockstep with the validator.

3. **The canonical reader already exists; it just isn't shared.** `getCanonicalSubroutineId` in `validate-handoff-schema.ts:75–97` already implements the top-level vs. `inputs.subroutine` mirror logic with mismatch-blocks-and-mirror-warns semantics. `context-embed.ts:73–91` re-implements the same logic privately. `shared-promotion.ts:134` and `validate-parallel-execution.ts:138–143` and `library-injection.ts:71` each reach into `handoff.subroutine` directly. Centralizing the reader in `subroutine-registry.ts` (where `subroutineFileExists` and `loadSubroutineInputs` already live) is the correct move and removes three duplicated implementations before the plural migration even starts. Doing this in step 1 of the migration sequence — *before* expanding the type — keeps the downstream consumer changes minimal and uniform.

I agree with the rest of the inherited planning decisions: per-entry validation, four-branch continuity rule, units/* trigger-anywhere in context-embed, cross-entry ownership conflict block in shared-promotion, legacy_full + plural block in library-injection, tightened lowercase kebab-case regex, bounded static catalog audit in `framework:verify`, identifiers as advisory exemplars, and the repo-wide grep gate before singular removal (`rg "handoff\.subroutine\b" .claude` returns 10 files today; `rg "inputs\.subroutine\b" .claude` returns 7).

# Recommended Direction

Execute as a strictly ordered ten-step migration. The order matters because each step keeps existing handoffs valid (the deprecation bridge stays open until step 10) and concentrates risk in steps 4 and 6 where the new contract semantics actually take effect.

**Step 1 — Centralize the reader (preparatory, no behavior change).**
Move `getCanonicalSubroutineId` out of `validate-handoff-schema.ts:75–97` into `.claude/hooks/infrastructure/subroutine-registry.ts` and export it. Inline its callers in `context-embed.ts:73–91`, `shared-promotion.ts:134`, `validate-parallel-execution.ts:138–143`, and `library-injection.ts:71`. Keep semantics identical (top-level canonical, `inputs.subroutine` warns + mirrors). After this step, all four consumers go through one function. No tests should change. `bun run hooks:verify` must pass with zero new errors.

**Step 2 — Expand `HandoffObject` and `ParsedHandoff` types.**
Add `subroutines?: string[]` to `HandoffObject` in `.claude/hooks/types/contracts.ts` and to `ParsedHandoff` in `.claude/hooks/types/index.ts` (next to the existing `subroutine?: string`). Do not remove the singular field. Update the centralized reader from step 1 to a new signature `getCanonicalSubroutines(handoff): { entries: string[], source: 'plural' | 'singular' | 'mirror' | 'none', warnings: string[], errors: string[] }`. Singular still maps to a 1-entry array; plural takes precedence; mismatch between singular and plural is an error; `inputs.subroutine` mirror remains the lowest-priority fallback with a warning. This is the deprecation bridge.

**Step 3 — Tighten the per-entry format regex.**
Replace `/^[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+$/` at `validate-handoff-schema.ts:749` with `/^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/`. Verified safe: `bash` grep across `.claude/skills/*/subroutines/**` shows no underscores or uppercase in any partition or name segment. Apply the same regex to `.claude/schemas/blueprint.schema.yaml` `subroutines` field as a per-item `pattern`. Run `bun run framework:verify` to confirm no live skill catalog or in-tree handoff fixture is rejected by the tighter pattern.

**Step 4 — Per-entry handoff validation in `validate-handoff-schema.ts`.**
Replace the singular-only block at `validate-handoff-schema.ts:745–756` with a plural-aware block that calls the centralized reader, then iterates `entries`:
- Format check (regex above) per entry.
- `subroutineFileExists(h.skill, entry)` per entry — same-skill only via the existing `resolveSubroutinePath` indirection.
- Cross-entry duplicate check (an entry appearing twice in a single array is an error).
- The legacy "subroutine field must be in format ..." error path becomes a per-index error message: `subroutines[2] must be in format "partition/name" ...`.
- Manifest resolution (`loadSubroutineInputs`) currently uses the single canonical subroutine to pick the manifest. With multiple entries, the manifest selection rule is: if all entries resolve to subroutine files that declare `inputs:` frontmatter and those manifests are pairwise identical (deep-equal on `required`/`optional`/`variants`), use that manifest; otherwise fall through to the parent skill manifest. This preserves the existing fall-through behavior for Structure A-partial / Structure B subroutines.

**Step 5 — Blueprint-to-handoff continuity inside `validate-handoff-schema.ts`.**
Add a new validation arm activated only when `h.mode === 'blueprint'` and `h.blueprint` and `h.phase` are present. Use `parseBlueprintPhases(h.blueprint)` from `phase-actor.ts:104` (already exported). Apply the four-branch rule:
- Phase resolution failure (no matching phase by `(name, scope)`) → block: `phase-not-in-blueprint`.
- `phase.subroutines` non-empty AND `handoff.subroutines` non-empty AND not deep-equal → block with index-specific message (`subroutines[1]: blueprint phase declared "phases/component-build", handoff carries "phases/page-assembly"`).
- `phase.subroutines` non-empty AND `handoff.subroutines` empty/omitted → block: `phase-subroutines-not-carried`.
- `phase.subroutines` empty/omitted AND `handoff.subroutines` non-empty → block: `handoff-subroutines-without-phase-controller` (no controller authority for explicit targets).
- Both empty/omitted → pass (delegated/Direct Mode behavior).

This is the only place that crosses the handoff/blueprint boundary; it must not be duplicated into `phase-sequence.ts`. `phase-sequence.ts` already loads the blueprint for ordering — the continuity check stays in the schema validator because it is a schema-level invariant, not a sequencing invariant.

**Step 6 — Migrate the four consumers under the bridge.**
Per consumer, switch to the new reader and apply the agreed semantics:

- **library-injection.ts** at lines 66–95 (`selectedLoadSet`): when entries are empty, select `contract.full` (unchanged). Single entry: existing `contract.subroutines[entry]` lookup (unchanged). Multiple entries: union all `contract.subroutines[entry]` plus `contract.always`, deduplicated. **`legacy_full` mode + plural array → block** with `library-mode-mismatch-plural` (legacy_full has no per-target sets to merge; the skill must migrate to `conditional` mode first). Add `library-target-uncovered` already exists at line 177 — extend the message to include which entry was uncovered when multiple entries are present.

- **context-embed.ts** at line 114: `units/* trigger-anywhere` semantics. Replace `subroutineValue.startsWith('units/')` with `entries.some(e => e.startsWith('units/'))`. The unit-spec embed validation otherwise unchanged — context-embed reads `unit_spec_path` and validates `embed_as` mappings, neither of which depends on which specific subroutine fired the trigger.

- **shared-promotion.ts** at lines 134–141 (`resolveEffectiveOwnership`): when entries are empty, fall through to skill-level ownership (unchanged). Single entry: existing `loadSubroutineOutputsWritten` + `matchSubroutineOwnership` (unchanged). Multiple entries: load `outputs_written` for each entry and resolve ownership per entry against the primary deliverable path. If all entries agree (or only one matches the deliverable path) → use that ownership. If entries disagree on the same deliverable path's ownership → return a sentinel that surfaces a new error at the validator: `cross-entry-ownership-conflict`. Note the validator must be the surface that blocks this; `resolveEffectiveOwnership` returns `null`/sentinel and the caller (`prepareHandoffOwnershipForExecution`) cannot fail-closed silently.

- **validate-parallel-execution.ts**: lines 138–143 collapse to one call to the centralized reader. Lines 320 and 395 (`[partition] = subroutine.split('/')`) become a partition-uniformity check: if entries.length > 1 and the partition prefixes are not all identical → block with `parallel-mixed-partition` (cannot enforce a single unit/batch/prep partition rule across mixed partitions). Single entry behavior is unchanged. `inferPhaseDefaultSubroutine` at lines 149–184 already reads plural blueprint `phase.subroutines` and currently bails when `phase.subroutines.length !== 1`. Update it to: when phase plural array length is exactly 1 → infer that single entry (unchanged); when length > 1 → infer the entire array; when length === 0 → return null (unchanged).

**Step 7 — Resolver expansion (`handoff-resolver.ts`).**
At lines 320–323, replace `if (input.subroutine) { draftHandoff.subroutine = input.subroutine; draftHandoff.inputs.subroutine = input.subroutine }` with the plural form: build `draftHandoff.subroutines = input.subroutines || (input.subroutine ? [input.subroutine] : undefined)`. Drop the `inputs.subroutine` mirror write — the mirror is read-only deprecated and the resolver should produce canonical plural output. CLI (lines 492–544): keep `--subroutine` as a backward-compat single-entry option; add `--subroutines` as a repeatable flag; reject combining both with a CLI error. `loadSubroutineInputs` currently uses `subroutine` for manifest resolution at line 526 — switch to the same multi-entry manifest resolution rule from step 4.

**Step 8 — Tests.**
Replace `test-handoff-schema-subroutine-contracts.ts` with parallel-form fixtures while keeping a small singular-form test set under a `legacy/` describe block. Add new tests:
- 4-branch continuity (4 cases per matrix axis = 4 tests covering phase=∅/non-∅ × handoff=∅/non-∅).
- Per-entry format failure with index in the error message.
- Cross-entry duplicate detection.
- Mixed-partition parallel block.
- legacy_full + plural block.
- units/* trigger-anywhere with mixed-partition arrays.
- Cross-entry ownership conflict (write two synthetic subroutines with conflicting `outputs_written.ownership` for the same deliverable path).
- Tightened regex rejects underscore and uppercase entries.
- Resolver CLI rejects combined `--subroutine` and `--subroutines`.
- Deprecation bridge: singular-only handoff still validates with a deprecation warning; plural+singular mismatch blocks; plural+singular agreement passes with a warning.

Add a snapshot test that `parseBlueprintPhases` returns plural arrays in order for at least one fixture blueprint with `subroutines: ["a/b", "a/c"]`.

**Step 9 — Docs alignment.**
- `.claude/workflow/orchestrator/handoff-schema.md`: Compatibility section at line 116–130 currently still names `subroutine` (singular) as legacy-accepted with the migration scoped to issue 03 (this issue). Update the field reference at line 122–123 from "string[]" / "Optional ordered array" prose to the canonical contract — confirm cross-links to `skill-shape-contract.md#blueprint-phase-target-encoding` survive. Add the four-branch continuity rule narrative under "Blueprint mode" near line 84.
- `.claude/workflow/orchestrator/invoke-contract.md`: any `subroutine: <name>` examples or "SUBROUTINE: prep/[name]" prose (`validate-parallel-execution.ts:318` references `invoke-contract.md#unit-execution-skill-spawning`) needs to read plural. Verify the linked anchor still resolves.
- `.claude/schemas/blueprint.schema.yaml:58–62`: change description from "callable micro-capabilities (selectable set, not ordered)" to "ordered allowlist of callable subroutines for this phase. Format: [partition]/[name]. Array order is execution order; the spawned handoff must carry the same ordered array verbatim."

**Step 10 — Singular removal, gated.**
Run `rg "handoff\.subroutine\b" .claude` and `rg "inputs\.subroutine\b" .claude` in CI of `bun run framework:verify` (or `contracts:verify`). When both grep gates return zero results, remove the singular field from `HandoffObject`, `ParsedHandoff`, `validate-handoff-schema.ts`'s deprecation-bridge fallback path, and the `legacy/` test describe block. Bounded static catalog audit (planning decision) lands in this same step: `framework:verify` parses each `SKILL.md`'s `## Subroutines` table (parseable rows only) and confirms each entry resolves to a real file under `subroutines/`.

# Risks

**R1 — Manifest selection ambiguity (severity: high).** Multi-entry plural arrays span subroutines that may declare different `inputs:` manifests. Step 4 picks manifest *only* when all entries' frontmatter inputs are pairwise identical, otherwise falls through to the skill manifest. Smallest-safe-fix: make this rule explicit in the contract docs and add a test that asserts fall-through is taken when two entries declare divergent `inputs:`. Verification: existing Structure A-partial / Structure B fall-through tests must continue to pass; a new "two-entry-divergent-inputs" test asserts skill-manifest-fallback semantics.

**R2 — Cross-entry ownership conflict surface ownership (severity: medium).** `prepareHandoffOwnershipForExecution` in `shared-promotion.ts:163` writes the resolved ownership back to the handoff file when prior ≠ resolved. With cross-entry conflicts, returning a sentinel needs the caller to fail-closed without writing partial state. Smallest-safe-fix: detect conflict before writing; emit `WARN` event and surface the error through the validator path, not the writeback path. Verification: a regression test that creates two synthetic subroutines with `outputs_written` declaring `workspace` and `shared` for the same deliverable path; asserts validator blocks and shared-promotion never moves files.

**R3 — Bridge divergence in 5 consumers (severity: medium).** With singular accepted everywhere during the bridge, a subtle bug in any one consumer's adaptation could create asymmetric routing (e.g., parallel-execution sees plural correctly but library-injection still picks singular). Smallest-safe-fix: write step 1 (centralized reader) as a single export consumed by all five — there is exactly one place to get this wrong. Verification: a contract-level test that mounts a synthetic plural handoff and asserts each of the five consumers' top-level entry sees the same canonical entries array.

**R4 — Continuity check requires blueprint I/O in the validator (severity: medium).** `validate-handoff-schema.ts` does not currently load blueprints. Adding `parseBlueprintPhases` calls inside the validator's hot path runs once per spawn; `phase-sequence.ts` separately calls `parseBlueprintPhases` too. Smallest-safe-fix: rely on the existing `phaseSkillCache` in `phase-actor.ts:220` (2-second TTL) which both consumers will hit. Verification: a benchmark or microbench in test mode comparing pre/post per-spawn validation latency on a fixture blueprint.

**R5 — `validate-parallel-execution.ts` partition-uniformity error catches legitimate multi-partition flows (severity: medium).** A handoff with `["prep/extract-units", "units/service-page"]` is a legitimate ordered array under the new contract: prep runs, then units. Step 6's "partition-uniformity" rule blocks this case for parallelizable skills. Smallest-safe-fix: scope the partition-uniformity rule to apply only when entries.length > 1 *and* the skill has `unit_execution.batching` *and* the entries are intended to fire the parallel path — i.e., when at least one entry is `units/*` or `batch/*`. Pure prep-only or mixed prep+units arrays in a non-parallel skill should pass. Verification: fixture skill with `parallelizable: true, unit_execution.batching` and a `["prep/extract-batch", "units/service-page"]` array — must pass; a fixture array of `["units/a", "batch/b"]` — must block.

**R6 — Schema description flip is a contract semantic change, not just docs (severity: high).** Today `blueprint.schema.yaml:61` says "selectable set, not ordered". Any pre-existing blueprint that authored `subroutines:` as a set rather than a sequence (the docs licensed this) is now subject to verbatim ordered carry-through. Smallest-safe-fix: scan `.claude/blueprints/**/*.{yaml,md}` for any phase declaring `subroutines:` and confirm each represents the intended *order*. If any blueprint is actually using "set" semantics, contract migration is needed before step 5 lands. Verification: a one-shot grep + manual review checklist before merging steps 4–5; recorded under `## Addendum Log` in this issue.

**R7 — `inputs.subroutine` mirror has 7 hits today (severity: low).** Removing the mirror is part of step 10's grep gate. The mirror is also read by `context-embed.ts`, `validate-parallel-execution.ts`, and `manifest-enforcement.ts`. The centralized reader covers four of these; `manifest-enforcement.ts` (not yet inspected) is the seventh and may still embed mirror logic privately. Smallest-safe-fix: include `manifest-enforcement.ts` in step 1's centralization sweep. Verification: a grep for `inputs.subroutine` after step 1 should return only the centralized reader's reference.

# Simpler Alternative

**Alternative A: 1-entry-only plural during the bridge.**
Accept `subroutines: string[]` everywhere but cap array length at 1 during the deprecation window, equivalent to the singular field with a different name. Defer multi-entry semantics, ownership conflict logic, partition uniformity, library-target unioning, and the entire continuity-cardinality matrix to a follow-up issue.

**Why I do not recommend this.** It defers exactly the cases that justify the migration — ordered execution of multiple subroutines is the entire point. The contract reversal in issue 01 already published plural-array semantics in `handoff-schema.md`, and live blueprints already declare multi-entry `phase.subroutines:` (the schema description even says `[partition]/[name]` examples in array form). Capping at 1 leaves the documented contract uncheckable and ships a name change without a behavior change. The full plan is not significantly more complex than the cap-at-1 path; the marginal complexity is concentrated in steps 4–6, which are bounded by a small number of consumers and well-defined semantics.

**Alternative B: ship steps 1–3 only and defer the continuity check.**
Centralize the reader, expand the type, tighten the regex, but leave validate-handoff-schema.ts checking only per-entry shape and file existence. Move the four-branch continuity rule to a follow-up.

**Why I do not recommend this either.** Per-entry validation alone catches `partition/name` typos but not the case the migration was created for: blueprint declares `["phases/component-build"]` and the orchestrator writes a handoff with `["phases/page-assembly"]`. That is the silent-routing-mistake the issue exists to prevent. Steps 1–3 alone deliver almost no enforceable value over the singular-field status quo.

# Checklist

- [ ] **Step 1 — Centralize reader**
  - [ ] Move `getCanonicalSubroutineId` from `validate-handoff-schema.ts:75–97` to `subroutine-registry.ts`
  - [ ] Replace inline reads in `context-embed.ts:73–91`, `shared-promotion.ts:134`, `validate-parallel-execution.ts:138–143`, `library-injection.ts:71`, `manifest-enforcement.ts` (audit needed)
  - [ ] Tests unchanged; `bun run hooks:verify` passes
- [ ] **Step 2 — Type expansion**
  - [ ] Add `subroutines?: string[]` to `HandoffObject` in `types/contracts.ts`
  - [ ] Add `subroutines?: string[]` to `ParsedHandoff` in `types/index.ts`
  - [ ] Promote reader to `getCanonicalSubroutines(handoff): { entries, source, warnings, errors }`
  - [ ] Singular maps to 1-entry array; plural+singular mismatch = error; mirror = lowest priority + warning
- [ ] **Step 3 — Regex tightening**
  - [ ] Validator regex → `/^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/`
  - [ ] `blueprint.schema.yaml` per-item `pattern` matches
  - [ ] `bun run framework:verify` passes against live `.claude/skills/*/subroutines/`
- [ ] **Step 4 — Per-entry handoff validation**
  - [ ] Per-entry format check with `subroutines[i]` index in error
  - [ ] Per-entry `subroutineFileExists` check
  - [ ] Cross-entry duplicate check
  - [ ] Multi-entry manifest resolution rule (pairwise identical → use; else fall-through to skill manifest)
  - [ ] Existing Structure A-partial / Structure B tests still pass
- [ ] **Step 5 — Blueprint-to-handoff continuity (validator-side)**
  - [ ] `parseBlueprintPhases` call cached via existing 2s `phaseSkillCache`
  - [ ] Phase resolution by `(name, scope)`; resolution failure blocks with `phase-not-in-blueprint`
  - [ ] Branch matrix: empty×empty pass; non-empty×empty BLOCK; empty×non-empty BLOCK; non-empty×non-empty deep-equal or BLOCK
- [ ] **Step 6 — Consumer migration**
  - [ ] `library-injection.ts`: empty/single/multi-entry semantics; `legacy_full + plural` BLOCK
  - [ ] `context-embed.ts`: `entries.some(e => e.startsWith('units/'))` trigger
  - [ ] `shared-promotion.ts`: per-entry ownership match; cross-entry conflict surfaces validator error
  - [ ] `validate-parallel-execution.ts`: partition uniformity rule scoped to parallel-path entries; single-entry behavior unchanged; multi-entry blueprint default infers full array
- [ ] **Step 7 — Resolver expansion**
  - [ ] Internal: `draftHandoff.subroutines: string[]`
  - [ ] No more `draftHandoff.inputs.subroutine` write
  - [ ] CLI: `--subroutine` (legacy single) and `--subroutines` (repeatable); both supplied = error
  - [ ] Manifest resolution uses multi-entry rule from step 4
- [ ] **Step 8 — Tests**
  - [ ] `test-handoff-schema-subroutine-contracts.ts` rewritten with plural fixtures + `legacy/` singular describe block
  - [ ] 4-branch continuity matrix test
  - [ ] Per-entry format failure with index
  - [ ] Cross-entry duplicate detection
  - [ ] Mixed-partition parallel block (and the carve-out for legitimate prep+units sequences)
  - [ ] legacy_full + plural block
  - [ ] units/* trigger-anywhere with mixed partitions
  - [ ] Cross-entry ownership conflict
  - [ ] Regex tightening (underscore + uppercase rejected)
  - [ ] Resolver CLI: combined flags rejected
  - [ ] Deprecation bridge: singular passes + warns; mismatch blocks; agreement passes + warns
  - [ ] `parseBlueprintPhases` snapshot for ordered plural array
- [ ] **Step 9 — Docs alignment**
  - [ ] `handoff-schema.md` Compatibility section updated; field reference flipped to plural; four-branch narrative added
  - [ ] `invoke-contract.md` examples + prose use plural
  - [ ] `blueprint.schema.yaml` description text flipped from "selectable set, not ordered" to "ordered allowlist; array order is execution order"
- [ ] **Step 10 — Singular removal, gated**
  - [ ] CI step in `framework:verify` (or `contracts:verify`) that runs `rg "handoff\.subroutine\b" .claude` and `rg "inputs\.subroutine\b" .claude` and fails on any non-zero result
  - [ ] When both gates green: remove singular from types, validator, mirror logic, and `legacy/` tests
  - [ ] Bounded static catalog audit lands in same step: `framework:verify` parses each `SKILL.md`'s `## Subroutines` table and resolves entries against on-disk subroutines

## Verification (per Acceptance Criteria in inherited plan)

- [ ] `bun run hooks:typecheck` passes after each step
- [ ] `bun run hooks:verify` passes after each step
- [ ] `bun run contracts:verify` passes after step 9
- [ ] `bun run framework:verify` passes after step 10
- [ ] Tracker `issues/skill-shape-migration/README.md` row 03 advances on durable state changes (`I-draft → I-synth → I-ready → C-ready → D-merge`)

## Rebuttal Addendum

Codex's independent position is principled and most of its instincts align with where the issue lands — but the body of the position predates the issue 01 contract reversal and re-introduces a singular-vs-plural split that the synthesized planning plan already closed. Targeting only Codex's independent position (not its still-pending rebuttal addendum), eight counterpoints, severity-ordered:

**1. Singular `phase.subroutine` field (severity: blocking).**
Codex's Recommended Direction layer 1 says: *"Add singular optional `subroutine` to blueprint phase schema if absent. Keep `subroutines` as optional catalog if retained."* This contradicts both the inherited planning decision and the on-disk reality. `phase-actor.ts:129–148` already parses `subroutines: string[]` (no singular field exists). `blueprint.schema.yaml:58–62` already declares `subroutines` as the array field. `handoff-schema.md:116–130` already documents `handoff.subroutines` as the canonical field reference. Adding `phase.subroutine` singular *alongside* the existing plural array would ship the framework with two blueprint phase fields meaning related-but-different things — exactly the "second blueprint language" Codex's own Risk #3 warns against. Smallest-safe-fix: drop the singular blueprint field. Use the existing plural array as the only target carrier and let array length encode cardinality (length 0 = delegated, length 1 = single target, length N = ordered N).

**2. "`subroutines` as catalog/allowlist, not execution order" reading (severity: blocking).**
Codex's checklist includes: *"Add test: plural `subroutines` is not treated as ordered execution."* This re-litigates a decision the user already settled. Issue 01 decision 8 (cited in the planning addendum log at `planning/plan.md:57`) reversed the singular-only design and made plural-on-handoff *with array order as execution order* the canonical contract. Codex's own 2026-04-25 addendum log entry acknowledges this reversal but the position body was never updated. The rebuttal here is not that Codex's catalog framing is unprincipled — it's that the framework already chose. Smallest-safe-fix: treat the issue 01 decision as inherited fact; the catalog reading is no longer on the table.

**3. Multi-entry deferral (severity: blocking).**
Codex's Layer 3 prose: *"Allowlist execution can be added later if a real workflow needs it. Codex prefers exact match for this issue."* The existing live `handoff-schema.md` examples already show multi-entry usage in spirit — `dev-build-astro` declares phases like `phases/data-extraction`, `phases/component-build`, `phases/page-assembly`, each currently a single-entry phase but documented as candidates for ordered sub-phase chains. More fundamentally, the silent-routing-mistake the issue exists to prevent is *not* the 1:1 case; it is the case where a phase declares `["a", "b", "c"]` and the orchestrator writes a handoff with `["a", "c", "b"]` or `["a", "b"]`. Deferring N>1 means the migration ships an enforceable contract for the empty case and the 1-entry case but leaves the entire reason for the migration unenforced. Smallest-safe-fix: deliver the four-branch rule including the deep-equal check for non-empty arrays in this issue, not a follow-up.

**4. Blueprint alignment lives in `phase-sequence.ts`, per Codex (severity: high).**
Codex's Layer 3 says: *"Target files: `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` and related phase-state helpers."* This is the wrong host. `phase-sequence.ts:21` is registered as a *sequence* rule (priority 21, "Schema/contract"), and its job is "ensures blueprint phases execute in declared order" using `state.current_phase_index`. Adding subroutine continuity logic to this rule conflates two invariants: which phase is allowed to fire next (sequence), versus which subroutines that phase's handoff must carry (continuity). They have different failure modes and different fixes. The handoff-schema validator at `validate-handoff-schema.ts` is the natural host because the continuity check is about whether the handoff matches the phase's declared targets — a schema-level invariant on the handoff object itself. Smallest-safe-fix: keep continuity in `validate-handoff-schema.ts` (with cached `parseBlueprintPhases` via the existing 2s `phaseSkillCache`); leave `phase-sequence.ts` doing only sequence enforcement.

**5. Codex's actionable error message format is better than mine — adopt it (severity: medium, in Codex's favor).**
Codex's Risk #5 ships an explicit error template:
```text
Subroutine file not found for dev-build-astro: phases/page-assembly
Expected: .claude/skills/dev-build-astro/subroutines/phases/page-assembly.md
```
This is genuinely more actionable than my position's terser `subroutines[2] must be in format ...`. Smallest-safe-fix: adopt this format for the per-entry "subroutine file not found" branch and extend it to all per-entry block messages — name the index, the offending value, and the expected resolution path.

**6. Codex's three-layer mental model is a cleaner organizing principle than my ten-step list (severity: medium, in Codex's favor).**
Codex's "schema and parser → handoff validation → blueprint alignment" framing is the right way to talk about this work, even though the ten ordered steps must still exist. Smallest-safe-fix: restate my ten steps as three layers in the synthesis brief — Layer A (steps 1–3, preparatory), Layer B (steps 4 + 6 + 7, handoff-side per-entry validation and consumer migration), Layer C (step 5, blueprint continuity). Steps 8–10 (tests, docs, removal) sit horizontally across all three layers.

**7. Direct Mode preservation is fine in both positions (severity: low, agreement).**
Codex's Risk #1 ("Breaking Direct Mode. Any validation path that requires `subroutine` for direct handoffs is wrong") matches my four-branch rule's "both empty/omitted → pass" branch and the inherited planning constraint that omitted/empty handoffs delegate to SKILL.md. No real disagreement here. Worth noting because the synthesis should explicitly call this out as an agreement to prevent the rebuttal-of-rebuttal cycle from re-opening it.

**8. Codex's consumer list misses the same surface mine flagged (severity: medium, mutual gap).**
Codex's Layer 1 names `phase-actor.ts` and "any phase parsing helper used by `phase-sequence.ts`". Layer 2 names `validate-handoff-schema.ts`. Layer 3 names `phase-sequence.ts` and "related phase-state helpers". Codex's position does not mention `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, `validate-parallel-execution.ts`, or `handoff-resolver.ts`. The first three of those are listed in the planning addendum log at `planning/plan.md:54`; the latter two are missed by the inherited plan as well. My finding #1 (`validate-parallel-execution.ts` as a fifth consumer at lines 138–143, 320, 395) stands unaddressed and unchallenged. Smallest-safe-fix: the synthesis must merge both consumer lists explicitly so `library-injection.ts`, `context-embed.ts`, `shared-promotion.ts`, `validate-parallel-execution.ts`, and `handoff-resolver.ts` are all named targets in the execution brief.

**Net effect on my Recommended Direction:**
Steps 1, 2, 4, 5, 6, 7, 8, 10 stand. Step 3 stands but absorbs Codex's per-item `pattern` requirement on `blueprint.schema.yaml` (already in my plan). Step 9 absorbs Codex's actionable error message format from Risk #5. The three-layer framing is added to the synthesis brief as the high-level organizing principle; the ten steps remain the execution detail underneath it. The "ordered execution vs catalog" debate is closed in favor of ordered execution (issue 01 decision 8); the singular-`phase.subroutine` field is rejected.

## Addendum Log

- 2026-04-26: Independent implementation position written. Three findings against the inherited plan: (1) `validate-parallel-execution.ts` is a fifth consumer of legacy singular `handoff.subroutine`, not listed in planning addendum; (2) `parseBlueprintPhases` already returns plural `subroutines` arrays — schema work reduces to a description text flip plus per-item kebab-case pattern; (3) the canonical reader already exists privately in `validate-handoff-schema.ts:75–97` and is duplicated in three other files — centralization should be step 1, not implicit. Recommended ten-step ordered sequence with the deprecation bridge open through step 9 and singular removal gated by a CI grep check in step 10.
- 2026-04-26: Rebuttal addendum written against Codex's independent implementation position. Eight counterpoints, severity-ordered. Three blocking disagreements (singular `phase.subroutine` field rejected; "catalog" reading rejected as already settled by issue 01; multi-entry deferral rejected as removing the migration's reason for existing). Two contributions adopted from Codex (actionable error message format; three-layer mental model). One agreement explicitly recorded (Direct Mode preservation). One mutual gap confirmed (`validate-parallel-execution.ts` missed by both consumer lists in the inherited plan).
