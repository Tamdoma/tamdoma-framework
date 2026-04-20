# Tamdoma Framework Contract-Alignment Hardening Pass for Claude Opus 4.7

## User Intent Snapshot

**Requested change:** Align the framework's three enforcement surfaces — workflow docs, SKILL.md manifests, and runtime hooks — so they agree on the existing handoff -> forked skill -> log -> verification model. Resolve internal contradictions in the workflow Markdown, mark required libraries as `default_load: true`, add a No Fill-In Contract, tighten subroutine semantics, make parallel triggers deterministic, normalize mojibake safely, and tighten log-path language.

**Outcome sought:** A framework where every Markdown contract is internally consistent and the hooks deterministically enforce the measurable parts. No new orchestration concept, no new user control token, no new phase type, no second library-loading mechanism.

**Why this matters now:** Claude 4.7 is stricter and more literal than prior generations. Internal contradictions that 4.6 resolved by inferring intent will now be followed literally on whichever branch 4.7 reads first. Verified contradictions exist (PROCEED gate, interaction-checkpoints, library injection wording, parallel triggers, mojibake) that produce nondeterministic spawn behavior under 4.7. `handoff-schema.md` actively misleads readers into thinking `user_confirmation.proceed` is the spawn authorization. `context-embed.ts` reads the wrong subroutine field — that is a correctness bug, not just a 4.7 hardening item.

**Constraints and exclusions:**
- No new user-facing mental model.
- No new orchestration concept, control token, or phase type.
- No second library-loading mechanism.
- No replacement of the handoff -> forked skill -> log -> verification model.
- No compact library summaries this pass.
- No making the framework more Claude-specific than it already is.

**Decision trigger:** Approve to advance to `I-draft`; request changes to keep in `P-synth`.

## Canonical Mental Model

Every spawn of any skill reads three sources. All three must agree for 4.7 to behave deterministically:

1. **Workflow docs** (`.claude/workflow/*.md`) — the operator-facing contract.
2. **SKILL.md manifests** (`.claude/skills/*/SKILL.md` frontmatter) — what each skill requires.
3. **Runtime hooks** (`.claude/hooks/**`) — what the runtime deterministically enforces.

The six canonical rules every surface must agree on:

1. User authority to spawn comes only from the explicit PROCEED family tokens (`PROCEED`, `PROCEED B<n>`, `SPAWN OVERRIDE: NO PROCEED`).
2. `user_confirmation.proceed` in handoff JSON is evidence recorded after PROCEED, not a separate authorization channel.
3. Required libraries load from skill frontmatter when and only when they are explicitly marked `default_load: true`.
4. `libraries.force_load` remains the additive path for non-skill-owned shared methodology (e.g., `html-artifact-fidelity.md` used cross-skill).
5. Targeting a subroutine still runs parent-skill startup semantics first (Step 0 boot + input validation), then dispatches only to the requested subroutine.
6. Skills write logs exactly to `handoff.outputs.log_path`; conventional path examples are non-authoritative.

This is the smallest coherent fix that repairs the split-brain between docs, manifests, and hooks without inventing new phases, new control tokens, or new orchestration concepts.

## Scope

A hardening pass across three surfaces:

1. **Workflow Markdown contracts** under `.claude/workflow/orchestrator/` — remove contradictions, normalize symbols, tighten language.
2. **Skill SKILL.md files** under `.claude/skills/` — mark required libraries `default_load: true`, add No Fill-In Contract via common boilerplate, add Subroutine Execution Contract, normalize mojibake, tighten log-path wording.
3. **Hook source** under `.claude/hooks/` — fail-closed library default-load enforcement, top-level subroutine read in `context-embed.ts`, subroutine file existence validation in `validate-handoff-schema.ts`, placeholder input value blocking, spawn-gate recovery wording.

## Non-Goals

- No new orchestration concept, user control token, or phase type.
- No second library-loading mechanism.
- No replacement of the handoff -> forked skill -> log -> verification model.
- No compact library summaries or library packs.
- No promotion of `posttool-core.ts` invented/missing heuristic into a hard blocker (false-positive risk).
- No deprecation of `libraries.force_load` — it still serves non-skill-owned shared methodology.
- No bulk mechanical search-and-replace on mojibake; every replacement must be verified in context.

## Deliverables

- Updated `.claude/workflow/orchestrator/invoke-contract.md`, `interaction-checkpoints.md`, `handoff-schema.md`, `parallel.md`, `orchestrator.md`.
- Updated `.claude/skills/_template/SKILL.md` and `.claude/skills/_shared/common-boilerplate.md`.
- Updated SKILL.md for 18 skills (Subroutine Execution Contract) and 14 skills (`default_load: true` migration).
- Updated `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, `context-embed.ts`, `spawn-gate.ts`.
- Updated `.claude/hooks/validation/validate-handoff-schema.ts`.
- New test `.claude/hooks/tests/test-library-default-load-enforcement.ts`.
- Updated tests: `test-handoff-schema-subroutine-contracts.ts`.
- New test cases for context-embed top-level subroutine, no-fill input guard, mojibake regression scan, doc-grep for forbidden phrases.

## Inputs Reviewed

- Imported seed report: `issues/P-draft-update-for-new-opus.md`.
- `.claude/workflow/orchestrator/invoke-contract.md` (verified Skip PROCEED Gate section at lines 64-83; enforcement summary line 194).
- `.claude/workflow/orchestrator/interaction-checkpoints.md` (verified contradiction lines 23-27 vs lines 154-158).
- `.claude/workflow/orchestrator/handoff-schema.md` (verified `user_confirmation` text at line 368).
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (verified injected-text wording at line 175; fail-closed only on missing files, not missing default_load).
- `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts` (verified reads `inputs.subroutine` only at lines 90-91).
- `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts` (verified block messages at lines 84 and 103).
- `.claude/hooks/validation/validate-handoff-schema.ts` (verified format-only validation at lines 859-866; subroutine file existence not checked at lines 970-981; reads top-level `h.subroutine` at line 971).
- Library inventory re-verification: `.claude/skills/dev-build-astro/SKILL.md` confirmed to contain 12 `libraries.required[]` entries in both the active worktree and the main checkout, 0 `default_load: true` flags. The earlier "12 vs 0" finding was a Claude-pass verification error; resolved.
- Parallel-mode check: `dev-build-astro/SKILL.md` shows `parallel_mode: internal` with no `unit_execution` declaration in either location — no dispatch contract conflict to resolve.
- Mojibake scan: 12 files affected (3 in `.claude/workflow`, 9 in `.claude/skills`). Replacements must be verified in context.
- `_template/SKILL.md` and `_shared/common-boilerplate.md`: neither contains a No Fill-In Contract.
- `unit_execution` spot-check (3 of 8): confirmed declared in frontmatter for `arch-create-wireframe`, `design-create-mockup`, `meta-create-skill`.

## Findings

The seed report's diagnosis is accurate on every verified point. The hardening pass is internally coherent and stays within stated non-goals. Four points deserve explicit framing:

1. **Ordered execution is mandatory; PR packaging is an operator choice.** The sequence docs/template -> SKILL.md manifests -> hook hardening -> cross-cutting regression scans must be preserved because each stage produces the on-disk state the next depends on. Whether those stages land as one PR with git-commit boundaries and CI gates, or as three separate PRs with dependency annotations, is a rollout decision. Multi-PR is recommended for reviewer bandwidth (the pass touches ~14 skill manifests, 5 workflow docs, 4 hook files, ~6 test files) but not required.

2. **Verification gates are plan-level, not rollout-level.** Two verification gates must run regardless of packaging:
   - `bun .claude/hooks/infrastructure/skill-registry.ts selftest` must pass green after SKILL.md edits and before hook hardening merges.
   - A scan confirming every `libraries.required[]` entry on disk has `default_load: true` must pass before `library-injection.ts` fail-closed enforcement merges. This is separate from the selftest and specifically catches the deadlock failure mode.

3. **Subroutine Execution Contract placement requires a per-skill audit before Workstream D bulk edits.** Some skills' existing Process sections interleave dispatch logic with parent process steps. The new contract says "do not execute unrelated parent process steps after dispatch." Literal-reading 4.7 may halt mid-process on unaudited skills. The audit must enumerate "startup/context-loading" vs "post-dispatch" steps per skill before the contract insert.

4. **Library inventory pre-flight is normal implementation hygiene applied uniformly to all 14 migration skills.** Re-verify each skill's `libraries.required[]` block against the live file before applying `default_load: true`. Cheap, catches residual sampling errors, removes the risk of a bulk-edit writing wrong entries. No special treatment for `dev-build-astro`.

## Judge Synthesis

Claude and Codex converged through two independent rebuttal rounds plus one explicit deeper-debate round requested by the user. Points of genuine difference resolved cleanly:

- **Plan framing.** Codex's "contract-alignment hardening pass" is the canonical headline. Claude's "three-phase rollout" was ordering mistaken for framing; ordering survives as a plan-level requirement, not as the plan's mental model.
- **`dev-build-astro` library count.** Codex was factually correct: 12 entries exist in both checkout locations. Claude's initial "0 in frontmatter" was a verification error, conceded in Claude's rebuttal. The Decision Framing fork dissolves; uniform pre-flight re-verification replaces it.
- **PR packaging.** Codex was correct: separate PRs are rollout policy, not plan policy. Ordered execution is mandatory; packaging is recommended (multi-PR) but not required.
- **Stage-4 sequencing.** Claude's clarification is correct: per-change tests land with the code they verify; step 4 is cross-cutting regression scans only (doc-grep, mojibake, default-load presence).
- **R2 / R4 / `force_load` preservation.** Codex's rebuttal was silent on these; Claude insisted. Silence is not rebuttal, and these items are operationally material. Merged plan preserves all three with specific numbers, audit requirements, and verbatim wording.
- **Mojibake.** Codex's "verification required, not mechanical replace" is correct. `-> -> ->` is mechanical-safe; `§ -> Section` is not when `§` stands alone grammatically.

## Decision

Approve the pass as scoped and structured in this brief. No open fork remains. Implementation should execute the ordered four-stage structure with plan-level verification gates between stages.

## Decision Framing

Three items remain for operator visibility; all have a default direction aligned with the Judge Synthesis:

| Fork | Question | Default direction |
|------|----------|-------------------|
| Placeholder regex scope | Should `unknown` and `null` be in the whole-value blocklist? | **Drop them.** They have legitimate semantics (`industry: "unknown"`, JSON-serialized `null`). Keep `todo`, `tbd`, `placeholder`, `missing`, `not provided`, `n/a`. |
| No Fill-In Contract placement | One file or two? | **One canonical placement** in `_shared/common-boilerplate.md`. Template references it via the existing inclusion mechanism. |
| Rollout packaging | Single PR or multi-PR? | **Multi-PR recommended for reviewer bandwidth; single PR acceptable if all verification gates run in CI.** Ordering is mandatory either way. |

## Detailed Checklist

### Ordered Execution Structure

The four stages below must land in order. Within each stage, items can be parallelized. Between stages, verification gates must pass.

- Stage 1 — Docs and common boilerplate (Workstreams A, C Steps 1-2, F, G, H, J).
- Stage 2 — SKILL.md manifest migration (Workstream D, Workstream B Steps 1-3).
- Stage 3 — Hook hardening (Workstream B Steps 4-6, Workstream C Steps 3-5, Workstream E, Workstream I).
- Stage 4 — Cross-cutting regression scans (Workstream K, minus per-change tests that land with their originating code).

### Verification Gates (plan-level invariants)

- [ ] After Stage 2, before Stage 3: `bun .claude/hooks/infrastructure/skill-registry.ts selftest` is green.
- [ ] Before merging Workstream B Step 4 (fail-closed default-load enforcement): a scan confirms every `libraries.required[]` entry on disk has `default_load: true`.

### Workstream A — PROCEED Gate Contradictions (Stage 1)

Files: `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/handoff-schema.md`.

- [ ] Delete the `#### Skip PROCEED Gate (Explicit User Request)` subsection in `invoke-contract.md` (lines 64-83 including the skip-gate table).
- [ ] Replace Step 4 in `invoke-contract.md` with the User Authority Gate wording: PROCEED, PROCEED B<n>, SPAWN OVERRIDE: NO PROCEED as the only authorities; `user_confirmation.proceed` is schema evidence only.
- [ ] Replace enforcement-summary item #4 in `invoke-contract.md` (line 194) with the new wording.
- [ ] Replace the `#### Default-Load Libraries` subsection in `invoke-contract.md` (lines 99-105) with the framework rule: `default_load: true` means mandatory fork context; required libraries must declare it; `force_load` is the additive path for non-skill-owned shared methodology.
- [ ] In `interaction-checkpoints.md`, replace the "When inputs are already resolved from workflow context" block (lines 23-27) with compact-checklist + still-gate wording.
- [ ] Update the Pre-Phase Validation row in the Checkpoint Type Table (line 14) so the Conditional column reads "Always; compact when all inputs are resolved".
- [ ] Replace mojibake-laden symbols in `interaction-checkpoints.md` (lines 96-117, 136-138, etc.) with `[FOUND]`/`[VERIFIED]`/`[DEFAULTED]`/`[MISSING]`/`[UNCLEAR]` ASCII tokens.
- [ ] In `handoff-schema.md`, replace the `## User Confirmation` section (lines 357-368) with evidence-not-authorization framing.

### Workstream B — Library default_load Migration (Stages 2 and 3)

Files: 14 SKILL.md files + `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`.

- [ ] **Step 1 (Stage 2) — Pre-flight:** re-verify `libraries.required[]` inventory for every skill in the migration list against the live SKILL.md. Capture the verified inventory in the implementation plan. Apply uniformly; no skill-specific exception.
- [ ] **Step 2 (Stage 2):** Edit each skill's SKILL.md to add `default_load: true` immediately after `path` for every `libraries.required[]` entry:
  - [ ] `.claude/skills/arch-create-analytics-config/SKILL.md`
  - [ ] `.claude/skills/arch-create-ia/SKILL.md`
  - [ ] `.claude/skills/arch-create-wireframe/SKILL.md`
  - [ ] `.claude/skills/arch-design-landing-wireframe/SKILL.md`
  - [ ] `.claude/skills/cast-broadcast-framework-update/SKILL.md`
  - [ ] `.claude/skills/design-create-design-system/SKILL.md`
  - [ ] `.claude/skills/design-create-mockup/SKILL.md`
  - [ ] `.claude/skills/dev-build-astro/SKILL.md` (all 12 verified entries)
  - [ ] `.claude/skills/meta-create-blueprint/SKILL.md`
  - [ ] `.claude/skills/meta-create-skill/SKILL.md`
  - [ ] `.claude/skills/meta-update-skill-subroutines/SKILL.md`
  - [ ] `.claude/skills/test-audit-deliverable/SKILL.md`
  - [ ] `.claude/skills/test-audit-technical-seo/SKILL.md`
  - [ ] `.claude/skills/write-draft-landing-copy/SKILL.md`
- [ ] **Step 3 (Stage 2 -> Stage 3 gate):** Run `bun .claude/hooks/infrastructure/skill-registry.ts selftest`. Also run the default-load presence scan before Step 4 merges.
- [ ] **Step 4 (Stage 3):** Add the fail-closed check in `library-injection.ts` blocking spawn when any `libraries.required[]` entry lacks `default_load: true`.
- [ ] **Step 5 (Stage 3):** Replace the "MUST be applied" injected-text wording (line 175 of `library-injection.ts`) with "files below are already loaded in this fork".
- [ ] **Step 6 (Stage 3):** Add unit test `.claude/hooks/tests/test-library-default-load-enforcement.ts` covering: required library missing default_load blocks; all default_load passes; missing library file still blocks fail-closed; `write-content` injects its existing library; `dev-build-astro`'s 12-library set actually injects.

Preservation:

- [ ] `libraries.force_load` continues to work as an additive channel for non-skill-owned shared methodology. Rewrite any prior "compatibility escape hatch" phrasing in `handoff-schema.md` and `invoke-contract.md` to "additive path for non-skill-owned shared methodology" verbatim.

### Workstream C — No Fill-In Contract (Stages 1 and 3)

Files: `.claude/skills/_shared/common-boilerplate.md`, `.claude/skills/_template/SKILL.md`, `.claude/hooks/validation/validate-handoff-schema.ts`.

- [ ] **Step 1 (Stage 1):** Add the No Fill-In Contract section to `.claude/skills/_shared/common-boilerplate.md` (single canonical home).
- [ ] **Step 2 (Stage 1):** Update `.claude/skills/_template/SKILL.md` to reference the contract via the existing common-boilerplate inclusion mechanism. Do not duplicate the prose.
- [ ] **Step 3 (Stage 3):** Add `validateNoFillInputValue` helper in `validate-handoff-schema.ts`. Regex set from the seed report **minus** `unknown` and `null`.
- [ ] **Step 4 (Stage 3):** Call `validateNoFillInputValue(value, key)` inside `validateInputsAgainstManifest` before type-specific validation; on hit, push to `errors` and `continue`.
- [ ] **Step 5 (Stage 3):** Add tests — blocks `"TBD"`, `"[TODO: add industry]"`, `"placeholder"`, `"lorem ipsum"`; allows `"Unknown Coffee Company"`; allows `"unknown"` standalone; allows JSON-serialized `null`.

### Workstream D — Subroutine Execution Contract (Stage 2)

Files: `.claude/skills/_template/SKILL.md` plus 18 listed skills.

- [ ] **Pre-audit:** For every skill in the list below, enumerate which Process steps are "startup/context-loading" (run always, even on subroutine dispatch) vs "post-dispatch" (skip when a subroutine is targeted). Record this audit in the implementation plan; insertion must not be mechanical.
- [ ] Add the "Subroutine Execution Contract" section to `_template/SKILL.md` as its own section immediately above existing Process/Dispatch headings.
- [ ] Replace existing dispatcher wording in each of these skills' SKILL.md so the targeted-subroutine contract is explicit:
  - [ ] `arch-create-ia`, `arch-create-wireframe`, `arch-design-landing-wireframe`, `cast-broadcast-framework-update`, `design-create-components`, `design-create-compositions`, `design-create-design-system`, `design-create-mockup`, `dev-build-astro`, `meta-create-blueprint`, `meta-create-skill`, `test-audit-deliverable`, `test-audit-technical-seo`, `test-review-code`, `test-verify`, `write-content`, `write-draft-landing-copy`.
- [ ] For unit-execution skills (8 in the seed report), document the no-subroutine response: `HALT: INVALID_HANDOFF: subroutine required`.
- [ ] For `dev-build-astro` (`parallel_mode: internal`), document the absent-subroutine path: full internal phase sequence. Verified: no `unit_execution` declaration present, so no conflict to resolve.

### Workstream E — Subroutine Hook Fixes (Stage 3)

Files: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`.

- [ ] Add `subroutineFileExists(skillName, subroutineId)` helper to `validate-handoff-schema.ts`.
- [ ] After existing `h.skill && h.subroutine` format validation, push an error if the subroutine file does not exist on disk.
- [ ] Add canonical-vs-mirror validation: if `inputs.subroutine` and `h.subroutine` both exist and differ, push error; if only `inputs.subroutine` exists, push warning.
- [ ] In `context-embed.ts`, replace the `inputs.subroutine`-only read (lines 90-91) with canonical-then-mirror (top-level `handoff.subroutine` first, then `inputs.subroutine` for backward compatibility).
- [ ] Update tests in `test-handoff-schema-subroutine-contracts.ts`: valid subroutine file passes; missing file blocks; malformed value blocks; mismatch blocks; mirror-only warns.
- [ ] Add `context-embed.ts` test proving top-level `handoff.subroutine: "units/service-page"` triggers `isUnitExecution`.
- [ ] Add hook test: `dev-build-astro` handoff without `subroutine` is allowed (does not return `HALT: INVALID_HANDOFF: subroutine required`).

### Workstream F — Parallel Trigger Rewording (Stage 1)

Files: `.claude/workflow/orchestrator/parallel.md`, `.claude/workflow/orchestrator.md`.

- [ ] Replace the Scope section in `parallel.md` (currently "could benefit") with deterministic trigger language: `work.items.length >= 3` OR `parallelizable: true`.
- [ ] Update the orchestrator trigger map row in `orchestrator.md` to match.

### Workstream G — Mojibake Normalization (Stage 1)

Files: 12 affected files identified by the verification scan (3 workflow + 9 skill).

- [ ] Apply replacements file-by-file. Verify each in context — no blanket search-and-replace.
- [ ] Safe mechanical replacements: `-> -> ->`, m-dash normalized to `--` except where grammatical.
- [ ] Contextual replacements (require inspection): `§ -> Section` only when reading as "Section N"; otherwise leave or choose another ASCII equivalent.
- [ ] Stage-4 regression scan will fail if mojibake sequences (`Ã`, `â`, `Â`) reappear in `.claude/workflow` or `.claude/skills`.

### Workstream H — Log Path Contract (Stage 1)

Files: priority skills listed in seed report + any other SKILL.md containing both a conventional log path and `handoff.outputs.log_path`.

- [ ] In each priority skill, replace final logging instructions with the standardized "write exactly to handoff.outputs.log_path" wording.
- [ ] Where conventional path examples are kept, label them "Example only, not authoritative".
- [ ] Run `grep -RIn "Execution Log Location\|Log: \\[path\\]\|YYYY-MM-DD" .claude/skills/*/SKILL.md` to find any missed files; apply the same wording.

### Workstream I — Spawn-Gate Recovery Wording (Stage 3)

File: `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`.

- [ ] Replace the current block message at line 103 with the more directive recovery wording from the seed report.

### Workstream J — Orchestrator Delegation Language (Stage 1)

Files: `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/delegation.md`, `.claude/workflow/orchestrator/domain-routing.md`.

- [ ] Audit for any "Use appropriate skills when available" or similar vague wording. If found, replace with explicit ordered-decision wording from the seed report.
- [ ] If already explicit, this workstream is a no-op.

### Workstream K — Cross-Cutting Regression Tests and Scans (Stage 4)

Per-change unit tests belong to their originating workstream and land with their code. Stage 4 covers only cross-cutting scans:

- [ ] Doc-grep test that fails if forbidden phrases (`Skip PROCEED Gate`, `Skip waiting for PROCEED`, `valid skip-gate case`, `Spawn immediately with \`Status: ALL VERIFIED\``) appear in workflow docs.
- [ ] Mojibake regression scan (from Workstream G).
- [ ] Default-load presence scan (from Workstream B — runs before Stage 3 merges as a verification gate, and again in Stage 4 as a regression guard).

## Risks

- **R1 — Token cost from mass `default_load: true`.** `dev-build-astro` ~15k words, `design-create-mockup` ~12k, `arch-create-ia` ~7.5k, `test-audit-technical-seo` ~6.3k, `test-audit-deliverable` ~5.3k, `arch-design-landing-wireframe` ~4.9k, `write-content` ~4.1k. Each spawn pays this in the prompt. Severity: medium. Mitigation: tradeoff accepted; quantified note for skills above ~20k that they should be split rather than packed further.
- **R2 — Fail-closed hook before SKILL.md edits = total deadlock.** If Stage 3 lands before Stage 2 finishes, every spawn using an unmigrated skill is blocked. Severity: high. Mitigation: plan-level verification gate (default-load presence scan) before Workstream B Step 4 merges.
- **R3 — Subroutine Execution Contract collides with existing Process/Dispatch sections.** Some skills interleave dispatch with parent process steps. Literal-reading 4.7 may halt mid-process. Severity: medium. Mitigation: per-skill pre-audit enumerating "startup/context-loading" vs "post-dispatch" steps before Workstream D bulk edits.
- **R4 — Placeholder regex over-blocking.** Even after dropping `unknown`/`null`, the bracket regex may over-match. Severity: low. Mitigation: scope tests to common false-positive patterns; narrow the bracket regex if real false-positives appear.
- **R5 — Mojibake mechanical replacement errors.** `§ -> Section` is not mechanical-safe in every grammatical position. Severity: low. Mitigation: verify each replacement in context; no blanket search-and-replace.

## Acceptance Criteria

1. No workflow doc says the orchestrator can skip PROCEED for normal skill spawns.
2. `interaction-checkpoints.md` says resolved inputs produce a compact checklist, not skipped confirmation.
3. `handoff-schema.md` clearly states `user_confirmation.proceed` is evidence, not authorization.
4. Every skill-owned `libraries.required[]` entry has `default_load: true`.
5. Task spawn is blocked if a required library lacks `default_load: true`.
6. Library injection wording says loaded libraries are already available in the fork.
7. The No Fill-In Contract exists in `_shared/common-boilerplate.md` only; the template references it.
8. Handoff validation blocks obvious placeholder input values without false-positiving on `"unknown"` or JSON-serialized `null`.
9. Subroutine docs say targeted subroutine runs include parent skill boot + Step 0/0.x; the Subroutine Execution Contract lives above Process/Dispatch, not interleaved.
10. Handoff validation blocks nonexistent `handoff.subroutine` files.
11. `context-embed.ts` recognizes top-level `handoff.subroutine` with `inputs.subroutine` as backward-compatibility mirror.
12. Parallel trigger language uses `work.items.length >= 3` and `parallelizable: true`.
13. Mojibake scan returns no results across `.claude/workflow` and `.claude/skills`.
14. Skills write logs exactly to `handoff.outputs.log_path` with no conventional-path substitution.
15. `force_load` is documented as "additive path for non-skill-owned shared methodology" in `handoff-schema.md` and `invoke-contract.md`.
16. Existing user-facing model is unchanged: Handoff. PROCEED. Forked skill. Default-loaded libraries. Selected subroutine. Exact log path. Verify. Advance state.

## Done Means

- All workstreams merged with stages in order.
- Both verification gates (selftest + default-load presence scan) were green at the correct points.
- All listed validation commands pass:
  - `bun .claude/hooks/infrastructure/skill-registry.ts selftest`
  - `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`
  - `bun .claude/hooks/tests/test-parallel-with-phase-flow.ts`
  - `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts`
  - `bun .claude/hooks/tests/test-hook-syntax.ts`
  - `bun .claude/hooks/tests/test-library-default-load-enforcement.ts` (new)
- All new tests are green.
- One canonical `default_load` semantics in code and docs.
- Operationally material risks (R1 token cost quantified per skill; R3 Subroutine Contract placement audit captured per skill; `force_load` reframing written verbatim) survive in the implementation plan.
- The seed report `issues/P-draft-update-for-new-opus.md` can be deleted (content fully absorbed into this brief).

## Addendum Log

- 2026-04-20 — Imported portable seed report `issues/P-draft-update-for-new-opus.md` via consult-issue. Translated into canonical planning brief; preserved seed report on disk as inputs-reviewed source artifact. Verified all P0 claims and 5 of 15 library-inventory entries against the current repo. Flagged `dev-build-astro` library count discrepancy (later resolved as a Claude-pass verification error).
- 2026-04-20 — Claude initial independent planning position written against `plan.md` and live repo context.
- 2026-04-20 — Codex initial independent planning position written. Re-verified 12 `libraries.required[]` entries in `dev-build-astro/SKILL.md` in both the active worktree and main checkout, contradicting Claude's earlier count; framed the issue as a contract-alignment hardening pass rather than a phased rollout.
- 2026-04-20 — Claude rebuttal addendum written against Codex's independent position. Conceded the `dev-build-astro` library count (verification error) and demoted three-PR landing from plan requirement to rollout recommendation. Adopted Codex's "contract-alignment hardening pass" framing.
- 2026-04-20 — Codex rebuttal addendum written against Claude's independent position. Agreed on ordering warnings, DRY, placeholder scope. Demoted `dev-build-astro` fork and PR-splitting requirement.
- 2026-04-20 — Claude rebuttal-of-rebuttal written (deeper-debate round at user request). Noted strong convergence of both rebuttals. Preserved R1 (token cost, formerly R2), R3 (Subroutine Contract placement, formerly R4), and `force_load` verbatim reframe. Clarified stage-4 sequencing and promoted verification gates to plan-level invariants.
- 2026-04-20 — Planning synthesis written. Rewrote `plan.md` as one coherent current brief integrating both consultant positions, both rebuttals, and the deeper-debate round. No open fork remains; brief awaits operator approval to advance to `I-draft`.
