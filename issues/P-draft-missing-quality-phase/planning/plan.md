# Planning Plan: missing-quality-phase

## User Intent Snapshot

**Requested change:** Add a dedicated framework quality-check phase that runs immediately after `write-content` finishes and before any downstream phase. The phase must run a deterministic validator over every produced page deliverable, surface a file-grouped failure report, and present its own operator checkpoint so humanizer-contract and paragraph-structure violations cannot ship behind all-green logs.

**Outcome sought:** Every existing blueprint that contains a `write-content` writing phase wires the new quality-check phase in immediately after content writing and before the next downstream phase. The phase is a peer phase with its own name, log directory, deliverable folder, and checkpoint gate — not a subroutine inside `test-verify`. Humanizer-contract rules expressible as regex/counts plus the paragraph-structure rule (≤45 words per paragraph; no paragraph with two or more long sentences ≥21 words) become production-blocking via a deterministic checker rather than agent prose. Inline safe-skip markers (`<!-- pv-skip: <reason> -->`) keep the operator in control per-violation. Fixes route through `targeted/apply-change`; the validator never writes back to deliverables.

**Why this matters now:** A real consumer ran `write-content` in batch execution mode. Every per-batch log reported PASS. An operator-discretionary audit on a 9-file sample found pervasive em-dash, AI-vocabulary, copula-avoidance, rule-of-three, significance-inflation, signposting, and sycophantic-tone violations, plus paragraph-structure failures on 7 of 9 files (47–90 words with two or more long sentences). Recovery required two full multi-batch passes — the original writer phase and an operator-injected `admin-design-mini-blueprint` humanize pass. Without that operator intervention, all violations would have shipped. The framework documents both `_shared/libraries/humanizer-contract/` (29 anti-patterns at v2.5.1) and `write-content/subroutines/structure/paragraph-validation.md` (structured `PASS|FAIL` shape), but no blueprint phase invokes either against produced content. The fix lives entirely in framework files; the existing `admin-design-mini-blueprint` mechanism is a workaround, not a fix.

**Constraints and exclusions:**
- New peer phase with its own identity. Not a `test-verify` subroutine.
- No posttool hook on writer deliverables.
- No manifest schema hard-fail on missing validation fields.
- No LLM-judgment in the validator. Counts and regex only.
- Operator always has a per-violation override via `<!-- pv-skip: <reason> -->`.
- Empty safe-skip reasons must fail.
- Do not change humanizer-contract or paragraph-validation rule definitions.
- No automatic write-back from the validator; fixes route through `_shared/subroutines/targeted/apply-change.md`.
- Validator and phase must be portable across every blueprint that uses `write-content`.
- Semantic-judgment patterns (rule-of-three stacking, multi-cluster topic detection) remain agent-driven; out of scope for the deterministic checker.
- Sibling concern `P-draft-writing-not-humanized` (binding humanizer-contract into `write-content`'s draft step) is complementary, not a substitute. This issue makes the catch-net exist; the sibling reduces what the catch-net needs to catch.

**Decision trigger:** Planning synthesis is approved once both consultant files contain substantive independent positions plus substantive rebuttal addendums, the synthesis judges every real fork, and the operator accepts the plan.

## Scope

In scope:
1. A deterministic humanizer-and-paragraph validator that lives in the framework's shared library tree, scoped to write-content's deliverable shape, with structured JSON/YAML output and a PASS/FAIL exit code.
2. A new dedicated blueprint phase (peer to `content-writing-verify`) that owns a new skill which wraps the validator, iterates every produced page, aggregates results, and produces an operator checkpoint.
3. Updates to every blueprint that includes a `write-content` writing phase so the new phase is wired in immediately after `content-writing-execution` (and after the existing `content-writing-verify` IA coverage check) and before any downstream phase.
4. An inline safe-skip marker (`<!-- pv-skip: <reason> -->`) honored by the validator. Empty reasons fail. Skipped paragraphs appear in `skipped[]` in the report.
5. A file-grouped, line-numbered, paragraph-excerpted, rule-named operator failure report, sorted by file path then line, with a summary block at top.
6. `write-content/SKILL.md` validation contract binding to the validator path, new phase name, and safe-skip marker syntax.
7. Reference-index entries for the new validator library, new skill, and any new shared report contract.

Out of scope (deferred or rejected):
- Posttool hook firing on every `Write`/`Edit` to writer deliverables (rejected as too rigid).
- Manifest schema hard-fail on missing validation field (rejected as too rigid).
- Changes to humanizer-contract or paragraph-validation rule definitions.
- LLM-judgment-based detection (rule-of-three stacking, multi-cluster topic detection). Stays as agent prose work.
- Write-time integration of humanizer into the draft pipeline (tracked separately as `P-draft-writing-not-humanized`).
- Project-specific brand voice rules belong in consumer brand files, not the framework.

## Deliverables

1. New deterministic validator at `.claude/skills/_shared/libraries/humanizer-validator/` (or equivalent shared path) — script(s), rule modules, fixture corpus, and a skill-local verifier.
2. New peer skill (working name `test-content-quality`, final name decided in synthesis) under `.claude/skills/<name>/` with `SKILL.md`, the `phases/whole-skill-*` and `validation/*` subroutines required to wrap the validator across every deliverable, plus the standard kit, fixtures, and verifier scripts.
3. Blueprint updates in every blueprint under `.claude/workspaces/*/blueprints/` that contains a `write-content` writing phase. The new peer phase is wired in immediately after `content-writing-execution` and after the existing `content-writing-verify` IA coverage check, and before the next downstream phase (typically `design-system`).
4. `write-content/SKILL.md` validation contract block updated to bind the new validator path, the new phase, and the safe-skip marker syntax. Soft references replaced with explicit binding.
5. `.claude/docs/reference-index.md` updated to register the new validator library, the new peer skill, and any new shared report contract under their canonical sections.
6. Fixture-based tests under the validator's `kit/fixtures/` directory covering every rule's known-pass and known-fail samples, plus tests for the safe-skip marker and empty-reason failure.
7. Operator-facing failure report shape documentation (in the new skill's `SKILL.md`, kit, or a shared report contract) so consumers can rely on the JSON/YAML schema.

## Inputs Reviewed

- `issues/P-draft-missing-quality-phase.md` (portable seed report; content reproduced and refined throughout this brief).
- `issues/P-draft-writing-not-humanized.md` (sibling complementary seed; this brief preserves the boundary between the two).
- `.claude/docs/reference-index.md` (framework lookup map).
- `.claude/workflow/skill-shape-contract.md` (durable contract for SKILL.md, subroutines, blueprint `subroutines:`, handoff JSON dispatch).
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` (runbook for one-execution mini-blueprint plans; clarifies why the operator workaround works today but is not in the durable phase sequence).
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (the 11-row rule index with pass-1 vs pass-2 binding, `hard-fail` / `density-capped` / `advisory` severities, calibration state).
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` (mirrored v2.5.1 humanizer methodology; 29 prose patterns).
- `.claude/skills/write-content/SKILL.md` (current validation contract surface; no humanizer binding).
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` (current prose-only paragraph rules and structured `PASS|FAIL` report shape).
- `.claude/skills/write-content/subroutines/units/service-page.md` (representative unit subroutine; Step 8a paragraph-validation invocation pattern).
- `.claude/skills/test-verify/SKILL.md` and `subroutines/verify/content-writing-coverage.md` (existing IA-coverage verifier confirms the writer-phase verification slot already exists and is too narrow to catch humanizer/paragraph regressions).
- `.claude/workspaces/website/blueprints/local-business-website.md` (representative blueprint phase sequence — Phase 7 `content-writing-verify` sits right where the new peer phase belongs).

## Findings

1. **`write-content` produces ship-quality SEO copy and AI-tells-dense prose simultaneously, and the framework can certify it complete.** The writer agent runs under `libraries/seo-conversion-blueprint.md` (12 SEO principles) and `subroutines/structure/paragraph-validation.md` (paragraph rules). The SEO blueprint is bound to the draft step; paragraph-validation is invoked at Step 8a as a self-restructuring pass. Neither the writer agent nor any downstream phase is required to invoke the humanizer-contract library against produced content. The closest existing verifier — `test-verify/subroutines/verify/content-writing-coverage.md` — only checks that every IA-required section is present and non-placeholder. Humanizer violations and paragraph-structure failures fall through every existing gate.

2. **The relevant blueprint slot already exists but is misnamed for what the writer needs.** In `local-business-website.md` (and peer blueprints), Phase 7 is `content-writing-verify` — `test-verify` with the `verify/content-writing-coverage` subroutine. That phase sits exactly where the new peer phase belongs. The seed report rejects "make this a `test-verify` subroutine" as a violation of operator intent; the seed wants a clean peer phase with its own identity in the blueprint sequence, log directory, and checkpoint flow. So the durable shape is: keep `content-writing-verify` as the IA-coverage verifier, and insert a new peer phase (e.g., `content-quality-check`) immediately after it and before `design-system`. The two verification slots become complementary, not overlapping: one verifies IA coverage; the other verifies humanizer-contract and paragraph-structure conformance.

3. **`humanizer-contract` already publishes a machine-readable rule index that maps almost one-to-one onto the deterministic checker the seed describes.** `INDEX.md` lists 11 rules with `binds_to_pass: 1` for the 9 deterministic rules (chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells), `binds_to_pass: 2` for the 2 advisory rules (filler-substitutions, voice-and-rhythm), and a severity contract that splits `hard-fail` (block on any match) from `density-capped` (block only when calibrated threshold exceeded) from `advisory` (never blocks). The deterministic validator should target the 9 pass-1 rules plus the existing paragraph-structure rule, and treat advisory rules as out-of-scope for this issue.

4. **Several humanizer-contract rules carry `threshold.state: requires-calibration`.** Em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, and formatting-tells all currently have unresolved numeric thresholds (the contract's own `## Severity contract` notes a `caveat` and a downstream calibration issue [13]). The new validator must not invent calibration values. It should consume thresholds from the rule files' own frontmatter and emit findings whose blocking behavior follows the contract: `hard-fail` rules block on any match; `density-capped` rules block when the calibrated threshold is exceeded; uncalibrated rules emit as evidence with `references_caveat: true` and do not block until [13] lands. The seed report says "Don't change humanizer-contract or paragraph-validation rule definitions" — so threshold values stay where they live today.

5. **`paragraph-validation` already returns a structured shape.** The existing subroutine returns `validation_result: PASS | FAIL` with an `issues[]` array carrying type, location, word counts, and a recommended fix. The new validator can adopt the same `issues[]` shape for paragraph-structure findings and union it with humanizer-contract findings into one file-grouped report, so the operator sees one consistent failure surface across both rule families.

6. **The framework already has the shape pattern this skill needs.** `test-audit-pbn-network/` and `test-audit-deliverable/` are existing `test-*` skills that wrap deterministic checks across many artifacts, emit file-grouped reports, halt-with-rename on failure, and surface as `test:*` framework scripts. The new skill should follow that pattern (peer skill in `.claude/skills/`, partitioned subroutines, fixture-driven acceptance harness, surfaced as `test:content-quality` or equivalent) rather than inventing a new abstraction shape.

7. **The validator should live under `_shared/libraries/` because two consumers will use it.** The new peer skill is the primary caller, but `write-content` may eventually re-invoke it during the draft step under sibling issue `P-draft-writing-not-humanized`. Placing the validator under `_shared/libraries/humanizer-validator/` (or `_shared/libraries/content-quality-validator/`) keeps it portable across both call sites without forcing the writer skill to depend on the new test skill, which would invert the dependency direction.

## Decision Framing

The synthesis pass weighs the consultant positions through these decision forks. Each fork is open until both consultants have written substantive independent positions plus rebuttal addendums.

- **Fork A — New peer skill name.** Working candidates: `test-content-quality`, `test-quality-check`, `test-humanizer-paragraph`. The seed says "framework engineer's call." The synthesis picks one and locks it.
- **Fork B — Validator path.** Working candidates: `_shared/libraries/humanizer-validator/` (humanizer-only naming, paragraph rule lives as a bolt-on), `_shared/libraries/content-quality-validator/` (joint humanizer + paragraph naming), or split into two siblings (`humanizer-validator/` + `paragraph-validator/`) with the new skill composing both. The synthesis weighs single-validator-one-report vs two-validator-cleaner-separation.
- **Fork C — Validator implementation language.** TypeScript (matches `.claude/hooks/`, `.claude/skills/*/scripts/`, and the `bun run` framework verification surface) or pure regex-driven YAML rule pack consumed by a TypeScript runner. The synthesis picks one. Python is rejected — the framework uses Bun/TypeScript throughout.
- **Fork D — Rule scope.** The 9 pass-1 humanizer rules plus the paragraph-structure rule from existing `paragraph-validation.md` is the conservative scope. Adding `filler-substitutions` (an advisory pass-2 rule) as a non-blocking report-only finding could increase signal without changing the blocking surface. The synthesis decides whether advisory rules surface at all in this phase.
- **Fork E — How to handle uncalibrated `density-capped` rules.** Default to caveat-referenced non-blocking until calibration ships, default to blocking on any match using a placeholder threshold, or refuse to run uncalibrated rules at all. The contract's own `## Cumulative-signals caveat` argues for the first option.
- **Fork F — Blueprint update mechanics.** Hand-edit every blueprint, or add a shared `phases/content-quality-check.yaml` fragment that blueprints reference. The framework currently hand-edits per blueprint — that's the existing pattern. The synthesis weighs durability vs immediate cost.
- **Fork G — Where the operator failure report lives on disk.** The new skill's `outputs.deliverable_dir` under `.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/` is the natural location, matching every other `test-*` skill. The synthesis confirms.
- **Fork H — How the operator approves overrides.** Inline safe-skip markers in the markdown handle per-violation overrides. Phase-level accept-all-and-advance is the bulk override and must be logged in the checkpoint approval block. The synthesis confirms both routes.
- **Fork I — Empty safe-skip behavior.** The seed says empty reasons must fail. The validator must reject `<!-- pv-skip: -->` and `<!-- pv-skip:  -->` with a structured error citing the offending line.

## Detailed Checklist

### Validator library

- [ ] Create `.claude/skills/_shared/libraries/<validator-name>/` with `SKILL.md` shape consistent with other `_shared/libraries/*` (mirrored or framework-owned), a kit (rule definitions, fixtures), and an `INDEX.md` mapping rule ids to file paths.
- [ ] Implement deterministic checks for the 9 humanizer-contract pass-1 rules (chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells). Pull regexes/word lists from the existing `humanizer-contract/rules/*` files where possible to avoid drift.
- [ ] Implement the paragraph-structure rule (≤45 words per paragraph, no paragraph with two or more long sentences ≥21 words, plus the existing additional rules from `subroutines/structure/paragraph-validation.md` that are expressible as counts).
- [ ] Honor `<!-- pv-skip: <reason> -->` markers immediately above a paragraph. Skip the next paragraph and record `{ line, reason }` in `skipped[]`. Empty reasons fail with a structured error citing the line.
- [ ] Parse the markdown body between YAML frontmatter and `<!-- METADATA -->` only (existing `write-content` deliverable shape).
- [ ] Emit `{ result, file, violations: [{ line, paragraph_excerpt, rule, evidence }], skipped: [{ line, reason }] }` per the seed. Sort `violations[]` by line ascending. Truncate `paragraph_excerpt` at ~12 words.
- [ ] Exit code 0 for PASS, non-zero for FAIL. The non-zero code distinguishes `rule_violation` (1) from `usage_error` / `parse_error` / `empty_skip_reason` (≥2) so the new skill can route halts deterministically.
- [ ] Add `--format json|yaml` and `--rules <list>` flags so callers can scope per-rule runs and per-format output.
- [ ] Build fixture corpus under `kit/fixtures/` with `known-pass/` and `known-fail/` markdown samples per rule, plus a `safe-skip/` directory covering valid skip, empty reason, and skip-without-following-paragraph.
- [ ] Build a fixture verifier (e.g., `scripts/verify-validator-fixtures.ts`) wired into `framework:verify` so future changes cannot regress fixture verdicts silently.

### New peer skill

- [ ] Create `.claude/skills/<skill-name>/SKILL.md` following `skill-shape-contract.md`: framework-owned, `disable-model-invocation: true`, `context: fork`, `allowed-tools` limited to deterministic reads/writes, no `Agent`/`Task` spawning. Mirror the dispatch + local-planning shape used by `test-verify` and `test-audit-deliverable`.
- [ ] Define `subroutines/phases/whole-skill-default.md` so the local-planning path runs the whole-skill route when targets are omitted.
- [ ] Define `subroutines/validation/run-content-quality.md` as the partitioned subroutine that wraps the validator across every produced page, aggregates results, and writes the operator failure report.
- [ ] Define handoff inputs: `phase_handoff_path` (the writer phase handoff), `deliverable_dir` (the writer's output directory), optional `rules` (a subset of rule ids), optional `accept_all_and_advance` (operator-set bulk override flag, captured into the checkpoint approval block).
- [ ] Define handoff outputs: `log_path`, `deliverable_dir` (`.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/`), `report_path` (the aggregated file-grouped report).
- [ ] Produce the aggregated operator failure report: file-grouped, sorted by file path then line, with summary block at top (total files, files with violations, total violations, violations by rule, total skipped paragraphs).
- [ ] Halt with structured halt codes: `MISSING_INPUT`, `INVALID_HANDOFF`, `EMPTY_SKIP_REASON`, `VALIDATOR_RUNTIME_FAIL`. Failed runs quarantine to `08-content-quality.failed.<ISO>/` if peers do; otherwise rename per the new skill's own halt-rename primitive consistent with neighbouring skills.
- [ ] Wire the skill into the `framework:verify` surface (e.g., `test:content-quality`) so its fixture suite runs in CI.
- [ ] Define the no-automatic-write-back contract in `SKILL.md`: failures route through `targeted/apply-change` handoffs to `write-content`. The validator and the new skill never edit deliverable files.

### Blueprint updates

- [ ] Identify every blueprint under `.claude/workspaces/*/blueprints/*.md` whose phase sequence includes `write-content` (`content-writing-execution`). Confirmed candidates: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, and any `landing-pages` or `pitch` blueprints that drive `write-content` (or any future writing skill) — verify exhaustively during implementation, not now.
- [ ] In each blueprint, insert a new phase entry immediately after the existing `content-writing-verify` and immediately before the next downstream phase (typically `design-system`). The new entry has its own `name:`, `skill:` set to the new skill name, its own `checkpoint: true`, and explicit `subroutines:` selecting the wrapper subroutine.
- [ ] Update the blueprint's `### Phase Index` table, ASCII workflow diagram, "User Checkpoints" list, and skill assignments table to include the new peer phase. Preserve existing numbering style; do not renumber unrelated phases unless the blueprint requires it.
- [ ] Document the new wire-up pattern in `.claude/workflow/patterns.md` (or the equivalent shared-pattern doc) so any future blueprint that uses `write-content` inherits the convention.

### `write-content` SKILL.md binding

- [ ] Replace soft references to `paragraph-validation` and humanizer-contract with an explicit "## Validation Contract" block in `write-content/SKILL.md` that names the new validator path, the new peer phase name, the safe-skip marker syntax, and the failure routing through `targeted/apply-change`.
- [ ] Do not alter the existing draft step or unit subroutines under this issue. (Sibling issue `P-draft-writing-not-humanized` owns draft-step changes.)

### Reference index

- [ ] Register the new validator library in `.claude/docs/reference-index.md` under `## Shared` with a one-line purpose and the related-docs column citing the new peer skill and `humanizer-contract`.
- [ ] Register the new peer skill in `.claude/docs/reference-index.md` under `## Skills` with a one-line purpose and the related-docs column citing the validator library and `.claude/docs/validation.md`.
- [ ] If a new shared report contract or schema is introduced, register it under `## Shared` or `## Schemas` as appropriate.

### Verification

- [ ] Fixture-driven acceptance harness covers every rule's known-pass and known-fail sample, plus the safe-skip edge cases.
- [ ] One end-to-end fixture exercises the full skill (handoff in, validator run, aggregated report out) against a representative multi-file writer deliverable.
- [ ] `framework:verify` (`bun run framework:verify` or equivalent) exits 0 with the new skill and validator wired in.
- [ ] A representative blueprint dry-run confirms the new phase parses, dispatches, halts on synthetic failure, and resumes on operator override.

## Acceptance Criteria

1. **Validator exists, deterministic.** Stable framework path under `_shared/libraries/`. Structured JSON/YAML output with `file:line`, paragraph excerpts (~12-word truncation), rule names, and a `skipped[]` array. Exit code reflects PASS/FAIL. Fixture tests cover every rule's pass and fail samples plus safe-skip edge cases. No LLM judgment anywhere in the validator path.
2. **New dedicated peer skill exists.** Owns its own `SKILL.md`, partitioned subroutines, kit, and fixture suite. Wraps the validator across every produced page. Produces an aggregated operator failure report. Lives in its own blueprint phase slot with `checkpoint: true`.
3. **All existing blueprints updated.** Every blueprint that currently dispatches `write-content` has the new peer phase wired in immediately after `content-writing-verify` and before the next downstream phase. Each blueprint's phase index, workflow diagram, and checkpoints list reflect the addition.
4. **Safe-skip honored.** `<!-- pv-skip: <reason> -->` immediately above a paragraph skips that paragraph and records the reason in `skipped[]`. Empty reasons fail with a structured halt. Markers persist across runs.
5. **Failure report shape stable.** File-grouped, sorted by file path then line, paragraph-excerpted, rule-named. Summary block at top includes total files, files with violations, total violations, violations by rule, total skipped paragraphs.
6. **Phase blocks on FAIL.** Orchestrator stops at the new phase's checkpoint. Operator decides per-violation (inline safe-skip) or in bulk (accept-all-and-advance, logged in the checkpoint approval block).
7. **No automatic write-back.** Validator never edits deliverables. Fixes route through `targeted/apply-change` handoffs to `write-content`.
8. **SKILL.md binding.** `write-content/SKILL.md` has an explicit Validation Contract block referencing the validator path, the new phase, and the safe-skip syntax.
9. **No prose-only enforcement is load-bearing.** Existing Step 8a paragraph-validation guidance may remain as agent-side prose. No production-blocking rule may rely solely on prose. Every blocking rule has a deterministic checker behind it.
10. **Reference index synchronized.** `.claude/docs/reference-index.md` registers the new validator, the new skill, and any new shared contract.

## Done Means

The framework can re-run the seeding consumer's `write-content` execution against the same inputs, the new peer phase runs after writing completes, the file-grouped failure report surfaces every humanizer-contract pass-1 violation and every paragraph-structure violation, the operator decides per-violation through inline safe-skip markers or accepts in bulk through a logged override, and downstream phases do not advance until the operator has resolved the gate. Without the operator's explicit go-ahead, ship-quality artifacts no longer leak humanizer-contract violations behind all-green logs.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md` — current writer skill whose validation contract is too narrow.
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` — current prose paragraph rules; source for the structured `PASS|FAIL` report shape the new validator's paragraph rule should preserve.
- `.claude/skills/write-content/subroutines/units/service-page.md` — representative unit subroutine; Step 8a is the current self-restructure-not-self-check pattern this issue removes from the blocking surface.
- `.claude/skills/test-verify/SKILL.md` — peer skill shape for handoff-driven verification; explicitly NOT extended as a subroutine slot.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — confirms IA-coverage is the only check the existing writer-phase verifier performs.
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` — mirrored v2.5.1 humanizer methodology; the rule source for the new validator.
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` — machine-readable rule index that the new validator should consume to avoid hand-duplicating rule ids and severities.
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` — the canonical thin wrapper the new phase's fixes route through.
- `.claude/skills/test-audit-pbn-network/` and `.claude/skills/test-audit-deliverable/` — peer `test-*` skills whose shape (partitioned subroutines, fixture harness, file-grouped reports, halt-with-rename) the new skill should follow.

### Documentation

- `.claude/docs/reference-index.md` — required update surface; new validator and new skill must register here.
- `.claude/docs/framework-overview.md` — vocabulary anchor for "skill", "subroutine", "phase", "handoff", "checkpoint", "deterministic verification".
- `.claude/docs/llm-context.md` — vocabulary anchor used to resolve issue language against framework terms.
- `.claude/docs/phase-lifecycle.md` — phase shape and transitions the new peer phase must conform to.
- `.claude/docs/validation.md` — hook and enforcement-layer context the new validator should slot into.

### Workflow

- `.claude/workflow/orchestrator.md` — dispatch and handoff authority surface.
- `.claude/workflow/skill-shape-contract.md` — the new peer skill's SKILL.md and subroutine shape must conform to this contract.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — clarifies why the operator's current `admin-design-mini-blueprint` workaround is a one-execution escape hatch, not a durable phase.
- `.claude/workflow/patterns.md` — natural home for the new blueprint wire-up pattern so future blueprints inherit it.

### Principles

- `.claude/skills/_principles/principles-test.md` — testing/audit/verification standards the new peer skill must meet.
- `.claude/skills/_principles/principles-write.md` — writing-content standards; cross-references humanizer-contract.

### Root Artifacts

- `package.json` — wire the new validator and skill's fixture verifier into `framework:verify` and a `test:content-quality` (or chosen name) script.

## Doc/Code Tensions

- **`_shared/libraries/humanizer-contract/INDEX.md` declares `binds_to_pass: 1` for nine rules with a deterministic pass-1 contract, but no caller in the framework actually runs pass-1 against `write-content` output today.** The contract names the binding; the call site does not exist. This issue creates the call site. The resolution is to make the new validator consume `INDEX.md` so the framework's own published rule index becomes the source of truth.
- **`subroutines/structure/paragraph-validation.md` returns a `validation_result: PASS | FAIL` shape but no caller surfaces or persists that result.** The shape is documented; the persistence path is not. This issue makes the persistence path real via the new peer skill's report. The resolution is to adopt the existing shape for paragraph-structure findings and union it with humanizer-contract findings into one consistent report.
- **`write-content/subroutines/units/*.md` Step 8a calls paragraph-validation a "restructuring pass, not a self-check."** The doc explicitly says it does not block. This issue does not change Step 8a; instead, it adds a blocking deterministic check at phase boundary. The resolution is for `write-content/SKILL.md`'s new Validation Contract block to make the boundary explicit: agent-side restructuring inside the writer, deterministic verification at the phase boundary.
- **Several `density-capped` humanizer rules carry `threshold.state: requires-calibration`.** The contract documents calibration as pending. This issue must not invent threshold values; it should honor the contract's calibration state and route uncalibrated rules through the `references_caveat: true` non-blocking path until [13] lands.

## Addendum Log

- Imported portable seed report `issues/P-draft-missing-quality-phase.md` as the initial draft. Translated the report's "User Intent Snapshot", "Observed Symptom", "Expected Behavior", "Violated Framework Intent", "Broken Systemic Contract", "Recommended Direction", "Acceptance Criteria", "Constraints And Exclusions", and "Sanitized Evidence Summary" sections into the canonical planning brief structure. Source artifact recorded under "## Inputs Reviewed".
