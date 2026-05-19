# Seeded Framework Issue

**Slug:** `P-draft-missing-quality-phase`
**Source:** `write-content`; blueprint phase sequencing
**Severity:** major (production-shippable artifacts can ship humanizer-contract violations with all-green logs)
**Ownership:** framework-owned

## User Intent Snapshot

A framework consumer ran `write-content` in batch execution mode and expected the documented humanizer-contract (29 anti-patterns at v2.5.1) and paragraph-structure rules (`structure/paragraph-validation.md`) to be enforced before the blueprint advanced past the writing phase. Two full multi-batch passes — the original writer phase and an operator-injected mini-blueprint humanize phase — were required to catch violations the framework was supposed to prevent. The audit that revealed the gap was operator-discretionary. Without the operator running it, all violations would have shipped.

## Observed Symptom

After the initial `write-content` execution, an audit on a 9-file representative sample found:

- **Em-dashes in body:** pervasive. Caught only because the operator invoked a mid-phase humanize pass.
- **AI vocabulary, copula avoidance, rule-of-three, significance inflation, signposting, sycophantic tone:** present. Same — operator intervention only.
- **Paragraph length (>45w with 2+ long sentences ≥21w):** FAIL on 7 of 9 files, 47–90 words.
- **dc-1 anchors / internal links / intent split / word counts:** preserved.

Per-batch logs for the writer phase reported all PASS. Humanizer-contract rules were never named in the log's success criteria. A missed check appeared as "field absent" rather than "criterion failed."

## Expected Behavior

Blueprints that include a writing phase must include a **dedicated quality-check phase that runs immediately after writing and before any downstream phase**. This phase:

1. Invokes a deterministic validator across every produced deliverable.
2. Applies the humanizer-contract rules expressible as regex/counts plus the paragraph-structure rule (>45w AND 2+ long sentences ≥21w).
3. Produces a file-grouped failure report (file → line → paragraph excerpt → rule name).
4. Has its own operator checkpoint — phase cannot be skipped or implicitly merged into adjacent phases.
5. Honors inline safe-skip markers (`<!-- pv-skip: <reason> -->`).
6. Routes fixes via `targeted/apply-change` handoffs to `write-content`. No automatic write-back from the verifier.

Patterns that require semantic judgment (rule-of-three stacking, multi-cluster topic detection) remain agent-driven and are out of scope for the deterministic check.

## Violated Framework Intent

- **`_shared/libraries/humanizer-contract/SKILL.md`** (v2.5.1) — defines 29 anti-patterns. Referenced as a library; no caller is contractually required to invoke it against produced content.
- **`write-content/subroutines/units/*.md` Step 8a** — declares paragraph-validation as a "restructuring pass, not a self-check." Prose-only.
- **`write-content/subroutines/structure/paragraph-validation.md`** — returns `validation_result: PASS|FAIL`. No caller required to surface or persist the result.
- **Blueprint phase sequences** — go directly from writing to the next downstream phase (`design-system`, etc.) with no quality-check phase in between. The framework's `admin-design-mini-blueprint` mechanism is the operator's escape hatch, but it is operator-discretionary, not part of the blueprint sequence.

## Why This Is Framework-Owned

Fix lives entirely in framework files:

- `.claude/skills/_shared/libraries/humanizer-validator/` (new deterministic validator).
- `.claude/skills/test-<quality-check>/` (new skill that owns the quality-check phase).
- `.claude/blueprints/<each-blueprint>/phases.yaml` or equivalent (sequence updates to insert the new phase).
- `.claude/skills/write-content/SKILL.md` (validation contract binding).

A consumer project can absorb the symptom by running `admin-design-mini-blueprint` — but that is operator-discretionary and a workaround, not a fix.

## Broken Systemic Contract

Humanizer-contract documents 29 anti-patterns. Paragraph-validation returns a structured shape. Both are referenced by `write-content`. No blueprint phase invokes either against produced content. The mini-blueprint mechanism that this consumer used (`admin-design-mini-blueprint`) is operator-injected — without operator intervention, the checks never run.

| Contract clause | Status |
|---|---|
| humanizer-contract rules documented | ✓ v2.5.1, 29 patterns |
| paragraph-validation rules documented | ✓ structured PASS/FAIL shape |
| Rules run automatically during writing | ⚠ prose-only; voluntary |
| Rules re-checked at phase boundary | ✗ no dedicated phase exists |
| Failures observable in structured output | ✗ no schema slot, no exit code |

## Scope Of The Framework Problem

In scope:

1. **Deterministic humanizer validator** at `.claude/skills/_shared/libraries/humanizer-validator/` (or equivalent shared path). Implements every humanizer-contract rule expressible as regex/count, plus the paragraph-structure rule. Outputs file-grouped JSON with line numbers, paragraph excerpts, and rule names. Exit code reflects PASS/FAIL.
2. **New blueprint phase** — e.g., `content-quality-check` (final name is the framework engineer's call). Owns its own skill (e.g., `test-quality-check`) that wraps the validator, iterates every file in the writing deliverable directory, aggregates results, and surfaces an operator checkpoint.
3. **Blueprint definitions** updated so every blueprint with a writing phase wires the new quality-check phase immediately after writing and before the next downstream phase. Document the wire-up pattern so future blueprints inherit it.
4. **Inline safe-skip mechanism** — `<!-- pv-skip: <reason> -->` immediately above a paragraph instructs the validator to skip it. Empty reasons fail. Skipped paragraphs are listed in the report's `skipped[]` array.
5. **Operator-facing failure report** — file-grouped, line numbers, paragraph excerpts (first ~12 words), rule names. Sorted by file path, then line. Summary block at top.
6. **`write-content/SKILL.md` validation contract** — replace soft references with explicit binding to validator path, new phase name, safe-skip marker syntax.

Out of scope:

- Posttool hook firing on every `Write`/`Edit` to writer deliverables. Rejected as too rigid.
- Manifest schema hard-fail on missing validation field. Rejected as too rigid.
- Changes to humanizer-contract rule definitions.
- Changes to paragraph-validation heuristics.
- LLM-judgment-based detection (rule-of-three stacking, multi-cluster topic detection). Stays as agent prose work.
- Write-time integration of humanizer into the draft pipeline. Tracked as `P-draft-writing-not-humanized`.

## Recommended Direction

Diagnosis, not planning. `consult-issue` refines.

**A. Deterministic validator script under `_shared/`.**

- **Input:** markdown file path (or stdin), optional `--format json|yaml`, optional `--rules <list>` to scope which rules run.
- **Behavior:** parses body between YAML frontmatter and `<!-- METADATA -->`. Counts words per paragraph, tokenizes sentences, applies regex rules. Honors `<!-- pv-skip: <reason> -->`.
- **Output:** `{ result, file, violations: [{ line, paragraph_excerpt, rule, evidence }], skipped: [{ line, reason }] }`.
- **Exit code:** 0 PASS, non-zero FAIL.
- **Tests:** fixture-based under `.claude/hooks/tests/` style; known-pass and known-fail samples per rule.

**B. New dedicated blueprint phase that runs the validator.**

- Phase has its own slot in every blueprint sequence (immediately after writing, before downstream phases).
- Owns a new skill (e.g., `test-quality-check`). The skill wraps the validator, iterates the writing deliverable directory, aggregates into one phase-end report.
- Phase produces a checkpoint. Operator decides per-violation: fix, safe-skip with reason, or accept-all.
- This is NOT a subroutine inside `test-verify`. It is a peer phase with its own identity in the blueprint sequence so it is visible in state files, log directories, and checkpoint flows.

**C. Inline safe-skip mechanism.**

- Syntax: `<!-- pv-skip: <free-text reason> -->` on its own line directly above the paragraph.
- Validator skips the next paragraph and records the reason.
- Empty reason fails.
- Markers persist across runs.

**D. Operator-facing report shape.**

- File-grouped. Each violation: `line: 38 | "Cleaning crews work mornings, evenings..." | rule: paragraph-structure (72 words, 3 long sentences)`.
- Sorted by file path, then line number.
- Summary block at top: total files, files with violations, total violations, violations by rule.

**E. Phase checkpoint behavior.**

- On FAIL, phase blocks. Operator decides per-violation or in bulk.
- No automatic write-back. Fixes route via `targeted/apply-change` handoff to `write-content`.
- Operator override (accept-all-and-advance) is itself a logged decision in the checkpoint approval block, not silent.

**F. `write-content/SKILL.md` validation contract update.**

- Bind the new phase + safe-skip marker as the enforcement surface. SKILL.md becomes the source of truth for what consumers should expect.

**G. Blueprint definitions updated.**

- All blueprints with a writing phase wire the new phase in. Document the pattern so future blueprints inherit it.

## Acceptance Criteria

1. **Validator exists, deterministic.** Stable framework path. Structured JSON/YAML output with file:line + paragraph excerpts + rule names. Exit code reflects PASS/FAIL. Fixture tests cover every rule.
2. **New dedicated phase exists.** Owns its own skill. Has a slot in blueprint sequences immediately after writing. Runs validator across every produced deliverable. Produces report. Has its own operator checkpoint.
3. **All existing blueprints updated.** Every blueprint that has a writing phase includes the new quality-check phase immediately after it.
4. **Safe-skip honored.** Validator recognizes `<!-- pv-skip: <reason> -->` markers. Empty reasons fail. Skipped paragraphs appear in `skipped[]`.
5. **Failure report shape stable.** File-grouped, line-numbered, paragraph-excerpted, rule-named. Sorted predictably.
6. **Phase blocks on FAIL.** Orchestrator stops at the quality-check checkpoint. Operator decides. Operator override is logged.
7. **No automatic write-back.** Validator never edits files. Fixes route through `targeted/apply-change`.
8. **SKILL.md binding.** `write-content/SKILL.md` validation contract references validator path, new phase, safe-skip marker.
9. **No prose-only enforcement is load-bearing.** Step 8a may remain as agent-side guidance for semantic-judgment patterns. No production-blocking rule may rely solely on prose. Every blocking rule must have a deterministic checker.

## Constraints And Exclusions

- **New dedicated phase, not a `test-verify` subroutine.** Operator intent is a clean phase with its own identity, log directory, and checkpoint — not a sub-bullet inside an existing verifier.
- **No posttool hook on writer deliverables.** Rejected during planning — every one-line copy tweak would block on the hook.
- **No manifest schema hard-fail.** Missing validation field should not block the orchestrator.
- **No LLM-judgment in the validator.** Counts and regex only.
- **Operator always has a per-violation override.** Safe-skip is the escape.
- **Don't change humanizer-contract or paragraph-validation rules.** This issue is about making the existing rules enforceable.
- **Portable across blueprints.** Validator and phase must work on any writing deliverable.

## Sanitized Evidence Summary

A multi-batch `write-content` execution produced N deliverables with all-PASS per-batch logs. An operator-run audit on a 9-file sample found pervasive humanizer-contract violations across content the framework had certified as complete. Recovery required operator-injected mini-blueprint passes. The framework gap: humanizer-contract is a library with no required caller; paragraph-validation returns a structured shape no caller is required to surface; no blueprint phase invokes either at phase boundary. The fix is to convert the humanizer-contract rules into a deterministic script peer alongside its prose definition, add a dedicated quality-check phase to every blueprint that wraps that script and produces an operator checkpoint, and bind the new phase as the enforcement surface in `write-content/SKILL.md` — moving enforcement from agent prose to framework code without sacrificing the operator's per-violation override.
