# Planning Plan: missing-quality-phase

## User Intent Snapshot

**Requested change:** Add a dedicated framework quality-check phase that runs immediately after `write-content` finishes and before any downstream phase. The phase must run a deterministic validator over every produced page deliverable, surface a file-grouped failure report, and present its own operator checkpoint so humanizer-contract and paragraph-structure violations cannot ship behind all-green logs.

**Outcome sought:** Every existing blueprint that dispatches `write-content` wires the new quality-check phase in immediately after content writing and before the next downstream phase. The phase is a peer phase with its own name, log directory, deliverable folder, and checkpoint gate — not a subroutine inside `test-verify`. Humanizer-contract pass-1 rules with calibrated thresholds plus the paragraph-structure rule (≤45 words per paragraph; no paragraph with two or more long sentences ≥21 words) become production-blocking via a deterministic checker rather than agent prose. Inline safe-skip markers (`<!-- pv-skip: <reason> -->`) keep the operator in control per-violation. Bulk override happens at the checkpoint approval surface, not via skill input. Fixes route through `targeted/apply-change`; the validator never writes back to deliverables.

**Why this matters now:** A real consumer ran `write-content` in batch execution mode. Every per-batch log reported PASS. An operator-discretionary audit on a 9-file sample found pervasive em-dash, AI-vocabulary, copula-avoidance, rule-of-three, significance-inflation, signposting, and sycophantic-tone violations, plus paragraph-structure failures on 7 of 9 files (47–90 words with two or more long sentences). Recovery required two full multi-batch passes — the original writer phase and an operator-injected `admin-design-mini-blueprint` humanize pass. Without that operator intervention, all violations would have shipped. The framework documents both `_shared/libraries/humanizer-contract/` (29 anti-patterns at v2.5.1) and `write-content/subroutines/structure/paragraph-validation.md` (structured `PASS|FAIL` shape), but no blueprint phase invokes either against produced content. The fix lives entirely in framework files; the existing `admin-design-mini-blueprint` mechanism is a workaround, not a fix.

**Constraints and exclusions:**
- New peer phase with its own identity. Not a `test-verify` subroutine.
- No posttool hook on writer deliverables.
- No manifest schema hard-fail on missing validation fields.
- No LLM-judgment in the validator. Counts and regex only.
- Operator always has a per-violation override via `<!-- pv-skip: <reason> -->`.
- Empty safe-skip reasons must fail. No length or placeholder heuristics in v1.
- Do not change humanizer-contract or paragraph-validation rule definitions. No frontmatter additions to `humanizer-contract/rules/*.md`; the validator owns adapter files.
- No automatic write-back from the validator; fixes route through `_shared/subroutines/targeted/apply-change.md`.
- `accept_all_and_advance` is not a skill handoff input. Operator bulk override lives at the checkpoint approval surface, recorded in checkpoint state and the orchestrator log.
- Blueprint scope limited to the three live website blueprints that currently dispatch `write-content`. Future writing-skill blueprints inherit the convention via `.claude/workflow/patterns.md`.
- Semantic-judgment patterns (rule-of-three stacking, multi-cluster topic detection) remain agent-driven; out of scope for the deterministic checker.
- Pass-2 advisory humanizer rules (`filler-substitutions`, `voice-and-rhythm`) deferred to a follow-up issue once the v1 blocking surface is stable.
- Sibling concern `P-draft-writing-not-humanized` (binding humanizer-contract into `write-content`'s draft step) is complementary, not a substitute. This issue makes the catch-net exist; the sibling reduces what the catch-net needs to catch.

**Decision trigger:** Planning synthesis is approved once the operator accepts the merged plan.

## Scope

In scope (v1):
1. A deterministic validator under `.claude/skills/_shared/libraries/humanizer-validator/` whose durable doc surface (`SKILL.md`, `INDEX.md`) leads with the heading "Humanizer + Paragraph Structure Validator" and whose `INDEX.md` lists `humanizer` and `paragraph-structure` as peer rule families. Validates humanizer-contract pass-1 rules with calibrated thresholds plus the paragraph-structure rule, with structured JSON/YAML output and a PASS/FAIL exit code.
2. A new dedicated peer skill `test-content-quality` at `.claude/skills/test-content-quality/` that wraps the validator, iterates every produced page, aggregates results, and produces an operator checkpoint.
3. Updates to the three live website blueprints that currently dispatch `write-content`: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`. Each blueprint gets the new `content-quality-check` phase inserted immediately after `content-writing-verify` and immediately before `design-system`. In the same commit, `content-writing-execution: checkpoint: false` so the single operator review moment lives at the new phase.
4. An inline safe-skip marker `<!-- pv-skip: <reason> -->` honored by the validator. Empty reasons fail. No minimum-length or placeholder-pattern heuristics in v1.
5. A file-grouped, line-numbered, paragraph-excerpted, rule-named operator failure report, sorted by file path then line, with a summary block at top.
6. `write-content/SKILL.md` validation contract block bound to the validator path, the new phase name, the safe-skip marker syntax, and the `targeted/apply-change` repair route.
7. `.claude/docs/reference-index.md` entries for the new validator library, the new skill, and any new shared report contract.
8. `.claude/workflow/patterns.md` adds a "Writing Quality Check" section documenting the durable wire-up so future writing-skill blueprints inherit the convention without reinventing it.

Out of scope (deferred or rejected):
- Pass-2 advisory humanizer rules (`filler-substitutions`, `voice-and-rhythm`). Deferred to a follow-up issue once the blocking surface is stable. The validator's rule registry shape leaves room for advisory entries; no registry redesign is needed when the follow-up lands.
- Frontmatter additions to `humanizer-contract/rules/*.md`. The validator owns adapter files at `kit/rules/<rule-id>.yaml` that cite the corresponding contract file. A drift verifier confirms every validator adapter points at a known rule id.
- Minimum-length or placeholder-pattern heuristics for safe-skip reasons. v1 enforces only the user's hard requirement that empty reasons fail. Follow-up hardening is possible if abuse appears.
- `accept_all_and_advance` as a skill handoff input. Operator override lives only at the checkpoint approval surface.
- Blueprint edits to landing-page or pitch blueprints that dispatch `write-draft-landing-copy` or `write-draft-pitch-copy`. A separate issue can extend the pattern once the user authorizes that expansion. The `patterns.md` entry teaches the convention so the extension is mechanical.
- Posttool hook firing on every `Write`/`Edit` to writer deliverables (rejected as too rigid).
- Manifest schema hard-fail on missing validation field (rejected as too rigid).
- Changes to humanizer-contract or paragraph-validation rule definitions.
- LLM-judgment-based detection (rule-of-three stacking, multi-cluster topic detection). Stays as agent prose work.
- Write-time integration of humanizer into the draft pipeline (tracked separately as `P-draft-writing-not-humanized`).
- Project-specific brand voice rules belong in consumer brand files, not the framework.

## Deliverables

1. **Validator library at `.claude/skills/_shared/libraries/humanizer-validator/`:**
   - `SKILL.md` and `INDEX.md` leading with the heading "Humanizer + Paragraph Structure Validator". `INDEX.md` lists `humanizer` and `paragraph-structure` as peer rule families.
   - `scripts/run-validator.ts` — TypeScript runner consuming Bun.
   - `kit/rules/<rule-id>.yaml` adapter files for the 9 pass-1 humanizer rules with calibrated thresholds, plus the paragraph-structure rule. Adapter cites the corresponding `humanizer-contract/rules/<rule-id>.md` rule file; no frontmatter edits to the contract.
   - `kit/fixtures/{known-pass,known-fail,safe-skip}/<rule-id>/` corpus.
   - `scripts/verify-validator-fixtures.ts` — fixture verdict verifier.
   - `scripts/verify-rule-consistency.ts` — drift verifier that fails when an `INDEX.md` row in `humanizer-contract/` contradicts the corresponding rule-file frontmatter, and when a validator adapter points at an unknown rule id.

2. **New peer skill at `.claude/skills/test-content-quality/`:**
   - `SKILL.md` per `.claude/workflow/skill-shape-contract.md`: framework-owned, `disable-model-invocation: true`, `context: fork`, `allowed-tools: [Read, Glob, Grep, Bash]`. Shape mirrors `test-verify` and `test-audit-deliverable`.
   - `subroutines/validation/run-content-quality.md` — partitioned subroutine that wraps the validator across every produced page, aggregates results, and writes the operator failure report.
   - `subroutines/phases/whole-skill-default.md` — local-planning route when `handoff.subroutines` is omitted.
   - Handoff inputs: `phase_handoff_path` (required), `deliverable_dir` (required), `rules` (optional subset of rule ids).
   - Handoff outputs: `log_path`, `deliverable_dir` (`.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/`), `report_path` (the aggregated file-grouped report).
   - Halt codes: `MISSING_INPUT`, `INVALID_HANDOFF`, `EMPTY_SKIP_REASON`, `VALIDATOR_RUNTIME_FAIL`. Failed runs quarantine to `08-content-quality.failed.<ISO>/` consistent with peer test-skill conventions.
   - No automatic write-back. Fixes route through `_shared/subroutines/targeted/apply-change.md` handoffs to `write-content`.
   - Wired into `framework:verify` as `bun run test:content-quality`.

3. **Blueprint updates to the three live `write-content` blueprints:**
   - `.claude/workspaces/website/blueprints/local-business-website.md`
   - `.claude/workspaces/website/blueprints/national-brand-website.md`
   - `.claude/workspaces/website/blueprints/ecommerce-website.md`

   In each blueprint:
   - Insert new phase entry `content-quality-check` immediately after `content-writing-verify` and immediately before `design-system`. `checkpoint: true`. `subroutines: [validation/run-content-quality]`.
   - Flip `content-writing-execution: checkpoint: false` in the same commit so exactly one operator review moment exists between content writing and the next downstream phase.
   - Update the `### Phase Index` table, ASCII workflow diagram, "User Checkpoints" list, and "Skill Assignments" table to register the new phase.

4. **`write-content/SKILL.md` validation contract binding:**
   - Add a "## Validation Contract" block naming the validator path, the new peer phase name, the safe-skip marker syntax (`<!-- pv-skip: <reason> -->`), the empty-reason-fails rule, and the routing of fixes through `_shared/subroutines/targeted/apply-change.md`.
   - Do not alter the existing Step 8a paragraph-validation invocation. (Sibling issue `P-draft-writing-not-humanized` owns draft-step changes.)

5. **`.claude/docs/reference-index.md` updates:**
   - Register `.claude/skills/_shared/libraries/humanizer-validator/` under `## Shared` with the durable doc heading "Humanizer + Paragraph Structure Validator" and related-docs citations to `test-content-quality`, `humanizer-contract`, and `.claude/docs/validation.md`.
   - Register `.claude/skills/test-content-quality/` under `## Skills` with related-docs citations to `humanizer-validator`, `humanizer-contract`, and `.claude/docs/validation.md`.

6. **`.claude/workflow/patterns.md` updates:**
   - Add a "Writing Quality Check" section describing the durable wire-up: every blueprint that dispatches a writing skill includes a `content-quality-check` phase immediately after the writer's IA-coverage verify slot and immediately before the next downstream phase, with `checkpoint: true` on the quality check and `checkpoint: false` on the writer execution phase.

7. **Fixture-based tests** under the validator's `kit/fixtures/` directory covering every blocking rule's known-pass and known-fail samples, plus tests for safe-skip (valid skip, empty reason, skip-without-following-paragraph) and metadata-boundary exclusion.

## Inputs Reviewed

- `issues/P-draft-missing-quality-phase.md` (portable seed report; content reproduced and refined throughout this brief).
- `issues/P-draft-writing-not-humanized.md` (sibling complementary seed; this brief preserves the boundary between the two).
- `.claude/docs/reference-index.md` (framework lookup map).
- `.claude/workflow/skill-shape-contract.md` (durable contract for SKILL.md, subroutines, blueprint `subroutines:`, handoff JSON dispatch).
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` (runbook for one-execution mini-blueprint plans; clarifies why the operator workaround works today but is not in the durable phase sequence).
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` (the 11-row rule index with pass-1 vs pass-2 binding, `hard-fail` / `density-capped` / `advisory` severities, calibration state).
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` (mirrored v2.5.1 humanizer methodology; 29 prose patterns).
- `.claude/skills/_shared/libraries/humanizer-contract/rules/*.md` (individual rule files; threshold authority).
- `.claude/skills/write-content/SKILL.md` (current validation contract surface; no humanizer binding).
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` (current prose-only paragraph rules and structured `PASS|FAIL` report shape).
- `.claude/skills/write-content/subroutines/units/service-page.md` (representative unit subroutine; Step 8a paragraph-validation invocation pattern).
- `.claude/skills/test-verify/SKILL.md` and `subroutines/verify/content-writing-coverage.md` (existing IA-coverage verifier confirms the writer-phase verification slot already exists and is too narrow to catch humanizer/paragraph regressions).
- `.claude/workspaces/website/blueprints/local-business-website.md` (representative blueprint phase sequence — Phase 7 `content-writing-verify` sits right where the new peer phase belongs).

## Inherited Agreements

The synthesis records the points where both consultants converged so the implementation phase inherits them as fixed.

- Skill name: `test-content-quality`.
- Validator runtime: TypeScript run by Bun, mirroring `.claude/hooks/scripts/scan-skill-shape.ts` and `test-*` skill `scripts/verify-*.ts` patterns.
- Validator scope: regex/count checks only. No LLM judgment.
- Validator behavior: parses the markdown body between YAML frontmatter and `<!-- METADATA -->` only. Splits paragraphs on blank lines. Tokenizes sentences on terminal punctuation outside code fences. Treats list items as single-sentence paragraphs.
- Threshold authority: individual rule-file frontmatter under `humanizer-contract/rules/*.md` is the source of truth. `INDEX.md` is inventory and routing metadata. The drift verifier closes the loop.
- Safe-skip: `<!-- pv-skip: <reason> -->` immediately above a paragraph skips that paragraph and records `{ line, reason }` in `skipped[]`. Empty reasons (after trim) fail with a structured error citing the offending line.
- No automatic write-back. Fixes route through `_shared/subroutines/targeted/apply-change.md`.
- Report location: `.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/`.
- Blueprint scope: the three live website blueprints that currently dispatch `write-content`.
- `accept_all_and_advance` is not a skill handoff input. Operator bulk override lives only at the checkpoint approval surface.
- The new phase is a peer phase, not a `test-verify` subroutine. `test-verify` remains the IA-coverage verifier.

## Findings

1. **`write-content` produces ship-quality SEO copy and AI-tells-dense prose simultaneously, and the framework can certify it complete.** The writer agent runs under `libraries/seo-conversion-blueprint.md` (12 SEO principles) and `subroutines/structure/paragraph-validation.md` (paragraph rules). The SEO blueprint is bound to the draft step; paragraph-validation is invoked at Step 8a as a self-restructuring pass. Neither the writer agent nor any downstream phase is required to invoke the humanizer-contract library against produced content. The closest existing verifier — `test-verify/subroutines/verify/content-writing-coverage.md` — only checks that every IA-required section is present and non-placeholder. Humanizer violations and paragraph-structure failures fall through every existing gate.

2. **The relevant blueprint slot already exists but is misnamed for what the writer needs.** In `local-business-website.md` (and peer blueprints), Phase 7 is `content-writing-verify` — `test-verify` with the `verify/content-writing-coverage` subroutine. That phase sits exactly where the new peer phase belongs. The seed report rejects "make this a `test-verify` subroutine" as a violation of operator intent; the seed wants a clean peer phase with its own identity in the blueprint sequence, log directory, and checkpoint flow. So the durable shape is: keep `content-writing-verify` as the IA-coverage verifier, and insert a new peer phase (`content-quality-check`) immediately after it and before `design-system`. The two verification slots become complementary, not overlapping: one verifies IA coverage; the other verifies humanizer-contract and paragraph-structure conformance.

3. **`humanizer-contract` already publishes a machine-readable rule index that maps almost one-to-one onto the deterministic checker the seed describes.** `INDEX.md` lists 11 rules with `binds_to_pass: 1` for the 9 deterministic rules (chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells), `binds_to_pass: 2` for the 2 advisory rules (filler-substitutions, voice-and-rhythm), and a severity contract that splits `hard-fail` (block on any match) from `density-capped` (block only when calibrated threshold exceeded) from `advisory` (never blocks). The deterministic validator targets the 9 pass-1 rules plus the existing paragraph-structure rule. Advisory rules are deferred to a follow-up issue.

4. **The humanizer-contract threshold source needs an explicit authority rule.** The embedded YAML in `INDEX.md` still records the density-capped rules as `requires-calibration`, but the individual rule files now carry seeded thresholds for em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, and formatting-tells. The validator consumes thresholds from the individual rule files' frontmatter, uses `INDEX.md` as the rule inventory, and a drift verifier fails when the two surfaces drift. The seed report says "Don't change humanizer-contract or paragraph-validation rule definitions" — so threshold values stay where they live today, and the validator owns adapter files that cite the contract instead of editing it.

5. **`paragraph-validation` already returns a structured shape.** The existing subroutine returns `validation_result: PASS | FAIL` with an `issues[]` array carrying type, location, word counts, and a recommended fix. The new validator adopts the same `issues[]` shape for paragraph-structure findings and unions it with humanizer-contract findings into one file-grouped report.

6. **The framework already has the shape pattern this skill needs.** `test-audit-pbn-network/` and `test-audit-deliverable/` are existing `test-*` skills that wrap deterministic checks across many artifacts, emit file-grouped reports, halt-with-rename on failure, and surface as `test:*` framework scripts. The new skill follows that pattern (peer skill in `.claude/skills/`, partitioned subroutines, fixture-driven acceptance harness, surfaced as `test:content-quality`) rather than inventing a new abstraction shape.

7. **The validator lives under `_shared/libraries/` because two consumers will use it.** The new peer skill is the primary caller, but `write-content` may eventually re-invoke it during the draft step under sibling issue `P-draft-writing-not-humanized`. Placing the validator under `_shared/libraries/humanizer-validator/` keeps it portable across both call sites without forcing the writer skill to depend on the new test skill, which would invert the dependency direction.

8. **The current `content-writing-execution: checkpoint: true` predates this issue and is the only operator stop today.** The seed report's intent is for the new quality phase to own the operator review moment for the writer phase trio (execution → verify → quality-check). Leaving the execution phase as a checkpoint would create two back-to-back operator stops. The blueprint edits flip `content-writing-execution: checkpoint: false` in the same commit that inserts the new phase, so exactly one checkpoint exists between writing and the next downstream phase.

## Judge Synthesis

Both consultants converged on the durable shape: a new `test-content-quality` peer skill, a shared TypeScript/Bun validator under `_shared/libraries/`, hand-edited blueprint phase insertions, the `<!-- pv-skip: <reason> -->` semantics, parsing only the body between frontmatter and `<!-- METADATA -->`, and rejecting the `test-verify`-subroutine alternative. The synthesis below records how each remaining fork resolved.

### Fork 1 — Skill name
Resolved unanimously: `test-content-quality`. The `test-*` prefix means "deterministic verification" in framework vocabulary (`.claude/docs/framework-overview.md`). The name distinguishes the new skill from `test-verify` (IA coverage) and `test-audit-deliverable` (broad QA) without freezing it to today's rule set.

### Fork 2 — Library name
**Merged.** Library named `humanizer-validator`; durable doc surface (`SKILL.md`, `INDEX.md`) leads with the heading "Humanizer + Paragraph Structure Validator" and `INDEX.md` lists `humanizer` and `paragraph-structure` as peer rule families. Claude argued that the framework's `_shared/libraries/` convention names libraries after their primary contract source (the only existing precedent is `humanizer-contract` itself), and that a `content-quality-validator` name would render "content-quality" twice in the reference-index at two abstraction layers. Codex argued the gate is not humanizer-only and the operator's report header reads "Content Quality Report," so naming the library after the union is more honest. The merged path keeps Claude's filename convention and adopts Codex's substantive concern about paragraph-as-peer-rule visibility inside the durable docs.

### Fork 3 — Validator implementation language
Resolved unanimously: TypeScript run by Bun. The framework is a TypeScript/Bun shop end to end; `.claude/hooks/scripts/scan-skill-shape.ts` and every `test-*` skill's `scripts/verify-*.ts` use the same runtime, and `framework:verify` already runs Bun.

### Fork 4 — Rule scope
**Codex wins.** The 9 pass-1 humanizer rules with calibrated thresholds plus the paragraph-structure rule, all blocking. No pass-2 advisory rules in v1. Codex argued the seed report excludes "patterns that require semantic judgment" from the deterministic check, and `voice-and-rhythm` is explicitly heuristic. Surfacing advisory rules in v1 — even as report-only — risks operator habituation to a noisy bottom shelf next to the blocking surface. Claude conceded in Round 2 and the validator's rule registry shape leaves room for advisory entries so no second registry redesign is needed when the follow-up issue lands.

### Fork 5 — Threshold authority and uncalibrated rule handling
**Merged.** Individual rule-file frontmatter is the threshold source of truth; `INDEX.md` is inventory and routing metadata; the drift verifier fails when those surfaces disagree. Blocking-selected rules without a calibrated threshold cause the validator to refuse to start (config-error halt, exit code 2). Uncalibrated rules can only enter the pipeline as advisory; there is no third state where an uncalibrated rule both blocks and silently degrades. Codex caught a live Doc/Code Tension in the framework (rule frontmatter has seeded thresholds while `INDEX.md` still says `requires-calibration`); Claude conceded the framing and adopted Codex's authority rule. Halt-on-config-error follows the testing principle that findings must be specific and reproducible (`.claude/docs/validation.md`).

### Fork 6 — Blueprint update mechanics
**Merged.** Hand-edit each blueprint, plus add a "Writing Quality Check" section to `.claude/workflow/patterns.md`. Both consultants agreed on hand-editing; Claude added the pattern doc and Codex did not object. The framework already hand-edits blueprints (every existing `test-verify` phase was hand-added), and the pattern doc replaces tribal knowledge so the next person adding a writing-skill blueprint inherits the convention without inventing it.

### Fork 7 — Report location
Resolved unanimously: `.spec/workspaces/<name>/deliverables/testing/content-quality/<project>/`. Matches every other `test-*` skill's deliverable directory convention.

### Fork 8 — Operator override routes
**Codex wins.** Per-violation override via inline `<!-- pv-skip: <reason> -->` markers. Bulk override happens only at the checkpoint approval surface, recorded in checkpoint state and the orchestrator log. No `accept_all_and_advance` skill handoff input. Codex argued the validator should produce deterministic PASS/FAIL based on the rule set; bulk-accept authority belongs at the checkpoint, not inside the validator handoff. Claude conceded in Round 2; dropping `accept_all_and_advance` from the skill input contract avoids success-shaped output from a failed validator and matches the framework's checkpoint authority model (`.claude/docs/phase-lifecycle.md`).

### Fork 9 — Empty safe-skip behavior
**Codex wins on heuristics.** Fails with structured halt (exit code 2) citing the offending line. No minimum-length or placeholder-pattern heuristics in v1. Codex argued that adding length/pattern heuristics for "lazy" reasons exceeds the user's literal constraint that empty reasons fail. Claude conceded in Round 2; if abuse emerges in operation, a follow-up hardening issue with fixtures can add length or placeholder advisory.

### Fork 10 — Checkpoint duplication
**Merged.** Blueprint edits flip `content-writing-execution: checkpoint: false` in the same commit that inserts `content-quality-check: checkpoint: true`. Codex flagged this as a concrete defect: existing website blueprints mark `content-writing-execution` as `checkpoint: true`, while `content-writing-verify` is `checkpoint: false`, so adding `content-quality-check: checkpoint: true` without flipping the execution phase would create two back-to-back operator stops. Claude adopted Codex's concern and proposed the one-line flip per blueprint. The operator's eyes land where the deterministic report lives, not before (`.claude/docs/phase-lifecycle.md`).

### Fork 11 — Blueprint scope
**Codex wins.** Three live website blueprints only: `local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`. Codex argued the seed report's language is literal ("every blueprint with a `write-content` phase"), and the live `rg` pass confirmed those are the three. The landing-page and pitch blueprints use different writing skills with different deliverable contracts and should be addressed in their own issues once authorized. Claude conceded in Round 2; the "Writing Quality Check" pattern entry in `.claude/workflow/patterns.md` covers future writing-skill blueprints without retrofitting unrelated skills now.

### Fork 12 — Frontmatter edits to humanizer-contract rule files
**Codex wins.** Forbidden. The validator owns adapter files at `kit/rules/<rule-id>.yaml` that cite the corresponding `humanizer-contract/rules/<rule-id>.md` file. The drift verifier confirms every adapter points at a known rule id and fails when adapters and the contract diverge. Codex argued that even frontmatter additions to existing rule files are changes to rule definitions per the seed's "Don't change humanizer-contract or paragraph-validation rule definitions" constraint. Claude conceded in Round 2; the adapter approach is cleaner and stays inside the constraint.

### Fork 13 — Skill subroutine count
**Claude precision.** Two subroutines: `validation/run-content-quality.md` (the selected-subroutine route) and `phases/whole-skill-default.md` (the local-planning route when `handoff.subroutines` is omitted). The skill-shape contract requires both (`.claude/workflow/skill-shape-contract.md`). Codex framed the skill as a "thin wrapper" with one subroutine; the framing is consistent with the implementation, but the count is two, not one.

## Decision

1. Build `.claude/skills/_shared/libraries/humanizer-validator/` with a TypeScript runner under Bun. Durable doc surface heads "Humanizer + Paragraph Structure Validator." `INDEX.md` lists `humanizer` and `paragraph-structure` as peer rule families. Adapter files at `kit/rules/<rule-id>.yaml` cite humanizer-contract rule files; no edits to the contract rule files.
2. Build `.claude/skills/test-content-quality/` per `skill-shape-contract.md`. `SKILL.md` plus two subroutines: `subroutines/validation/run-content-quality.md` and `subroutines/phases/whole-skill-default.md`. Halt codes documented. No automatic write-back. Wired into `framework:verify` as `bun run test:content-quality`.
3. Insert `content-quality-check: checkpoint: true` in the three live website blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`) immediately after `content-writing-verify` and immediately before `design-system`. In the same commit, flip `content-writing-execution: checkpoint: false` so exactly one operator review moment exists between writing and the next downstream phase.
4. Add a "Validation Contract" block to `write-content/SKILL.md` naming the validator path, the new phase, the safe-skip marker syntax, and the `targeted/apply-change` repair route. Do not modify Step 8a.
5. Register the validator and the new skill in `.claude/docs/reference-index.md`.
6. Add a "Writing Quality Check" section to `.claude/workflow/patterns.md` documenting the durable wire-up.
7. v1 blocking surface: 9 pass-1 humanizer rules with calibrated thresholds + paragraph-structure rule. v1 ships no advisory rules. Empty safe-skip reasons fail (no length/placeholder heuristics). `accept_all_and_advance` is not a skill input. Threshold authority = rule files; `INDEX.md` is inventory; drift verifier closes the loop.

## Detailed Checklist

### Validator library (`.claude/skills/_shared/libraries/humanizer-validator/`)

- [ ] Scaffold the library: `SKILL.md` and `INDEX.md` headed "Humanizer + Paragraph Structure Validator". `INDEX.md` lists `humanizer` and `paragraph-structure` as peer rule families with one row per rule.
- [ ] Implement `scripts/run-validator.ts`. Reads the validator's own `kit/rules/<rule-id>.yaml` adapter files; each adapter cites the corresponding `humanizer-contract/rules/<rule-id>.md` and carries the regex/word-list or count thresholds the validator uses at runtime.
- [ ] Implement the 9 pass-1 humanizer rule adapters: `chatbot-artifacts`, `knowledge-cutoff`, `em-dash`, `banned-words`, `formulaic-sentences`, `promotional-tone`, `vague-attribution`, `hedging`, `formatting-tells`. Adapters cite the contract file; do not edit the contract files' frontmatter or prose.
- [ ] Implement the paragraph-structure rule adapter covering ≤45 words per paragraph and no paragraph with two or more long sentences ≥21 words, plus the additional count-expressible rules from `subroutines/structure/paragraph-validation.md`.
- [ ] Parse only the markdown body between YAML frontmatter and `<!-- METADATA -->`. Ignore content inside fenced code blocks. Treat list items as single-sentence paragraphs. Use a conservative sentence-end regex with an abbreviation deny-list (`Inc.`, `Ltd.`, `e.g.`, `i.e.`, `Mr.`, `Dr.`, `vs.`).
- [ ] Honor `<!-- pv-skip: <reason> -->` immediately above a paragraph. Skip the next paragraph and record `{ line, reason }` in `skipped[]`. Empty reasons after trim halt with exit code 2 and a structured error message citing the offending line. No length or placeholder heuristics in v1.
- [ ] Emit `{ result: "PASS" | "FAIL", file, violations: [{ line, paragraph_excerpt, rule, evidence }], skipped: [{ line, reason }] }`. Truncate `paragraph_excerpt` at ~12 words. Sort `violations[]` by line ascending.
- [ ] CLI flags: `--format json|yaml` (default `json`), `--rules <comma-separated-ids>`, `--stdin`, `--quiet`. Exit codes documented in `--help`: 0 = PASS, 1 = FAIL, 2 = usage/parse/empty-skip-reason/config-error.
- [ ] Implement config-error halt: if a blocking-selected rule's adapter declares `severity: density-capped` and the cited contract rule file lacks a calibrated threshold, refuse to start with exit code 2 and a structured error message.
- [ ] Build `kit/fixtures/` corpus per rule: `known-pass/<rule-id>/` and `known-fail/<rule-id>/` samples with paired `expected.json`. Cover `safe-skip/` cases: valid skip, empty reason, skip-without-following-paragraph, metadata-boundary exclusion.
- [ ] Implement `scripts/verify-validator-fixtures.ts` that runs the validator against every fixture and asserts verdict equality with `expected.json`. Wire into `framework:verify`.
- [ ] Implement `scripts/verify-rule-consistency.ts` that loads every `humanizer-contract/rules/*.md` and every validator adapter under `kit/rules/*.yaml`, then asserts: (a) every adapter cites a known contract rule id; (b) every contract rule's frontmatter threshold matches the adapter's threshold; (c) `humanizer-contract/INDEX.md` row metadata matches the rule-file frontmatter. Fail on drift. Wire into `framework:verify`.

### Test-content-quality skill (`.claude/skills/test-content-quality/`)

- [ ] Scaffold the skill: `SKILL.md` with `name: test-content-quality`, `version: "1.0.0"`, `_schema_version: "3.0.0"`, `output-type: log`, `workspace: testing`, `context: fork`, `disable-model-invocation: true`, `allowed-tools: [Read, Glob, Grep, Bash]`, `argument-hint: "[handoff-json-path]"`.
- [ ] Define handoff inputs: `phase_handoff_path` (required), `deliverable_dir` (required), `rules` (optional). Define handoff outputs: `log_path`, `deliverable_dir`, `report_path`.
- [ ] Define `subroutines/validation/run-content-quality.md` as the canonical wrapper. Reads the writer phase handoff, enumerates `**/*.md` under the writer's deliverable directory excluding `manifest.yaml`, shells out to the validator per file via Bash, aggregates results, writes `report.md` and `report.json`, returns PASS/FAIL.
- [ ] Define `subroutines/phases/whole-skill-default.md` so the local-planning path runs the whole-skill route when `handoff.subroutines` is omitted.
- [ ] Implement aggregated report: summary block at top (total files, files with violations, total violations, violations by rule, total skipped paragraphs); file-grouped sections sorted by file path; per-file violations sorted by line; per-file `skipped[]` at end with reasons. Format each violation as `line: <n> | "<paragraph_excerpt>" | rule: <rule-id> (<evidence>)`.
- [ ] Implement halt codes (`MISSING_INPUT`, `INVALID_HANDOFF`, `EMPTY_SKIP_REASON`, `VALIDATOR_RUNTIME_FAIL`). Failed runs quarantine to `08-content-quality.failed.<ISO>/`. Halt envelope per `.claude/workflow/orchestrator/halt.md`.
- [ ] Implement no-automatic-write-back contract. Document in `SKILL.md` that fixes route through `_shared/subroutines/targeted/apply-change.md`.
- [ ] Build `scripts/run-test-content-quality.ts` for CLI usage during fixture and smoke tests.
- [ ] Build fixture-driven acceptance harness at `test/run-fixtures.ts` covering: (a) clean deliverable directory (PASS), (b) deliverable with humanizer violations (FAIL), (c) deliverable with paragraph violations (FAIL), (d) deliverable with mixed violations and inline safe-skip markers (PASS), (e) deliverable with empty safe-skip reason (HALT with `EMPTY_SKIP_REASON`), (f) deliverable with blocking-selected uncalibrated rule (HALT with `VALIDATOR_RUNTIME_FAIL`).
- [ ] Wire the fixture suite into `framework:verify` via a new `test:content-quality` `package.json` script.

### Blueprint updates

- [ ] In `.claude/workspaces/website/blueprints/local-business-website.md`:
  - [ ] Insert phase entry `content-quality-check` immediately after `content-writing-verify` and immediately before `design-system`. `skill: test-content-quality`, `checkpoint: true`, `subroutines: [validation/run-content-quality]`.
  - [ ] Flip `content-writing-execution: checkpoint: false` in the same commit.
  - [ ] Update the `### Phase Index` table, ASCII workflow diagram, "User Checkpoints" list, and "Skill Assignments" table.
- [ ] Repeat for `.claude/workspaces/website/blueprints/national-brand-website.md`.
- [ ] Repeat for `.claude/workspaces/website/blueprints/ecommerce-website.md`.

### write-content SKILL.md binding

- [ ] Add a "## Validation Contract" section to `.claude/skills/write-content/SKILL.md` naming the validator library path, the new peer phase name, the safe-skip marker syntax (`<!-- pv-skip: <reason> -->`), the empty-reason-fails rule, and the routing of fixes through `_shared/subroutines/targeted/apply-change.md`.
- [ ] Do not modify the existing Step 8a paragraph-validation invocation. Cross-reference `P-draft-writing-not-humanized` as the sibling issue that owns draft-step changes.

### Reference index synchronization

- [ ] Add a row under `## Shared` in `.claude/docs/reference-index.md` for `.claude/skills/_shared/libraries/humanizer-validator/`. Purpose: "Humanizer + Paragraph Structure Validator. Deterministic gate for humanizer-contract pass-1 rules and paragraph-structure rules over writer-page deliverables." Related docs: `test-content-quality`, `humanizer-contract`, `.claude/docs/validation.md`.
- [ ] Add a row under `## Skills` in `.claude/docs/reference-index.md` for `.claude/skills/test-content-quality/`. Purpose: "Peer writer-phase verifier that wraps `humanizer-validator` over every produced page, aggregates findings into a file-grouped operator report, and gates phase advancement on operator checkpoint." Related docs: `humanizer-validator`, `humanizer-contract`, `.claude/docs/validation.md`.

### Workflow patterns documentation

- [ ] Add a "Writing Quality Check" section to `.claude/workflow/patterns.md`. Describe the durable wire-up: every blueprint that dispatches a writing skill includes a `content-quality-check` phase immediately after the writer's IA-coverage verify slot and immediately before the next downstream phase, with `checkpoint: true` on the quality check and `checkpoint: false` on the writer execution phase. Include the YAML phase entry shape.

### End-to-end verification

- [ ] Run `bun run framework:verify`; confirm all new fixture suites, rule-consistency checks, and skill-shape scans pass.
- [ ] Dry-run a representative blueprint (`local-business-website.md`) through the orchestrator with a synthetic writer output that contains seeded humanizer and paragraph violations. Confirm the new phase fires, halts at the operator checkpoint, surfaces the aggregated report, and supports inline safe-skip flow.
- [ ] Confirm the operator dry-run encounters exactly one checkpoint between `content-writing-execution` and `design-system`, and it is the new `content-quality-check` phase.
- [ ] Confirm the existing `admin-design-mini-blueprint` mechanism still works as a safety valve for in-flight consumer projects that have not yet refreshed their workspace state.

## Acceptance Criteria

1. **Validator exists, deterministic.** Stable framework path at `.claude/skills/_shared/libraries/humanizer-validator/`. Durable doc surface heads "Humanizer + Paragraph Structure Validator." Structured JSON/YAML output with `file:line`, paragraph excerpts (~12-word truncation), rule names, and a `skipped[]` array. Exit code reflects PASS (0), FAIL (1), and config/parse error (2). Fixture tests cover every blocking rule's pass and fail samples plus safe-skip edge cases. No LLM judgment anywhere in the validator path. Validator adapters cite humanizer-contract rule files without editing them.
2. **Drift verifier exists.** A failure surfaces when `humanizer-contract/INDEX.md` row metadata contradicts the corresponding rule-file frontmatter, when a validator adapter points at an unknown contract rule id, or when an adapter threshold disagrees with the contract rule file. Wired into `framework:verify`.
3. **New dedicated peer skill exists.** `.claude/skills/test-content-quality/` owns its own `SKILL.md`, two partitioned subroutines (`validation/run-content-quality.md` and `phases/whole-skill-default.md`), kit, and fixture suite. Wraps the validator across every produced page. Produces an aggregated operator failure report. Lives in its own blueprint phase slot with `checkpoint: true`.
4. **Three blueprints updated.** `local-business-website.md`, `national-brand-website.md`, and `ecommerce-website.md` each have the new `content-quality-check` phase wired in immediately after `content-writing-verify` and before `design-system`. Each blueprint's phase index, workflow diagram, and checkpoints list reflect the addition. Each blueprint has `content-writing-execution: checkpoint: false` so exactly one operator checkpoint exists between writing and the next downstream phase.
5. **Safe-skip honored.** `<!-- pv-skip: <reason> -->` immediately above a paragraph skips that paragraph and records the reason in `skipped[]`. Empty reasons fail with a structured halt and exit code 2. Markers persist across runs. No length or placeholder heuristics in v1.
6. **Failure report shape stable.** File-grouped, sorted by file path then line, paragraph-excerpted, rule-named. Summary block at top includes total files, files with violations, total violations, violations by rule, total skipped paragraphs.
7. **Phase blocks on FAIL.** Orchestrator stops at the new phase's checkpoint. Operator decides per-violation through inline safe-skip markers; bulk override happens only at the checkpoint approval surface, recorded in checkpoint state and the orchestrator log.
8. **No automatic write-back.** Validator never edits deliverables. Fixes route through `_shared/subroutines/targeted/apply-change.md` handoffs to `write-content`.
9. **`write-content/SKILL.md` binding.** Has an explicit "## Validation Contract" block referencing the validator path, the new phase, the safe-skip syntax, and the repair route.
10. **No prose-only enforcement is load-bearing.** Existing Step 8a paragraph-validation guidance remains as agent-side prose. No production-blocking rule relies solely on prose. Every blocking rule has a deterministic checker behind it.
11. **Reference index synchronized.** `.claude/docs/reference-index.md` registers the new validator, the new skill, and any new shared contract.
12. **Workflow pattern documented.** `.claude/workflow/patterns.md` carries a "Writing Quality Check" section describing the durable wire-up so future writing-skill blueprints inherit the convention.

## Done Means

The framework can re-run the seeding consumer's `write-content` execution against the same inputs, the new peer phase runs after writing completes, the file-grouped failure report surfaces every humanizer-contract pass-1 violation and every paragraph-structure violation, the operator decides per-violation through inline safe-skip markers or accepts in bulk at the checkpoint (recorded in checkpoint state and the orchestrator log), and downstream phases do not advance until the operator has resolved the gate. Without the operator's explicit go-ahead, ship-quality artifacts no longer leak humanizer-contract violations behind all-green logs.

## Framework Anchors

### Skills

- `.claude/skills/write-content/SKILL.md` — current writer skill whose validation contract is too narrow.
- `.claude/skills/write-content/subroutines/structure/paragraph-validation.md` — current prose paragraph rules; source for the structured `PASS|FAIL` report shape the new validator's paragraph rule preserves.
- `.claude/skills/write-content/subroutines/units/service-page.md` — representative unit subroutine; Step 8a is the current self-restructure-not-self-check pattern this issue keeps as agent-side prose.
- `.claude/skills/test-verify/SKILL.md` — peer skill shape for handoff-driven verification; explicitly NOT extended as a subroutine slot.
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` — confirms IA-coverage is the only check the existing writer-phase verifier performs.
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md` — mirrored v2.5.1 humanizer methodology; the rule source for the new validator.
- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` — machine-readable rule index that the new validator consumes for inventory and routing; drift verifier ensures it stays consistent with the rule files.
- `.claude/skills/_shared/libraries/humanizer-contract/rules/*.md` — individual rule files; threshold source of truth for the validator adapters.
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` — the canonical thin wrapper the new phase's fixes route through.
- `.claude/skills/test-audit-pbn-network/` and `.claude/skills/test-audit-deliverable/` — peer `test-*` skills whose shape (partitioned subroutines, fixture harness, file-grouped reports, halt-with-rename) the new skill follows.

### Documentation

- `.claude/docs/reference-index.md` — required update surface; new validator and new skill register here.
- `.claude/docs/framework-overview.md` — vocabulary anchor for "skill", "subroutine", "phase", "handoff", "checkpoint", "deterministic verification".
- `.claude/docs/llm-context.md` — vocabulary anchor used to resolve issue language against framework terms.
- `.claude/docs/phase-lifecycle.md` — phase shape and transitions the new peer phase conforms to; checkpoint authority surface.
- `.claude/docs/validation.md` — hook and enforcement-layer context the new validator slots into.

### Workflow

- `.claude/workflow/orchestrator.md` — dispatch and handoff authority surface.
- `.claude/workflow/skill-shape-contract.md` — the new peer skill's SKILL.md and subroutine shape conforms to this contract.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — clarifies why the operator's current `admin-design-mini-blueprint` workaround is a one-execution escape hatch, not a durable phase.
- `.claude/workflow/patterns.md` — home for the new "Writing Quality Check" wire-up pattern so future blueprints inherit it.
- `.claude/workflow/orchestrator/halt.md` — halt envelope shape the new skill's halt codes conform to.

### Principles

- `.claude/skills/_principles/principles-test.md` — testing/audit/verification standards the new peer skill meets.
- `.claude/skills/_principles/principles-write.md` — writing-content standards; cross-references humanizer-contract.

### Root Artifacts

- `package.json` — wire the new validator and skill's fixture verifiers into `framework:verify` and a `test:content-quality` script.

## Doc/Code Tensions

- **`_shared/libraries/humanizer-contract/INDEX.md` declares `binds_to_pass: 1` for nine rules with a deterministic pass-1 contract, but no caller in the framework actually runs pass-1 against `write-content` output today.** The contract names the binding; the call site does not exist. **Resolution:** This issue creates the call site. The validator's adapter files cite the contract rule files; the drift verifier ensures the index, rule files, and adapters stay aligned.
- **`subroutines/structure/paragraph-validation.md` returns a `validation_result: PASS | FAIL` shape but no caller surfaces or persists that result.** The shape is documented; the persistence path is not. **Resolution:** This issue creates the persistence path via the new peer skill's report. The new validator adopts the same `issues[]` shape for paragraph-structure findings and unions it with humanizer-contract findings into one consistent report.
- **`write-content/subroutines/units/*.md` Step 8a calls paragraph-validation a "restructuring pass, not a self-check."** The doc explicitly says it does not block. **Resolution:** This issue does not change Step 8a. The new "Validation Contract" block in `write-content/SKILL.md` makes the boundary explicit: agent-side restructuring inside the writer, deterministic verification at the phase boundary.
- **The humanizer index and individual rule files disagree about density-cap calibration state.** The embedded YAML in `_shared/libraries/humanizer-contract/INDEX.md` still marks density-capped rules as `requires-calibration`, but the live rule files now carry seeded thresholds. **Resolution:** Individual rule-file frontmatter is the threshold source of truth. `INDEX.md` is inventory and routing metadata. The drift verifier fails when the surfaces disagree.

## Addendum Log

- Imported portable seed report `issues/P-draft-missing-quality-phase.md` as the initial draft. Translated the report's "User Intent Snapshot", "Observed Symptom", "Expected Behavior", "Violated Framework Intent", "Broken Systemic Contract", "Recommended Direction", "Acceptance Criteria", "Constraints And Exclusions", and "Sanitized Evidence Summary" sections into the canonical planning brief structure. Source artifact recorded under "## Inputs Reviewed".
- Codex independent planning pass observed a live Doc/Code Tension between `_shared/libraries/humanizer-contract/INDEX.md` and the density-capped rule frontmatter; updated the tension record before writing Codex's position.
- Planning synthesis pass completed. Read `planning/plan.md`, `planning/claude.md` (including the user-authorized Round 2 rebuttal), and `planning/codex.md`. Resolved thirteen forks: three unanimous (skill name, validator language, report location), four merged (library name, threshold authority, blueprint update mechanics, checkpoint duplication), five with one side winning on evidence (rule scope, override routes, safe-skip heuristics, blueprint scope, frontmatter edits) — all five conceded by Claude in Round 2 to Codex's narrower position. One precision (skill subroutine count). Rewrote `plan.md` to integrate Inherited Agreements, Judge Synthesis, Decision, and an updated Detailed Checklist and Acceptance Criteria. The plan is now awaiting operator approval.
