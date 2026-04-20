# Tamdoma Framework Contract-Alignment Hardening Pass — Implementation Brief

## Inherited Intent Snapshot

**Requested change:** Align the framework's three enforcement surfaces — workflow docs, SKILL.md manifests, and runtime hooks — so they agree on the existing handoff -> forked skill -> log -> verification model. Resolve internal contradictions in workflow Markdown, mark required libraries `default_load: true`, add a No Fill-In Contract, tighten subroutine semantics, make parallel triggers deterministic, normalize mojibake safely, tighten log-path language.

**Execution outcome sought:** A framework where every Markdown contract is internally consistent and the hooks deterministically enforce the measurable parts. Six canonical control-plane rules are true across docs, manifests, and hooks:

1. User authority to spawn comes only from the explicit PROCEED family tokens (`PROCEED`, `PROCEED B<n>`, `SPAWN OVERRIDE: NO PROCEED`).
2. `user_confirmation.proceed` in handoff JSON is evidence recorded after PROCEED, not a separate authorization channel.
3. Required libraries load from skill frontmatter when and only when they are explicitly marked `default_load: true`.
4. `libraries.force_load` is the additive path for non-skill-owned shared methodology (e.g., `html-artifact-fidelity.md`).
5. Targeting a subroutine still runs parent-skill startup semantics first (Step 0 boot + input validation), then dispatches only to the requested subroutine.
6. Skills write logs exactly to `handoff.outputs.log_path`; conventional path examples are non-authoritative.

**Why this implementation matters now:** Claude 4.7 follows contradictions literally on whichever branch it reads first. `handoff-schema.md` actively misleads readers that `user_confirmation.proceed` is the spawn authorization. `context-embed.ts` reads the wrong subroutine field — a correctness bug today. `library-injection.ts` silently skips required libraries missing the `default_load: true` marker. Mojibake hits 12 files including high-traffic `dev-build-astro` and `design-create-mockup` SKILL.md files.

**Constraints and exclusions:**
- No new user-facing mental model.
- No new orchestration concept, control token, or phase type.
- No second library-loading mechanism.
- No replacement of the handoff -> forked skill -> log -> verification model.
- No compact library summaries or library packs this pass.
- No deprecation of `libraries.force_load`.
- No promotion of `posttool-core.ts` invented/missing heuristic into a hard blocker.
- No bulk mechanical search-and-replace on mojibake.
- No behavior change in operator-visible logs for `inputs.subroutine` fallback reads (silent backward-compat).

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Explicit rule for this pass: **do not build a speculative new mechanism when an existing one will do.** The `subroutineFileExists` helper uses the existing canonical resolver, not a new per-skill lookup table. The default-load presence scan wires into the existing `package.json` verification-script pattern, not a new invocation convention.

**Execution discipline (inherited from both consultant rebuttals):** No bulk edit begins until the target list for that edit is fully concrete on disk, with no placeholder rows. Pre-flight artifacts are first-class deliverables, not mental notes.

**Execution trigger:** Planning `plan.md` synthesized and approved 2026-04-20. Implementation `plan.md` synthesized 2026-04-20 from both independent positions, both rebuttal addendums, and one user-requested rebuttal-of-rebuttal round. No open fork blocks execution.

## Implementation Scope

Three surfaces edited in four ordered stages. Stage 1 begins with a pre-flight audit that produces a single durable artifact before any edits ship.

1. **Workflow Markdown contracts** under `.claude/workflow/orchestrator/`.
2. **Skill SKILL.md files** under `.claude/skills/` (reconciled Subroutine Execution Contract set; 14 skills for `default_load` migration).
3. **Hook source and tests** under `.claude/hooks/`, plus new `package.json` verification scripts.

## Non-Goals

- No new orchestration concept, user control token, or phase type.
- No second library-loading mechanism.
- No compact library summaries.
- No deprecation of `libraries.force_load`.
- No promotion of the `posttool-core.ts` invented/missing heuristic into a blocker.
- No blanket mojibake search-and-replace; verify each in context.
- No `console.warn` or other operator-visible log instrumentation on `inputs.subroutine` fallback reads.
- No speculative per-skill subroutine lookup table when the existing canonical resolver suffices.

## Deliverables

- Single audit artifact `.claude/docs/2026-04-opus-47-hardening-audit.md` containing Stage 1 pre-flight findings (eight sections).
- Updated `.claude/workflow/orchestrator/invoke-contract.md`, `interaction-checkpoints.md`, `handoff-schema.md`, `parallel.md`, `orchestrator.md`.
- Updated `.claude/skills/_template/SKILL.md` and `.claude/skills/_shared/common-boilerplate.md`.
- Updated SKILL.md for the reconciled Subroutine Execution Contract set (17 confirmed standard + 1 reconciled-at-pre-flight) and 14 skills for `default_load: true` migration.
- Updated `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`, `context-embed.ts`, `spawn-gate.ts`.
- Updated `.claude/hooks/validation/validate-handoff-schema.ts`.
- New Bun scripts: `scan-default-load-presence.ts`, `scan-mojibake.ts` under `.claude/hooks/tests/`.
- New `package.json` script entries: `hooks:verify-libraries` and `hooks:verify-mojibake` wired to the new scripts.
- New test `.claude/hooks/tests/test-library-default-load-enforcement.ts`.
- New integration test `.claude/hooks/tests/test-rule-pipeline-order.ts`.
- Updated tests: `test-handoff-schema-subroutine-contracts.ts` with hook-pipeline integration cases.
- New test cases for context-embed top-level subroutine read, no-fill input guard, canonical-vs-mirror mismatch, doc-grep for forbidden phrases.

## Inputs Reviewed

- Planning `plan.md` (synthesized, approved 2026-04-20).
- Original seed report `issues/P-draft-update-for-new-opus.md` (content fully absorbed).
- Hook rule-priority map verified in `.claude/hooks/infrastructure/enforcement/engine.ts:23-45`. Full Schema/contract band:
  ```
  handoff-schema:       20
  phase-sequence:       21
  library-injection:    22
  manifest-enforcement: 23
  context-embed:        24
  ```
  Execution rules band runs after (30-32); advisory rules band last (40, includes `spawn-gate`).
- `dev-build-astro/SKILL.md` frontmatter re-verified: 12 `libraries.required[]` entries, 0 `default_load: true` flags, `parallel_mode: internal`, no `unit_execution` declaration. Subroutine variants in its own frontmatter use `phases/`, `analytics/`, `targeted/` prefixes.
- Dispatcher-pattern grep across `.claude/skills/**/SKILL.md` surfaced 15 files outside `_template/`. Cross-referenced against the 17-name Subroutine Contract list produces two candidates not in the named set (`arch-create-analytics-config`, `meta-update-skill-subroutines`) and four named skills not matched by the grep (`cast-broadcast-framework-update`, `design-create-design-system`, `test-verify`, `write-draft-landing-copy`). Reconciliation requires per-file Process-section inspection at Stage 1 pre-flight.

## Findings

The planning synthesis is directionally correct. Implementation synthesis adds four operational refinements, all produced by the consultant rebuttal rounds:

1. **Mitigations must exist as runnable artifacts, not prose.** Both consultants independently concluded that the default-load presence gate and the per-skill Subroutine Contract audit need to be concrete files or scripts on disk. A mitigation referenced in a brief but not callable at merge time is not a real mitigation.

2. **Wire new verification scripts into `package.json`, not as ad-hoc file invocations.** The repo already carries `hooks:typecheck` and `hooks:verify` entries. New scans follow the same pattern: `hooks:verify-libraries` and `hooks:verify-mojibake`. CI invokes them by script name; operators recognize them immediately.

3. **Do not build speculative new mechanisms when existing ones work.** The `subroutineFileExists` helper wraps the existing canonical subroutine-path resolver (pattern `subroutines/${subroutineId}.md` with partitions `phases/*`, `analytics/*`, `targeted/*`, `units/*`, `batch/*`, `finalize/*`, `verify/*`). Tests cover enumerated partitions. A more elaborate per-skill mapping is only introduced if repo evidence shows a real exception.

4. **Pre-flight work is production work.** The Subroutine Contract placement audit, hook rule-order documentation, `dev-build-astro` variant drafting, and `_shared/common-boilerplate.md` inclusion verification are Stage 1 deliverables that must land before Stage 1 edits ship. They live as sections in a single audit file; the edits that depend on them cite the audit sections.

## Judge Synthesis

Claude and Codex converged through two independent rebuttal rounds plus one user-requested rebuttal-of-rebuttal. Four explicit forks resolved cleanly, all in Codex's direction through Claude's own rebuttal concessions:

- **Stage 0 vs pre-flight within the pass.** Codex's framing won. Claude conceded in the first rebuttal. Merged: audit artifact is a Stage 1 PR deliverable, not a new stage.
- **Default-load scan location vs `package.json` wiring.** Codex's framing won. Claude conceded in the first rebuttal. Merged: Bun script at `.claude/hooks/tests/scan-default-load-presence.ts` wired to `package.json` as `hooks:verify-libraries`.
- **subroutineFileExists: per-skill lookup vs existing canonical resolver.** Codex's evidence-backed position won. Claude conceded in the rebuttal-of-rebuttal. Merged: wrap existing canonical resolver; tests cover enumerated partitions.
- **`console.warn` deprecation vs silent backward-compat.** Codex's scope-discipline argument won. Claude conceded in the rebuttal-of-rebuttal. Merged: no operator-visible warning; canonical-vs-mirror mismatch still blocks as an error; mirror-only read still warns at the validator level per planning synthesis.

Three Claude items survive because Codex's rebuttal did not engage with them:

- **`_shared/common-boilerplate.md` inclusion mechanism verification.** If the template inlines boilerplate rather than referencing it, "single canonical home" silently duplicates. Verification is a Stage 1B precondition.
- **Placeholder regex operator-choice mitigation.** Production input patterns may differ from tested ones. Documented at Stage 3B as an operator-choice option: observational window before blocking, OR a config-controlled allowlist. Not required; offered.
- **Multi-PR packaging recommendation.** Preserved from planning synthesis; Codex is silent; merged plan recommends multi-PR for reviewer bandwidth but allows single-PR if CI verification gates are preserved.

One Claude item survives because Codex's first rebuttal did not engage with it:

- **`dev-build-astro` needs a distinct Subroutine Execution Contract variant.** The skill has `parallel_mode: internal` and a full sequential-then-parallel phase cascade when no `subroutine` is specified. A one-size-fits-all contract text cannot cover both the no-subroutine and with-subroutine cases. Merged plan keeps the variant as a distinct Workstream D artifact drafted at Stage 1 pre-flight.

Codex contributed procedural framing that Claude's rebuttal adopted: **"no bulk edit begins until the target list for that edit is fully concrete on disk."** This is now an execution discipline recorded in the Complexity Posture section.

## Decision

Approve the pass as structured in this brief. No open fork remains. Implementation executes four ordered stages with explicit pre-flight deliverables, two plan-level verification gates, and two new `package.json` verification scripts. Packaging is operator choice (multi-PR recommended).

## Risks

- **R1 — Token cost from mass `default_load: true`.** `dev-build-astro` ~15k words, `design-create-mockup` ~12k, `arch-create-ia` ~7.5k, `test-audit-technical-seo` ~6.3k, `test-audit-deliverable` ~5.3k, `arch-design-landing-wireframe` ~4.9k, `write-content` ~4.1k. Each spawn pays this in the prompt. Severity: medium. Mitigation: tradeoff accepted by planning synthesis; Stage 1 pre-flight quantifies per-skill word counts and flags any skill above ~20k as a split candidate for a future pass.

- **R2 — Fail-closed hook before SKILL.md edits = total deadlock.** If Stage 3 merges before Stage 2 completes, every spawn using an unmigrated skill is blocked. Severity: high. Mitigation: plan-level verification gate (`hooks:verify-libraries` green) before Workstream B fail-closed merges; selftest gate between Stages 2 and 3.

- **R3 — Subroutine Execution Contract collides with existing Process/Dispatch sections.** Literal-reading 4.7 may halt mid-process on unaudited skills. Severity: medium. Mitigation: Stage 1 pre-flight per-skill audit enumerates "startup/context-loading" vs "post-dispatch" steps, recorded in the audit file, cited by Stage 2A edits.

- **R4 — Hook pipeline rule-order dependency surfaces during Stage 3 testing.** The rule priority map is known; integration tests must exercise the full Schema/contract band in priority order, not the rules in isolation. Severity: medium. Mitigation: Stage 1 pre-flight records the verified priority map (already verified during synthesis); Stage 3 integration test `test-rule-pipeline-order.ts` exercises the full band.

- **R5 — Placeholder regex test coverage misses production patterns.** Severity: low. Mitigation (operator choice at Stage 3B merge): either (a) observational window where the validator logs hits without blocking for two weeks before enabling blocking, OR (b) a config-controlled allowlist file so false-positives can be excluded without a hook edit. Default: neither; ship blocking directly. Only activate one of these options if Stage 3B testing surfaces a production false-positive pattern.

- **R6 — Stage 1 mojibake fix triggers merge conflicts with other in-flight PRs.** 12 files edited; if other PRs touch them, rebase pain. Severity: low. Mitigation: schedule Stage 1 merge when no other SKILL.md-touching or workflow-touching PRs are open.

- **R7 — `_shared/common-boilerplate.md` inclusion mechanism undiscovered.** If the template inlines boilerplate rather than referencing it, the No Fill-In Contract "single canonical home" strategy silently duplicates. Severity: low-medium. Mitigation: Stage 1 pre-flight Item 6 verifies the inclusion mechanism BEFORE Stage 1B Step 2 (template edit) ships. If no inclusion mechanism exists, Stage 1B adds a lightweight reference comment in the template pointing at `_shared/common-boilerplate.md`.

- **R8 — Stage 1 pre-flight finds a library-declaration mechanism outside SKILL.md frontmatter.** If the skill-registry selftest or another infrastructure path infers libraries from directory listings or a shared index, adding `default_load: true` to frontmatter may not be sufficient. Severity: low (no repo evidence suggests this; speculative). Mitigation: Stage 1 pre-flight Item 5 audits `skill-registry.ts` selftest. If discovered, escalate to a mid-pass planning addendum before Stage 2 proceeds.

## Dependencies

Stage transitions are gated by verification artifacts, not calendar time or PR count:

```
Stage 1 pre-flight (audit file committed)
      |
      v
Stage 1 edits (docs + shared boilerplate)
      |
      v
Stage 2 edits (SKILL.md manifest migration)
      |
      v  -- GATE A: bun .claude/hooks/infrastructure/skill-registry.ts selftest  green
      v  -- GATE B: bun run hooks:verify-libraries  green
      v
Stage 3 edits (hook hardening)
      |
      v  -- GATE C: bun run hooks:typecheck && bun run hooks:verify  green
      v
Stage 4 (cross-cutting regression scans wired to CI)
```

Gate A and Gate B are the plan-level invariants. Gate C is the standard repo typecheck/verify that runs at every stage boundary.

## Ordered Execution Structure

### Stage 1 — Docs and Common Boilerplate

#### Stage 1 Pre-Flight (before any edits ship)

Produces the single audit artifact. All sections live in `.claude/docs/2026-04-opus-47-hardening-audit.md`. This file is the first commit in the Stage 1 PR.

- [ ] **Section 1 — Hook rule-order.** Already verified during synthesis: full priority map recorded in Inputs Reviewed above. Paste into audit file verbatim. Note: any Stage 3 test exercising the pipeline must run all five Schema/contract rules in priority order.
- [ ] **Section 2 — Subroutine Contract skill reconciliation.** For each of the two candidates not in the 17-name planning list (`arch-create-analytics-config`, `meta-update-skill-subroutines`), inspect SKILL.md Process section to confirm dispatcher semantics. For each of the four named skills not matched by the dispatcher grep (`cast-broadcast-framework-update`, `design-create-design-system`, `test-verify`, `write-draft-landing-copy`), inspect SKILL.md Process section to confirm whether they dispatch subroutines or run as unit execution only. Produce the final reconciled Subroutine Contract target list in the audit file. The "18 skills" count may resolve as "17 standard + 1 candidate from the grep" or as "fewer than 17 standard if some named skills are unit-execution"; either is fine as long as the final list is concrete.
- [ ] **Section 3 — Per-skill Process classification.** For every skill in the reconciled Subroutine Contract list, enumerate which Process steps are "startup/context-loading" (run always, even on subroutine dispatch) vs "post-dispatch" (skip when a subroutine is targeted). This is the input Stage 2A Subroutine Contract insertions consume.
- [ ] **Section 4 — `dev-build-astro` Subroutine Contract variant.** Draft the variant text explicitly. Cover: (a) no-subroutine path runs the full internal phase sequence (phases 5.0-5.4 including the sequential/parallel transition); (b) with-subroutine path runs Step 0 boot + the targeted phase only; (c) verify no collision with `parallel_mode: internal` semantics. Include example handoff shapes for both paths.
- [ ] **Section 5 — skill-registry selftest surface.** Read `.claude/hooks/infrastructure/skill-registry.ts` and document what `selftest` validates (shape-correctness of manifests vs content-correctness of fields). This clarifies why both Gate A (selftest) and Gate B (`hooks:verify-libraries`) exist at the Stage 2→3 boundary: they catch different failure modes.
- [ ] **Section 6 — `_shared/common-boilerplate.md` inclusion mechanism.** Read `_template/SKILL.md` to determine whether it inlines boilerplate content or references it by path. Document the discovered mechanism. If the template inlines, record whether Stage 1B uses (a) a lightweight reference comment plus instructions to operators, or (b) actual duplicated prose with a DRY note. Prefer (a).
- [ ] **Section 7 — Canonical subroutine path resolver location.** Read `validate-handoff-schema.ts` to locate the existing subroutine manifest resolver (Codex's rebuttal cites pattern `subroutines/${subroutineId}.md`). Document the file, function, and path pattern. This is the helper Stage 3C's `subroutineFileExists` wraps.
- [ ] **Section 8 — Per-skill library word counts and mojibake decisions.** Tally word counts for the skills in the 14-skill library migration set. Flag any above ~20k as split candidates for a future pass (R1 mitigation). Also record each mojibake replacement decision made during Stage 1D (file path, sequence, replacement, rationale).

Only after the audit file is committed does Stage 1 proceed to edits.

#### Stage 1A — PROCEED Gate Contradictions

Files: `.claude/workflow/orchestrator/invoke-contract.md`, `.claude/workflow/orchestrator/interaction-checkpoints.md`, `.claude/workflow/orchestrator/handoff-schema.md`.

- [ ] Delete the `#### Skip PROCEED Gate (Explicit User Request)` subsection in `invoke-contract.md` (lines 64-83 including the skip-gate table).
- [ ] Replace Step 4 in `invoke-contract.md` with the User Authority Gate wording: PROCEED family tokens are the only spawn authorities; `user_confirmation.proceed` is schema evidence only.
- [ ] Replace enforcement-summary item #4 in `invoke-contract.md` (line 194) with the new wording (no "valid skip-gate case" phrase).
- [ ] Replace the `#### Default-Load Libraries` subsection in `invoke-contract.md` (lines 99-105) with the framework rule: `default_load: true` means mandatory fork context; required libraries must declare it; `force_load` is the additive path for non-skill-owned shared methodology.
- [ ] In `interaction-checkpoints.md`, replace the "When inputs are already resolved from workflow context" block (lines 23-27) with compact-checklist + still-gate wording.
- [ ] Update the Pre-Phase Validation row in the Checkpoint Type Table (line 14) so the Conditional column reads "Always; compact when all inputs are resolved".
- [ ] Replace mojibake-laden symbols in `interaction-checkpoints.md` (lines 96-117, 136-138) with `[FOUND]`/`[VERIFIED]`/`[DEFAULTED]`/`[MISSING]`/`[UNCLEAR]` ASCII tokens.
- [ ] In `handoff-schema.md`, replace the `## User Confirmation` section (lines 357-368) with evidence-not-authorization framing.

#### Stage 1B — No Fill-In Contract (Shared Boilerplate)

Files: `.claude/skills/_shared/common-boilerplate.md`, `.claude/skills/_template/SKILL.md`.

- [ ] Verify Stage 1 Pre-Flight Section 6 is complete (inclusion mechanism documented).
- [ ] Add the No Fill-In Contract section to `.claude/skills/_shared/common-boilerplate.md` (single canonical home).
- [ ] Update `.claude/skills/_template/SKILL.md` per Section 6: either add a reference comment to the contract's location, or record an explicit DRY exception if the template must inline.

#### Stage 1C — Parallel Trigger Determinism

Files: `.claude/workflow/orchestrator/parallel.md`, `.claude/workflow/orchestrator.md`.

- [ ] Replace the Scope section in `parallel.md` (currently "could benefit") with deterministic trigger language: `work.items.length >= 3` OR `parallelizable: true`.
- [ ] Update the orchestrator trigger map row in `orchestrator.md` to match.

#### Stage 1D — Mojibake Normalization (File-by-File)

Files: 12 affected files (3 workflow + 9 skill).

- [ ] For each of the 12 files, inspect mojibake in context and apply replacement:
  - Mechanical-safe: `-> -> ->`, m-dash normalized to `--` only where grammatically equivalent.
  - Context-dependent: `§ -> Section` only when reading as "Section N"; otherwise alternate ASCII equivalent or leave.
  - Symbol tokens: `[FOUND]`/`[VERIFIED]`/`[DEFAULTED]`/`[MISSING]`/`[UNCLEAR]` in `interaction-checkpoints.md` replace mojibake-laden symbols.
- [ ] Record each decision in audit file Section 8.
- [ ] Implement `scan-mojibake.ts` at `.claude/hooks/tests/scan-mojibake.ts`.
- [ ] Wire `hooks:verify-mojibake` script in `package.json`: `"bun .claude/hooks/tests/scan-mojibake.ts"`.
- [ ] Add `hooks:verify-mojibake` to CI so between-stage regressions are caught at PR time (not waiting until Stage 4).

#### Stage 1E — Log Path Contract

Files: priority skills listed in seed report + any SKILL.md containing both a conventional log path and `handoff.outputs.log_path`.

- [ ] Replace final logging instructions with "write exactly to handoff.outputs.log_path".
- [ ] Label kept conventional path examples as "Example only, not authoritative".
- [ ] Run `grep -RIn "Execution Log Location\|Log: \\[path\\]\|YYYY-MM-DD" .claude/skills/*/SKILL.md` to find missed files; apply same wording.

#### Stage 1F — Orchestrator Delegation Language

Files: `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/delegation.md`, `.claude/workflow/orchestrator/domain-routing.md`.

- [ ] Audit for vague wording. Replace with explicit ordered-decision wording from the seed report if found.
- [ ] No-op if wording is already explicit.

### Stage 2 — SKILL.md Manifest Migration

#### Stage 2A — Subroutine Execution Contract Insertion

- [ ] Confirm Stage 1 Pre-Flight Sections 2, 3, 4 are committed (reconciled skill list + per-skill Process audit + `dev-build-astro` variant).
- [ ] Add the "Subroutine Execution Contract" section to `_template/SKILL.md` as its own section immediately above Process/Dispatch headings.
- [ ] For each standard skill in the reconciled list (17 confirmed; 18th per pre-flight reconciliation), insert the standard contract wording, citing per-skill Section 3 audit classifications:
  - [ ] `arch-create-ia`
  - [ ] `arch-create-wireframe`
  - [ ] `arch-design-landing-wireframe`
  - [ ] `cast-broadcast-framework-update` (unless pre-flight finds it is unit-execution-only)
  - [ ] `design-create-components`
  - [ ] `design-create-compositions`
  - [ ] `design-create-design-system` (unless pre-flight finds it is unit-execution-only)
  - [ ] `design-create-mockup`
  - [ ] `dev-build-astro` (use Section 4 variant, not standard)
  - [ ] `meta-create-blueprint`
  - [ ] `meta-create-skill`
  - [ ] `test-audit-deliverable`
  - [ ] `test-audit-technical-seo`
  - [ ] `test-review-code`
  - [ ] `test-verify` (unless pre-flight finds it is unit-execution-only)
  - [ ] `write-content`
  - [ ] `write-draft-landing-copy` (unless pre-flight finds it is unit-execution-only)
  - [ ] 18th slot from pre-flight Section 2: either `arch-create-analytics-config` or `meta-update-skill-subroutines` (or both, if both confirmed dispatchers).
- [ ] For unit-execution skills (8 listed in the seed report), document the no-subroutine response: `HALT: INVALID_HANDOFF: subroutine required`.

#### Stage 2B — Library default_load Migration

- [ ] Re-verify `libraries.required[]` inventory against each live SKILL.md for every skill in the 14-skill migration list. Capture per-skill inventory in audit file Section 8.
- [ ] Edit each SKILL.md to add `default_load: true` immediately after `path` for every `libraries.required[]` entry:
  - [ ] `.claude/skills/arch-create-analytics-config/SKILL.md`
  - [ ] `.claude/skills/arch-create-ia/SKILL.md`
  - [ ] `.claude/skills/arch-create-wireframe/SKILL.md`
  - [ ] `.claude/skills/arch-design-landing-wireframe/SKILL.md`
  - [ ] `.claude/skills/cast-broadcast-framework-update/SKILL.md`
  - [ ] `.claude/skills/design-create-design-system/SKILL.md`
  - [ ] `.claude/skills/design-create-mockup/SKILL.md`
  - [ ] `.claude/skills/dev-build-astro/SKILL.md` (all 12 verified entries: `astro-syntax-quickref.md`, `content-collections-guide.md`, `content-separation-patterns.md`, `csp-security-guide.md`, `islands-patterns.md`, `middleware-auth-patterns.md`, `mockup-to-components-guide.md`, `performance-checklist.md`, `seo-structured-data.md`, `tailwind-integration.md`, `testing-setup.md`, `view-transitions-guide.md`)
  - [ ] `.claude/skills/meta-create-blueprint/SKILL.md`
  - [ ] `.claude/skills/meta-create-skill/SKILL.md`
  - [ ] `.claude/skills/meta-update-skill-subroutines/SKILL.md`
  - [ ] `.claude/skills/test-audit-deliverable/SKILL.md`
  - [ ] `.claude/skills/test-audit-technical-seo/SKILL.md`
  - [ ] `.claude/skills/write-draft-landing-copy/SKILL.md`

#### Stage 2C — Verification Gates (Stage 2 → Stage 3)

- [ ] **Gate A:** `bun .claude/hooks/infrastructure/skill-registry.ts selftest` green.
- [ ] Implement `scan-default-load-presence.ts` at `.claude/hooks/tests/scan-default-load-presence.ts`. Wire `hooks:verify-libraries` script in `package.json`.
- [ ] **Gate B:** `bun run hooks:verify-libraries` green (every `libraries.required[]` entry across the repo has `default_load: true`).
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green.

### Stage 3 — Hook Hardening

#### Stage 3A — Library Injection Fail-Closed

File: `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`.

- [ ] Add fail-closed check blocking spawn when any `libraries.required[]` entry lacks `default_load: true`. Patch shape per seed report.
- [ ] Replace the "MUST be applied" injected-text wording (line 175) with "files below are already loaded in this fork".
- [x] Add unit test `.claude/hooks/tests/test-library-default-load-enforcement.ts` covering:
  - Required library missing `default_load` blocks.
  - All required libraries with `default_load: true` pass.
  - Missing library file still blocks fail-closed.
  - `write-content` injects its existing library correctly.
  - `dev-build-astro`'s 12-library set injects in full.

#### Stage 3B — No Fill-In Input Validation

File: `.claude/hooks/validation/validate-handoff-schema.ts`.

- [ ] Add `validateNoFillInputValue(value, key)` helper. Regex set from seed report MINUS `unknown` and `null` from whole-value patterns.
- [ ] Call `validateNoFillInputValue(value, key)` inside `validateInputsAgainstManifest` before type-specific validation; on hit, push to `errors` and `continue`.
- [x] Add tests:
  - Blocks `"TBD"`, `"[TODO: add industry]"`, `"placeholder"`, `"lorem ipsum"`.
  - Allows `"Unknown Coffee Company"` (substring match does not trigger whole-value blocker).
  - Allows `"unknown"` standalone.
  - Allows JSON-serialized `null`.
- [ ] **Operator-choice mitigation (optional, R5):** Either add a config-controlled allowlist file `.claude/hooks/config/placeholder-allowlist.yaml` readable by `validateNoFillInputValue`, OR document an observational-window rollout pattern in the audit file. Default: neither; ship blocking directly. Only activate one of these options if Stage 3B testing surfaces a production false-positive pattern.

#### Stage 3C — Subroutine Hook Fixes

Files: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/enforcement/rules/context-embed.ts`.

- [ ] Add `subroutineFileExists(skillName, subroutineId)` helper that wraps the existing canonical subroutine path resolver documented in audit file Section 7. Do NOT build a new per-skill lookup table.
- [ ] After existing `h.skill && h.subroutine` format validation, push an error if the subroutine file does not exist on disk.
- [ ] Add canonical-vs-mirror validation:
  - Both exist and differ → push error (block).
  - Only `inputs.subroutine` exists → push warning at the validator level (no `console.warn` in `context-embed.ts`; silent fallback at the context-embed layer).
- [ ] In `context-embed.ts`, replace the `inputs.subroutine`-only read (lines 90-91) with canonical-then-mirror: top-level `handoff.subroutine` first, `inputs.subroutine` as silent backward-compatibility fallback. No new operator-visible log output.
- [ ] Update tests in `test-handoff-schema-subroutine-contracts.ts`:
  - Valid subroutine file passes (test against each enumerated partition: `phases/*`, `analytics/*`, `targeted/*`, `units/*`, `batch/*`, `finalize/*`, `verify/*`).
  - Missing file blocks.
  - Malformed value blocks.
  - Mismatch between top-level and mirror blocks.
  - Mirror-only warns at the validator but `context-embed.ts` silently falls back.
- [ ] Add `context-embed.ts` test proving top-level `handoff.subroutine: "units/service-page"` triggers `isUnitExecution`.
- [ ] Add hook test: `dev-build-astro` handoff without `subroutine` is allowed (does not return `HALT: INVALID_HANDOFF: subroutine required`).
- [ ] Add hook-pipeline integration test `test-rule-pipeline-order.ts` exercising `library-injection: 22 → manifest-enforcement: 23 → context-embed: 24` in priority order on a representative handoff.

#### Stage 3D — Spawn-Gate Recovery Wording

File: `.claude/hooks/infrastructure/enforcement/rules/spawn-gate.ts`.

- [ ] Replace current block message at line 103 with directive recovery wording from seed report.

#### Stage 3E — Stage 3 Exit Checks

- [x] `bun run hooks:typecheck` green.
- [x] `bun run hooks:verify` green.
- [x] `bun run hooks:verify-libraries` green.
- [x] `bun run hooks:verify-mojibake` green.
- [x] All named test scripts (Regression Checklist) green.

### Stage 4 — Cross-Cutting Regression Scans

Per-change unit tests landed with their originating workstream. Stage 4 covers only cross-cutting scans wired permanently to CI.

- [ ] Doc-grep test added as CI check, failing if forbidden phrases appear in `.claude/workflow/**/*.md`:
  - `Skip PROCEED Gate`
  - `Skip waiting for PROCEED`
  - `valid skip-gate case`
  - `Spawn immediately with \`Status: ALL VERIFIED\``
- [x] `hooks:verify-mojibake` remains in CI from Stage 1; confirm still green.
- [x] `hooks:verify-libraries` remains in CI from Stage 2; confirm still green.
- [ ] All acceptance criteria from planning `plan.md` (16 items) verified.

## Review Addendum

- Last review date: 2026-04-20
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5-based coding agent)
- Addendum authored by: Codex
- Issue state: C-ready-update-for-new-opus
- Summary: The Stage 1E log-path contradiction is repaired. Touched SKILLs now treat conventional execution-log paths as examples only and continue to direct actual writes to `handoff.outputs.log_path`. Verification is green across the targeted doc checks and the full `hooks:verify` pipeline, and planning acceptance criterion 14 has been re-verified.

### Fix Checklist
- [x] Remove or explicitly de-authorize conventional execution-log path instructions so `handoff.outputs.log_path` is the only authoritative log destination in touched SKILLs.
  - [x] Update `.claude/skills/arch-design-landing-wireframe/SKILL.md` so the `### Execution Log Location` block at line 445 is either removed or marked `Example only, not authoritative`.
  - [x] Update `.claude/skills/cast-broadcast-framework-update/SKILL.md` so the `### Execution Log Location` block at line 202 is either removed or marked `Example only, not authoritative`.
  - [x] Update `.claude/skills/design-create-design-system/SKILL.md` so the `### Execution Log Location` block at line 313 is either removed or marked `Example only, not authoritative`.
  - [x] Update `.claude/skills/dev-build-astro/SKILL.md` so the `### Execution Log Location` block at line 2051 is either removed or marked `Example only, not authoritative`.
  - [x] Update `.claude/skills/test-review-code/SKILL.md` so the `### Execution Log Location` block at line 284 is either removed or marked `Example only, not authoritative`.
  - [x] Update `.claude/skills/write-draft-landing-copy/SKILL.md` so the `Output to:` line at 230 no longer instructs a conventional log-path write.
  - [x] Audit the remaining touched SKILLs that contain both `handoff.outputs.log_path` and `### Execution Log Location` / `Output to:` text, and relabel any kept conventional path examples as `Example only, not authoritative`.
  - [x] Re-verify planning acceptance criterion 14 after the wording cleanup.

## Regression Checklist

After all stages land, these must pass:

- [x] `bun .claude/hooks/infrastructure/skill-registry.ts selftest` green.
- [x] `bun .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` green.
- [x] `bun .claude/hooks/tests/test-parallel-with-phase-flow.ts` green.
- [x] `bun .claude/hooks/tests/test-manifest-enforcement-batch.ts` green.
- [x] `bun .claude/hooks/tests/test-hook-syntax.ts` green.
- [x] `bun .claude/hooks/tests/test-library-default-load-enforcement.ts` green (new).
- [x] `bun .claude/hooks/tests/test-rule-pipeline-order.ts` green (new integration test).
- [x] `bun run hooks:typecheck` green.
- [x] `bun run hooks:verify` green.
- [x] `bun run hooks:verify-libraries` green (new).
- [x] `bun run hooks:verify-mojibake` green (new).
- [x] Doc-grep forbidden-phrases scan green.
- [ ] All 16 acceptance criteria from planning `plan.md` verified.

## Rollout Notes

- **Packaging (operator choice):** Multi-PR recommended for reviewer bandwidth. Suggested split: PR#1 (Stage 1 pre-flight audit + Stage 1 edits), PR#2 (Stage 2 manifest migration), PR#3 (Stage 3 hook hardening + Stage 4 CI wiring). Single-PR acceptable if Gates A, B, C run as CI steps at staged commit boundaries. Ordering across stages is mandatory either way.
- **Reviewer guidance (multi-PR):** PR#2 description must cite PR#1 as dependency and link the audit file. PR#3 must cite PR#2 merge commit as dependency and link Gate A + Gate B CI runs.
- **Rollback:** Each stage is independently revertable. Stage 3 revert is the only one with runtime impact; Stages 1 and 2 are prose/manifest edits with no runtime behavior change. If Stage 3 needs revert, `library-injection.ts` fail-closed check is the specific line to remove; the rest of Stage 3 is additive.
- **Merge-conflict risk:** Schedule Stage 1 merge when no other SKILL.md-touching or workflow-touching PRs are open (R6).

## Follow-Up (post-pass)

- [ ] Delete seed report `issues/P-draft-update-for-new-opus.md` (content fully absorbed).
- [ ] Verify 4.7 spawn determinism with a representative handoff through each skill in the library migration set. Log residual nondeterminism for a future pass.

## Preservation (must not regress)

- [ ] `libraries.force_load` continues to work as the additive path for non-skill-owned shared methodology.
- [ ] Existing user-facing model unchanged: Handoff → PROCEED → Forked skill → Default-loaded libraries → Selected subroutine → Exact log path → Verify → Advance state.
- [ ] No new orchestration phase, control token, or second library-loading mechanism introduced.
- [ ] `posttool-core.ts` invented/missing heuristic remains as-is (not promoted to blocker).
- [ ] Backward-compat fallback in `context-embed.ts` for `inputs.subroutine` stays indefinitely. **Silent fallback — no `console.warn`, no behavior change in operator logs.** Future deprecation is explicitly out of scope for this pass.
- [ ] Canonical-vs-mirror mismatch validation uses validator-level warning (mirror-only reads) and validator-level error (values differ). Not `context-embed.ts` logs.

## Done Means

- All stages merged with ordering preserved.
- Audit file `.claude/docs/2026-04-opus-47-hardening-audit.md` committed with eight sections populated.
- Both plan-level verification gates (Gate A selftest, Gate B `hooks:verify-libraries`) were green at the Stage 2→3 boundary.
- Two new `package.json` scripts (`hooks:verify-libraries`, `hooks:verify-mojibake`) wired and CI-integrated.
- All regression checklist items green.
- All 16 acceptance criteria from planning `plan.md` verified.
- Seed report deletable.

## Addendum Log

- 2026-04-20 — Placeholder created via consult-issue create-flow.
- 2026-04-20 — Planning synthesis approved by user. Implementation brief seeded from approved planning `plan.md`.
- 2026-04-20 — Claude initial independent implementation position written. Proposed a Stage 0 pre-work micro-stage and per-skill subroutine lookup table. Surfaced 7 execution-time risks.
- 2026-04-20 — Codex initial independent implementation position written. Flagged the unresolved 18th-skill placeholder and the underspecified default-load presence gate. Proposed `hooks:verify` wiring and evidence-backed canonical subroutine resolver.
- 2026-04-20 — Claude implementation rebuttal addendum written. Adopted Codex's `hooks:verify` wiring and "pre-flight within the pass" framing. Verified hook rule-order from `engine.ts:23-45`. Held ground on five items Codex was silent on.
- 2026-04-20 — Codex implementation rebuttal addendum written. Agreed on durable default-load and Subroutine Contract artifacts. Pushed back on Stage 0 nomenclature, per-skill subroutine lookup table, and `console.warn` deprecation.
- 2026-04-20 — Claude implementation rebuttal-of-rebuttal written (deeper-debate round at user request). Three concessions to Codex: existing canonical subroutine resolver, no `console.warn`, 18-skill reconciliation during synthesis. Correction to own rebuttal: full Schema/contract rule-priority band includes `manifest-enforcement: 23`.
- 2026-04-20 — Implementation synthesis written. Rewrote `plan.md` as one coherent current brief integrating both independent positions, both rebuttal addendums, and the rebuttal-of-rebuttal. Four resolved forks (all in Codex's direction through Claude's concessions), three Claude items preserved (Codex silent), one Claude item preserved (`dev-build-astro` variant, Codex did not contest). 18-skill reconciliation partially resolved at synthesis; residuals named as pre-flight items. No open fork blocks execution. Brief awaits operator approval to advance `I-synth → I-ready`.
- 2026-04-20 - Review by Codex (Codex (GPT-5-based coding agent)): implementation is not merge-ready yet. Runtime behavior and repo-level verification are green, but the Stage 3A and Stage 3B test matrices are only partially covered. Issue remains in checking as `C-fix-update-for-new-opus`.
- 2026-04-20 - Re-check by Claude (claude-opus-4-7): independently validated both Codex findings. Ran `hooks:typecheck`, `hooks:selftest`, `hooks:verify-libraries`, `hooks:verify-mojibake`, `test-library-default-load-enforcement.ts`, `test-rule-pipeline-order.ts`, `test-context-embed-top-level-subroutine.ts`, `test-workflow-forbidden-phrases.ts`, `test-handoff-schema-subroutine-contracts.ts` — all green. Inspected `test-library-default-load-enforcement.ts` (2 of 5 plan-required cases present) and the subroutine-contracts test coverage (minimal placeholder cases). Both Codex findings are evidence-backed against plan lines 302-306 and 314-318. Concur with `C-fix` state; no additional findings.
- 2026-04-20 - Repair pass by Codex: expanded `test-library-default-load-enforcement.ts` to 5 cases (missing-file fail-closed, real-skill `write-content` injection, full 12-library `dev-build-astro` injection) and `test-handoff-schema-subroutine-contracts.ts` to cover the explicit placeholder block/allow matrix. All Fix Checklist items checked. State advanced back to `C-ready-update-for-new-opus` for re-check.
- 2026-04-20 - Final re-check by Claude (claude-opus-4-7): ran the expanded test suites — 5/5 library tests pass, 37/37 subroutine-contract tests pass, full `hooks:verify` pipeline green. Inspected both test files to confirm the plan's Stage 3A and Stage 3B cases are actually implemented, not just marked complete. No residual findings. State advanced `C-ready → D-merge-update-for-new-opus`.
- 2026-04-20 - Review by Codex (Codex (GPT-5-based coding agent)): merge readiness reverted. Found a remaining Stage 1E / acceptance-criterion-14 contract mismatch: multiple touched SKILLs still present conventional execution-log paths as authoritative text alongside `handoff.outputs.log_path` (including `arch-design-landing-wireframe`, `cast-broadcast-framework-update`, `design-create-design-system`, `dev-build-astro`, `test-review-code`, and `write-draft-landing-copy`). State moved `D-merge-update-for-new-opus` back to `C-fix-update-for-new-opus`.
- 2026-04-20 - Repair pass by Codex: de-authorized conventional execution-log path examples across every touched SKILL that still mixed them with `handoff.outputs.log_path` (`_template`, `admin-apply-framework-update`, `arch-design-landing-wireframe`, `cast-broadcast-framework-update`, `design-create-components`, `design-create-design-system`, `design-create-mockup`, `dev-build-astro`, `meta-create-blueprint`, `meta-create-skill`, `test-audit-deliverable`, `test-review-code`, `write-draft-landing-copy`). Verified no touched SKILL still combines `handoff.outputs.log_path` with authoritative `Execution Log Location` / `Output to:` wording, and reran `test-workflow-forbidden-phrases`, `hooks:verify-mojibake`, and full `hooks:verify`. State advanced back to `C-ready-update-for-new-opus`.
