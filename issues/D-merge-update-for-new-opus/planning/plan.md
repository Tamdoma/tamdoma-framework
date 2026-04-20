# Tamdoma Framework Hardening For Claude Opus 4.7

## User Intent Snapshot

**Requested change:** Update the framework so Claude Opus 4.7 follows the existing handoff -> forked skill -> log -> verification model reliably. Resolve internal contradictions in the workflow Markdown, mark required libraries as `default_load: true`, add a No Fill-In Contract, tighten subroutine semantics, make parallel triggers deterministic, normalize mojibake, and tighten log-path language.

**Outcome sought:** A framework where every Markdown contract is internally consistent and the hooks deterministically enforce the measurable parts. No new orchestration concept, no new user control token, no new phase type, no second library-loading mechanism.

**Why this matters now:** Claude 4.7 is stricter and more literal than prior generations. Internal contradictions that 4.6 resolved by inferring intent will now be followed literally on whichever branch 4.7 reads first. Verified contradictions exist (PROCEED gate, interaction-checkpoints, library injection wording, parallel triggers, mojibake) that will produce nondeterministic spawn behavior under 4.7. The handoff-schema.md text actively misleads readers into thinking `user_confirmation.proceed` is the spawn authorization. `context-embed.ts` reads the wrong subroutine field — that is a correctness bug, not just a 4.7 hardening item.

**Constraints and exclusions:**
- No new user-facing mental model.
- No new orchestration concept, control token, or phase type.
- No second library-loading mechanism.
- No replacement of the handoff -> forked skill -> log -> verification model.
- No compact library summaries this pass.
- No making the framework more Claude-specific than it already is.

**Decision trigger:** Approve, request changes, or fork on the four judgment items in Decision Framing (library inventory verification for `dev-build-astro`, scope of placeholder regex, single-vs-dual placement of No Fill-In Contract, and ordered rollout phasing).

## Scope

A hardening pass across three surfaces:

1. **Workflow Markdown contracts** under `.claude/workflow/orchestrator/` — remove contradictions, normalize symbols, tighten language.
2. **Skill SKILL.md files** under `.claude/skills/` — mark required libraries `default_load: true`, add No Fill-In Contract, add Subroutine Execution Contract, normalize mojibake, tighten log-path wording.
3. **Hook source** under `.claude/hooks/` — fail-closed library default-load enforcement, top-level subroutine read in `context-embed.ts`, subroutine file existence validation in `validate-handoff-schema.ts`, placeholder input value blocking, spawn-gate recovery wording.

## Non-Goals

- Do not introduce a new orchestration concept, user control token, or phase type.
- Do not create a second library-loading mechanism.
- Do not replace the handoff -> forked skill -> log -> verification model.
- Do not summarize libraries or create compact library packs.
- Do not turn the existing `posttool-core.ts` invented/missing heuristic into a hard blocker (false-positive risk on sentences like "no missing inputs were invented").
- Do not deprecate `libraries.force_load` (still needed for shared cross-skill methodology like `html-artifact-fidelity.md`).

## Deliverables

- Updated `.claude/workflow/orchestrator/invoke-contract.md`, `interaction-checkpoints.md`, `handoff-schema.md`, `parallel.md`, `orchestrator.md`.
- Updated `.claude/skills/_template/SKILL.md` and `.claude/skills/_shared/common-boilerplate.md`.
- Updated SKILL.md for 18 skills (subroutine contract additions) and 14 skills (`default_load: true` migration).
- Updated `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, `context-embed.ts`, `spawn-gate.ts`.
- Updated `.claude/hooks/validation/validate-handoff-schema.ts`.
- New test `.claude/hooks/tests/test-library-default-load-enforcement.ts`.
- Updated tests: `test-handoff-schema-subroutine-contracts.ts`.
- New test cases for context-embed top-level subroutine, no-fill input guard, mojibake scan, doc-grep for forbidden phrases.

## Inputs Reviewed

- Imported seed report: `issues/P-draft-update-for-new-opus.md`
- `.claude/workflow/orchestrator/invoke-contract.md` (verified Skip PROCEED Gate section at lines 64-83; enforcement summary line 194)
- `.claude/workflow/orchestrator/interaction-checkpoints.md` (verified contradiction lines 23-27 vs lines 154-158)
- `.claude/workflow/orchestrator/handoff-schema.md` (verified `user_confirmation` text at line 368)
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (verified injected-text wording at line 175; fail-closed only on missing files, not missing default_load)
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` (verified reads `inputs.subroutine` only at lines 90-91)
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` (verified block messages at lines 84 and 103)
- `.claude/hooks/validation/validate-handoff-schema.ts` (verified format-only validation at lines 859-866; subroutine file existence not checked at lines 970-981; reads top-level `h.subroutine` at line 971)
- Library spot-check on 5 of 15 listed skills (`dev-build-astro`, `test-audit-deliverable`, `arch-create-ia`, `write-content`, `design-create-mockup`): confirmed missing `default_load: true` everywhere except `write-content`. **Discrepancy:** `dev-build-astro/SKILL.md` frontmatter shows 0 `libraries.required[]` entries, not 12 as the seed report claims. See Findings.
- Mojibake scan: 12 files affected (3 in `.claude/workflow`, 9 in `.claude/skills`).
- `_template/SKILL.md` and `_shared/common-boilerplate.md`: neither contains a No Fill-In Contract.
- `unit_execution` spot-check (3 of 8): confirmed declared in frontmatter for `arch-create-wireframe`, `design-create-mockup`, `meta-create-skill`.

## Findings

The seed report's diagnosis is accurate on every verified point except one library-inventory count for `dev-build-astro`. The hardening pass is internally coherent and stays within stated non-goals. Three things deserve explicit framing in synthesis:

1. **Order of rollout matters.** SKILL.md `default_load: true` edits must land before the fail-closed hook check is enabled. Reverse order deadlocks every spawn during the migration window.
2. **`dev-build-astro` library inventory must be reconciled before mass migration.** If frontmatter truly has 0 entries, the seed report's count of 12 came from a different source (kit manifest, `_shared/libraries/` references in handoffs, or a miscount). Implementation cannot proceed on this skill without a verified inventory and a documented declaration mechanism.
3. **No Fill-In Contract placement.** Putting the contract in both `_template/SKILL.md` and `_shared/common-boilerplate.md` invites documentation drift. Single canonical placement (in `_shared/common-boilerplate.md`, referenced from the template) keeps DRY.

## Decision Framing

| Fork | Question | Default direction |
|------|----------|-------------------|
| `dev-build-astro` library inventory | Is the seed report's "12 required libraries" count accurate? Where are they declared? | Verify before implementation; do not bulk-edit `dev-build-astro/SKILL.md` until the discrepancy is reconciled and the declaration mechanism is documented. |
| Placeholder regex scope | Should `unknown` and `null` be in the whole-value blocklist? | Drop them. They have legitimate semantics (e.g. `industry: "unknown"` and JSON-serialized `null`). Keep `todo`, `tbd`, `placeholder`, `missing`, `not provided`, `n/a`. |
| No Fill-In Contract placement | One file or two? | One canonical placement in `_shared/common-boilerplate.md`. Template references it via the existing inclusion mechanism. |
| Rollout phasing | Single PR or multi-PR? | Three phases: (1) pure prose, (2) SKILL.md migration, (3) hook hardening. Phase 3 must reference Phase 2 as dependency. |

## Detailed Checklist

### Workstream A — PROCEED Gate Contradictions (P0)

Files: `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/handoff-schema.md`.

- [ ] Delete the `#### Skip PROCEED Gate (Explicit User Request)` subsection in `invoke-contract.md` (current lines 64-83 including the entire skip-gate table).
- [ ] Replace Step 4 in `invoke-contract.md` with the User Authority Gate wording from the seed report: PROCEED, PROCEED B<n>, SPAWN OVERRIDE: NO PROCEED as the only authorities; `user_confirmation.proceed` is schema evidence only.
- [ ] Replace enforcement-summary item #4 in `invoke-contract.md` (line 194) with the new wording.
- [ ] Replace the `#### Default-Load Libraries` subsection in `invoke-contract.md` (lines 99-105) with the framework rule: `default_load: true` means mandatory fork context; required libraries must declare it; `force_load` is a clarified compatibility channel.
- [ ] In `interaction-checkpoints.md`, replace the "When inputs are already resolved from workflow context" block (lines 23-27) with the compact-checklist + still-gate wording.
- [ ] Update the Pre-Phase Validation row in the Checkpoint Type Table (line 14) so the Conditional column reads "Always; compact when all inputs are resolved" instead of "Yes - only when inputs missing/unclear".
- [ ] Replace the example checklist mojibake-laden symbols in `interaction-checkpoints.md` (lines 96-117, 136-138, etc.) with `[FOUND]`/`[VERIFIED]`/`[DEFAULTED]`/`[MISSING]`/`[UNCLEAR]` ASCII tokens.
- [ ] In `handoff-schema.md`, replace the `## User Confirmation` section (lines 357-368) with the evidence-not-authorization framing.

### Workstream B — Library default_load Migration (P1)

Files: 14 SKILL.md files + `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`.

Order of operations is critical — out-of-order execution deadlocks all spawns.

- [ ] Step 1 — Pre-flight: re-verify `libraries.required[]` inventory for every skill in the migration list. For `dev-build-astro` specifically, locate where the 12 required libraries are declared (frontmatter, kit manifest, or handoff-time references). Capture the verified inventory in the implementation plan.
- [ ] Step 2 — Edit each skill's SKILL.md to add `default_load: true` immediately after `path` for every existing `libraries.required[]` entry:
  - [ ] `.claude/skills/arch-create-analytics-config/SKILL.md`
  - [ ] `.claude/skills/arch-create-ia/SKILL.md`
  - [ ] `.claude/skills/arch-create-wireframe/SKILL.md`
  - [ ] `.claude/skills/arch-design-landing-wireframe/SKILL.md`
  - [ ] `.claude/skills/cast-broadcast-framework-update/SKILL.md`
  - [ ] `.claude/skills/design-create-design-system/SKILL.md`
  - [ ] `.claude/skills/design-create-mockup/SKILL.md`
  - [ ] `.claude/skills/dev-build-astro/SKILL.md` (gated on Step 1 reconciliation)
  - [ ] `.claude/skills/meta-create-blueprint/SKILL.md`
  - [ ] `.claude/skills/meta-create-skill/SKILL.md`
  - [ ] `.claude/skills/meta-update-skill-subroutines/SKILL.md`
  - [ ] `.claude/skills/test-audit-deliverable/SKILL.md`
  - [ ] `.claude/skills/test-audit-technical-seo/SKILL.md`
  - [ ] `.claude/skills/write-draft-landing-copy/SKILL.md`
- [ ] Step 3 — Run `bun .claude/hooks/infrastructure/skill-registry.ts selftest` to confirm no manifest breakage.
- [ ] Step 4 — Add the fail-closed check in `library-injection.ts` blocking spawn when any `libraries.required[]` entry lacks `default_load: true`. Use the patch shape from the seed report.
- [ ] Step 5 — Replace the "MUST be applied" injected-text wording (line 175 of `library-injection.ts`) with the "files below are already loaded in this fork" wording.
- [ ] Step 6 — Add unit test `.claude/hooks/tests/test-library-default-load-enforcement.ts` covering: required library missing default_load blocks; all default_load passes; missing library file still blocks fail-closed; `write-content` injects its existing library; verified `dev-build-astro` library count actually injects.

Preservation:

- [ ] `libraries.force_load` continues to work as a runtime addition channel for non-skill-owned shared methodology (e.g., `html-artifact-fidelity.md`). Do not deprecate. Update wording in `handoff-schema.md` and `invoke-contract.md` to clarify, not remove.

### Workstream C — No Fill-In Contract (P1)

Files: `.claude/skills/_shared/common-boilerplate.md`, `.claude/skills/_template/SKILL.md`, `.claude/hooks/validation/validate-handoff-schema.ts`.

- [ ] Add the No Fill-In Contract section to `.claude/skills/_shared/common-boilerplate.md` (single canonical home) using the seed report's wording.
- [ ] Update `.claude/skills/_template/SKILL.md` to reference the contract via the existing common-boilerplate inclusion mechanism rather than duplicating the prose.
- [ ] In `validate-handoff-schema.ts`, add `validateNoFillInputValue` helper. Use the regex set from the seed report **minus** `unknown` and `null` (those have legitimate semantics).
- [ ] Call `validateNoFillInputValue(value, key)` inside `validateInputsAgainstManifest` before type-specific validation; on hit, push to `errors` and `continue`.
- [ ] Add tests: blocks `"TBD"`, `"[TODO: add industry]"`, `"placeholder"`, `"lorem ipsum"`; allows `"Unknown Coffee Company"`; allows `"unknown"` standalone (intentional permissive).
- [ ] Do NOT promote the existing `posttool-core.ts` invented/missing heuristic into a hard blocker.

### Workstream D — Subroutine Execution Contract (P1)

Files: `.claude/skills/_template/SKILL.md` plus 18 listed skills.

- [ ] Add the "Subroutine Execution Contract" section to `_template/SKILL.md` using the seed report's wording. Place it as its own section immediately above existing Process/Dispatch headings so the new contract precedes existing dispatcher prose.
- [ ] Replace existing dispatcher wording in each of these skills' SKILL.md so the targeted-subroutine contract is explicit:
  - [ ] `arch-create-ia`, `arch-create-wireframe`, `arch-design-landing-wireframe`, `cast-broadcast-framework-update`, `design-create-components`, `design-create-compositions`, `design-create-design-system`, `design-create-mockup`, `dev-build-astro`, `meta-create-blueprint`, `meta-create-skill`, `test-audit-deliverable`, `test-audit-technical-seo`, `test-review-code`, `test-verify`, `write-content`, `write-draft-landing-copy`.
- [ ] For unit-execution skills (8 listed in seed report), document the no-subroutine response: `HALT: INVALID_HANDOFF: subroutine required`.
- [ ] For `dev-build-astro` (`parallel_mode: internal`), document the absent-subroutine path: full internal phase sequence; verify `dev-build-astro` frontmatter does not also declare `unit_execution` (would conflict).

### Workstream E — Subroutine Hook Fixes (P1)

Files: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`.

- [ ] Add `subroutineFileExists(skillName, subroutineId)` helper to `validate-handoff-schema.ts`.
- [ ] After existing `h.skill && h.subroutine` format validation, push an error if the subroutine file does not exist on disk.
- [ ] Add canonical-vs-mirror validation: if `inputs.subroutine` and `h.subroutine` both exist and differ, push error; if only `inputs.subroutine` exists, push warning. Continue to support both for backward compatibility.
- [ ] In `context-embed.ts`, replace the `inputs.subroutine`-only read (lines 90-91) with the canonical-then-mirror read pattern from the seed report (top-level `handoff.subroutine` first, then `inputs.subroutine` for backward compatibility).
- [ ] Update tests in `test-handoff-schema-subroutine-contracts.ts`: valid subroutine file passes; missing file blocks; malformed value blocks; mismatch blocks; mirror-only warns.
- [ ] Add a `context-embed.ts` test proving top-level `handoff.subroutine: "units/service-page"` triggers `isUnitExecution`.

### Workstream F — Parallel Trigger Rewording (P1)

Files: `.claude/workflow/orchestrator/parallel.md`, `.claude/workflow/orchestrator.md`.

- [ ] Replace the Scope section in `parallel.md` (currently uses "could benefit") with the deterministic trigger language from the seed report (`work.items.length >= 3` OR `parallelizable: true`).
- [ ] Update the orchestrator trigger map row in `orchestrator.md` to match.

### Workstream G — Mojibake Normalization (P1)

Files: 12 affected files identified by the verification scan.

- [ ] Apply the ASCII-replacement map to all 12 files (3 workflow + 9 skill files).
- [ ] Add a test-style scan that fails if mojibake sequences (`Ã`, `â`, `Â`) reappear in `.claude/workflow` or `.claude/skills`.
- [ ] Verify replacement leaves no semantic ambiguity (e.g., `→` → `->` is clear; `§` → `Section` only when grammatical).

### Workstream H — Log Path Contract (P1)

Files: priority skills listed in seed report + any other SKILL.md containing both a conventional log path and `handoff.outputs.log_path`.

- [ ] In each priority skill, replace final logging instructions with the standardized "write exactly to handoff.outputs.log_path" wording.
- [ ] Where conventional path examples are kept, label them "Example only, not authoritative".
- [ ] Run the `grep -RIn "Execution Log Location\|Log: \\[path\\]\|YYYY-MM-DD" .claude/skills/*/SKILL.md` search to find any missed files; apply the same wording.

### Workstream I — Spawn-Gate Recovery Wording (P2)

File: `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`.

- [ ] Replace the current block message at line 103 (`"Spawn blocked: Show input checklist, then wait for user to ${instruction}."`) with the more directive recovery wording from the seed report.

### Workstream J — Orchestrator Delegation Language (P2)

Files: `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/delegation.md`, `.claude/workflow/orchestrator/domain-routing.md`.

- [ ] Audit for any "Use appropriate skills when available" or similar vague wording. If found, replace with the explicit ordered-decision wording from the seed report.
- [ ] If the wording is already explicit, this workstream is a no-op.

### Workstream K — Test Updates

- [ ] Add doc-grep test that fails if forbidden phrases (`Skip PROCEED Gate`, `Skip waiting for PROCEED`, `valid skip-gate case`, `Spawn immediately with \`Status: ALL VERIFIED\``) appear in workflow docs.
- [ ] Add the library default-load enforcement test file noted in Workstream B step 6.
- [ ] Update `test-handoff-schema-subroutine-contracts.ts` per Workstream E.
- [ ] Add the context-embed top-level subroutine test per Workstream E.
- [ ] Add the no-fill input guard tests per Workstream C.
- [ ] Add the mojibake scan per Workstream G.

## Acceptance Criteria

1. No workflow doc says the orchestrator can skip PROCEED for normal skill spawns.
2. `interaction-checkpoints.md` says resolved inputs produce a compact checklist, not skipped confirmation.
3. `handoff-schema.md` clearly states `user_confirmation.proceed` is evidence, not authorization.
4. Every skill-owned `libraries.required[]` entry has `default_load: true`.
5. Task spawn is blocked if a required library lacks `default_load: true`.
6. Library injection wording says loaded libraries are already available in the fork.
7. The No Fill-In Contract exists in `_shared/common-boilerplate.md` (single canonical placement).
8. Handoff validation blocks obvious placeholder input values without false-positiving on legitimate "unknown" semantics.
9. Subroutine docs say targeted subroutine runs include parent skill boot + Step 0/0.x.
10. Handoff validation blocks nonexistent `handoff.subroutine` files.
11. `context-embed.ts` recognizes top-level `handoff.subroutine`.
12. Parallel trigger language uses `work.items.length >= 3` and `parallelizable: true`.
13. Mojibake scan returns no results across `.claude/workflow` and `.claude/skills`.
14. Skills write logs exactly to `handoff.outputs.log_path` with no conventional-path substitution.
15. Existing user-facing model is unchanged: Handoff. PROCEED. Forked skill. Default-loaded libraries. Selected subroutine. Exact log path. Verify. Advance state.

## Done Means

- All workstreams above are merged.
- All listed validation commands pass:
  - `bun .claude/hooks/infrastructure/skill-registry.ts selftest`
  - `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`
  - `bun .claude/hooks/tests/test-parallel-with-phase-flow.ts`
  - `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts`
  - `bun .claude/hooks/tests/test-hook-syntax.ts`
- All new tests are green.
- One canonical `default_load` semantics in code and docs.
- The seed report `issues/P-draft-update-for-new-opus.md` can be deleted (its content is fully absorbed into this brief).

## Addendum Log

- 2026-04-20 — Imported portable seed report `issues/P-draft-update-for-new-opus.md` via consult-issue. Translated into canonical planning brief; preserved seed report on disk as inputs-reviewed source artifact. Verified all P0 claims and 5 of 15 library-inventory entries against the current repo. Flagged `dev-build-astro` library count discrepancy (12 in report vs 0 in frontmatter) as Decision Framing fork. Recommended three-phase landing strategy in Claude's independent position.
