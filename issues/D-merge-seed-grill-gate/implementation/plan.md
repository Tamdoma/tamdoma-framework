# Implementation Plan — Seed Grill Gate

## Inherited Intent Snapshot

- **Requested change**: Apply one structural edit to four user-global seed-issue SKILL.md files (`~/.claude/skills/seed-issue/SKILL.md`, `~/.claude/skills/tamdoma-seed-issue/SKILL.md`, `~/.codex/skills/seed-issue/SKILL.md`, `~/.codex/skills/tamdoma-seed-issue/SKILL.md`): insert one new `## Workflow` step at position 3, renumber existing steps 3–6 to 4–7, and add one new top-level `## Seed Grill Gate` section between `## Workflow` and `## Report Structure`. All four `## Seed Grill Gate` sections are byte-identical.
- **Execution outcome sought**: All four files carry the same canonical gate block; verification produces one identical SHA-256 across the four extracted gate sections; every named excluded section is byte-identical pre/post-edit; no consult-issue file and no `issue-series-structure.md` is touched.
- **Why this implementation matters now**: Planning synthesis is complete and the wire-in shape, the canonical text content, the byte-identical parity claim, the exclusion-list source of truth, and the reference-index inapplicability are all locked in `planning/plan.md`. Implementation synthesis converts those decisions into one execution-grade brief the implement-issue pass can run against without re-deriving design choices.
- **Constraints and exclusions**: Do not modify `## Report Structure`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, or `## Handoff To Consult Issue` in any of the four files. In the tamdoma variants, additionally do not modify `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format`. Do not touch any consult-issue file. Do not touch `issue-series-structure.md`. Do not repair the pre-existing dangling `## Locked Text Fragments` reference in the tamdoma variants. Do not introduce a new section or file for grill capture. Do not add an "Auto Mode" definition, gloss, footnote, or glossary expansion to the base SKILL.md files.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. The implementation is conceptually one new section plus one workflow step insertion per file. The four file changes are conflict-independent (disjoint absolute paths, no shared state, no inter-file dependency); how the implementing agent batches them is a tool-runtime choice, not part of the contract.
- **Execution trigger**: Implementation begins when this plan is approved and the issue root advances `I-synth → I-ready`.

## Implementation Scope

Four user-global SKILL.md files receive the same canonical replacement covering the workflow renumber and the new `## Seed Grill Gate` section in one atomic affected-range change per file:

- `~/.claude/skills/seed-issue/SKILL.md`
- `~/.claude/skills/tamdoma-seed-issue/SKILL.md`
- `~/.codex/skills/seed-issue/SKILL.md`
- `~/.codex/skills/tamdoma-seed-issue/SKILL.md`

The affected range in each file starts at the `## Workflow` heading line and ends at (but does not include) the `## Report Structure` heading line. Everything outside that range is byte-identical pre/post-edit.

The canonical replacement payload — locked verbatim — is recorded under `## Ordered Execution Structure` `### Step 4: Lock the canonical replacement payload`.

## Non-Goals

- No edit to `## Report Structure`, `## Required Input`, `## Output Contract`, `## Ownership Filter`, `## Sanitization Rules`, or `## Handoff To Consult Issue` in any of the four files.
- No edit to `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, or `## Anchor Capture Format` in the two tamdoma variants.
- No edit to YAML frontmatter (`name`, `description`) in any of the four files.
- No edit to any consult-issue SKILL.md file (`~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/tamdoma-consult-issue/SKILL.md`, and the two `~/.codex/` counterparts).
- No edit to `issue-series-structure.md` or any other framework-checkout file.
- No repair, removal, or rewording of the pre-existing dangling `## Locked Text Fragments` reference inside the tamdoma variants' `## Framework Context Anchor` block.
- No new section, new file, or new artifact added to the seed report for grill capture. The five upstream problem-definition sections in the existing `## Report Structure` remain the durable capture surface.
- No `### Auto Mode definition`, footnote, or glossary expansion added anywhere in the four files. The term "Auto Mode" is operator-runtime context the seed-issue skill inherits, not its job to define.
- No mandate on which editor primitive the implementing agent uses. `Edit`, `apply_patch`, or any other deterministic exact-replacement primitive is acceptable as long as the affected-range replacement is atomic per file and verification passes.
- No mandate on tool-call concurrency. Parallel application, sequential application, and one multi-file patch are all acceptable batching shapes because the four target paths are conflict-independent.
- No fresh framework-doc grounding pass during this synthesis; the planning-phase anchor map is the authoritative anchor capture (inherited under `## Framework Anchors`).

## Deliverables

- Four edited SKILL.md files, structurally identical in shape and byte-identical inside the new `## Seed Grill Gate` section, each carrying the renumbered seven-step `## Workflow`.
- One canonical replacement payload locked in this plan (`## Ordered Execution Structure` `### Step 4`), reusable byte-for-byte across the four target files.
- A verification record (single-hash gate check + named-section preservation check + workflow renumber grep check) captured by the implement-issue pass before marking execution complete.
- A synthesis addendum log entry on this plan and on `planning/plan.md` recording the implementation synthesis decision and the issue-root advance.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. One canonical replacement payload, applied identically to four conflict-independent target files. Reuse the locked payload string across all four applications. Do not re-translate the planning decision per file. Do not introduce per-variant prose. Do not add new framework helpers, scripts, or registration points; the four target files live outside the framework checkout and have no registration surface to update.

## Risks

### Risk 1 — Scaffold-misread precondition risk

**Severity**: Medium. **Likelihood**: Medium if the implementing agent opens `implementation/plan.md` before this synthesis lands.

The pre-synthesis scaffold carried `Pending` placeholders in `## Ordered Execution Structure`, `## Regression Checklist`, `## Rollout Notes`, and `## Done Means`. An implementing agent that read the scaffold without seeing `planning/plan.md` could either treat the scaffold as authoritative (and refuse to execute) or design execution from scratch (and produce non-canonical edit shape).

**Mitigation**: This synthesis rewrites the scaffold so no `Pending` placeholder remains. The implementing agent's first step (`## Ordered Execution Structure` `### Step 1`) explicitly confirms the plan has been synthesized before any replacement payload is constructed. If a `Pending` placeholder is encountered, the implementing agent halts and re-runs implementation synthesis.

### Risk 2 — CRLF/LF anchor mismatch on Windows hosts

**Severity**: Medium. **Likelihood**: Medium on Windows.

The four target files live on a Windows host. `core.autocrlf` and Windows shell behavior can rewrite line endings between read and write. If the affected-range string the implementing agent constructs carries LF endings but the file on disk carries CRLF (or vice versa), an exact-string editor primitive will refuse to match — the operation errors rather than corrupting state, but the implementing agent could waste cycles diagnosing a phantom anchor mismatch.

**Mitigation**: The implementing agent derives the current affected range from live file content immediately before editing — read the file at execution time and copy the exact bytes of the `## Workflow`-through-pre-`## Report Structure` range from that live read. Do not reconstruct the affected-range string from this plan, from memory, or from a stale snapshot. If a replacement fails the exact-string match, re-read the file and re-derive the range; do not retry with the same constructed range.

### Risk 3 — Partial-success state from a one-file drift in the parallel-safe batch

**Severity**: Medium. **Likelihood**: Low.

Planning grounding claims the `## Workflow` block is byte-identical across the four files. If one file has a single-character drift the planning grounding missed (extra trailing space, different blank-line count, drift in step text), the identical canonical replacement won't match in that file. A naive aggregate "all succeeded" check could mask a three-of-four success.

**Mitigation**: Inspect each target's edit result independently — every target either succeeded or failed in isolation, and a partial-success state halts the batch. The implementing agent inspects per-target return status (Claude Code `Edit` per-file result, `apply_patch` per-hunk result, or equivalent) before moving to verification. The verification Leg 2 grep targets (below) catch this too, but per-target status is the cheaper first check.

### Risk 4 — Dangling `## Locked Text Fragments` reference "fixed" by an over-eager implementer

**Severity**: Low. **Likelihood**: Medium on first pass.

Both tamdoma variants' `## Framework Context Anchor` block ends with a reference to `## Locked Text Fragments`, a section neither file contains. Planning `## Doc/Code Tensions` explicitly marks this out of scope. An implementing agent reading the file for the first time may try to repair the dangling reference — adding a `## Locked Text Fragments` section, removing the reference, or rewording the sentence — all out of scope for this issue.

**Mitigation**: The Regression Checklist `### Leg 3 — Named-section preservation` (below) verifies `## Framework Context Anchor` is byte-identical pre/post-edit. The dangling reference is preserved automatically by the named-section hash check. The implementing agent reads planning `## Doc/Code Tensions` before opening either tamdoma SKILL.md file.

### Risk 5 — Canonical text divergence from planning brief

**Severity**: Low. **Likelihood**: Low after this synthesis.

The consultant file (`implementation/claude.md`) is not the source of truth for the gate wording. The planning brief's `## Decision` `### Internal layout of ## Seed Grill Gate` is the authority. If implementation lifted text from a stale consultant draft without cross-checking against the planning decision, the canonical block could silently diverge from the planning intent.

**Mitigation**: This synthesis already performed a content-faithfulness check subsection-by-subsection against `planning/plan.md` `### Internal layout of ## Seed Grill Gate`. The five subsection bodies in `### Step 4` faithfully render the planning decision. The implementing agent pastes the `### Step 4` payload verbatim; no re-translation is performed at execution time.

## Ordered Execution Structure

### Step 1 — Preconditions

- Read `planning/plan.md` `## Decision` to confirm the locked wire-in shape, the five-subsection internal layout, the byte-identical parity claim, the exclusion-list source of truth, and the reference-index inapplicability finding.
- Read `planning/plan.md` `## Doc/Code Tensions` to confirm the dangling `## Locked Text Fragments` reference is recorded out-of-scope.
- Read this `implementation/plan.md` end-to-end. Halt if any `Pending` placeholder remains in any section; if so, re-run implementation synthesis before proceeding.

### Step 2 — Live read and snapshot all four target files

Read all four target files in full at execution time. Snapshot each file's byte content for later named-section hash verification:

- `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md`
- `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md`
- `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md`
- `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md`

The user-global paths are outside any git checkout. Verification cannot use framework-checkout `git diff`, framework `git status`, or any framework-scoped review tooling. Use direct file snapshots or SHA-256 hashes of the four absolute paths.

### Step 3 — Confirm pre-edit byte-identity of the `## Workflow` block across the four files

Extract the existing six-step `## Workflow` block (heading through step 6's terminating line) from each of the four files. Compute SHA-256 across the four extracted blocks. All four hashes must match. If they do not match, halt; the planning brief's byte-identity claim is no longer current and planning needs a fresh grounding pass before implementation can resume.

### Step 4 — Lock the canonical replacement payload

The implementing agent constructs the replacement once and reuses it byte-for-byte across all four target files. The `old_string` is derived from live file content (Step 2). The `new_string` is the literal text below, copy-pasted verbatim from this plan:

```
## Workflow

1. Read the user's bug statement first.
2. Inspect only the local context needed to understand the symptom, affected workflow, and likely framework boundary.
3. Run the seed grill pass. See `## Seed Grill Gate` below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard.
4. Identify the smallest framework contract, invariant, lifecycle step, or command behavior that failed.
5. Reframe the issue at the framework level.
6. Strip out consumer-project implementation scope.
7. Write the portable report to `issues/P-draft-<systemic-slug>.md`.

Do not spawn subagents for this workflow.

## Seed Grill Gate

### Gate scope

The gate fires at the head of the seed-write pass, after any variant-specific pre-write grounding has completed. It operates exclusively against the report's upstream problem-definition sections: `## Observed Symptom`, `## Expected Behavior`, `## Violated Framework Intent`, `## Why This Is Framework-Owned`, and `## Broken Systemic Contract`. It never enters `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`, or `## Sanitized Evidence Summary`. The gate skips when the operator declares a fast-path exit.

### Gate behavior

The seed-writer scans the bug statement plus any docs-grounding context for material fuzz across six upstream facets: ambiguous symptom, vague expected behavior, under-specified violated framework intent, conflated framework-vs-app ownership signal, unclear broken systemic contract, and imprecise framework terminology. When material fuzz exists, the gate emits batched-by-facet questions in one turn; the first batch enumerates the six facets with a per-facet fuzz/no-fuzz annotation, and subsequent batches address material fuzz only. When the internal scan finds zero material fuzz across all six facets, the seed-writer issues one compact self-declaration ("no material fuzz across upstream facets") in lieu of a question batch and proceeds to drafting. Termination is self-declared by the seed-writer; the operator can short-circuit at any time. The gate is bounded by intent, not by a fixed round count.

### Auto Mode interaction

The gate fires under Auto Mode because mutual understanding of the problem is the seed-issue skill's core deliverable. Auto Mode still applies to post-grill drafting. The batched-by-facet question shape and the per-facet annotation in the first batch are intentionally Auto-Mode-friendly so the operator can scan all six facets in one read and short-circuit on any false-clean annotation before drafting begins.

### Capture format

Capture is transient by design. No new section is added to the seed report. The existing upstream problem-definition sections are the durable capture surface. The seed-writer must not write a separate `## Mutual Understanding` block and must not echo the raw question-answer transcript into the report.

### Forbidden-pattern guard

The gate locks the following exclusion list itself: no forced sequential single-question API, no per-question gating loop, no design-tree walking, and no fixed minimum round count. This guard mirrors the exclusion list recorded in `issues/P-draft-planning-grill-gate/planning/plan.md`; the two issues share the same `grill-with-docs` source-pattern lineage and must drift in lockstep or not at all.

```

The trailing blank line above the next `## Report Structure` heading is intentional and matches the existing inter-section spacing in all four files.

### Step 5 — Apply the canonical replacement to all four files

The four file changes are conflict-independent (disjoint absolute paths, no shared state, no inter-file dependency). Apply the canonical replacement payload to each target using whatever batching the host editor primitive supports — parallel `Edit` calls, sequential `Edit` calls, a single multi-file `apply_patch`, or another deterministic exact-replacement primitive. The contract is one atomic affected-range replacement per target file, not a specific editor tool.

The workflow renumber and the new `## Seed Grill Gate` section are applied together in one replacement per file. Do not split into two replacements per file (workflow first, gate second); a half-edited target where the workflow points at a `## Seed Grill Gate` section that does not yet exist is a worse failure state than a clean halt.

Inspect each target's edit result independently. Any failure halts the batch. The implementing agent does not move to verification while any target is in a partial-success state.

### Step 6 — Run the three verification legs

See `## Regression Checklist` below. All three legs must pass before the implementation is considered complete.

## Review Addendum

- Last review date: 2026-05-21
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5; session label from system)
- Addendum authored by: Codex
- Issue state: D-merge-seed-grill-gate
- Summary: Contract review found no required fixes. The four user-global target SKILL.md files match the canonical payload, share gate hash `68d653df4ec5ce487c68713dbc92261493cca5ab57f0affef1112006bbed2bc1`, and the framework checkout diff is confined to the issue artifact.

### Fix Checklist

- [x] No required fixes.
  - [x] Verified canonical workflow/gate payload, one shared gate hash, no forbidden capture sections, named out-of-scope headings present, and no framework checkout diff outside this issue artifact.

## Regression Checklist

### Leg 1 — Single-hash gate check

- [x] Extract the new `## Seed Grill Gate` section from each of the four target files. The extraction range is from the `## Seed Grill Gate` heading line (inclusive) through the line immediately preceding `## Report Structure` (exclusive).
- [x] Compute SHA-256 across each extracted block.
- [x] Confirm all four hashes match. Mismatch is fail-stop.

### Leg 2 — Workflow renumber correctness

- [x] In each of the four files, confirm the `## Workflow` numbered list reads 1–7 with the canonical text from `## Ordered Execution Structure` `### Step 4`.
- [x] Grep each file for the literal step-3 line: `` 3. Run the seed grill pass. See `## Seed Grill Gate` below for scope, behavior, termination, Auto-Mode interaction, capture rule, and forbidden-pattern guard. ``. Confirm exactly one match per file.
- [x] Grep each file for the literal step-4 line: `4. Identify the smallest framework contract, invariant, lifecycle step, or command behavior that failed.`. Confirm exactly one match per file.
- [x] Grep each file for the literal step-7 line: `` 7. Write the portable report to `issues/P-draft-<systemic-slug>.md`. ``. Confirm exactly one match per file.

### Leg 3 — Named-section preservation

For each of the four target files, extract each named excluded section by its heading boundaries, hash the extracted block, and compare pre/post hash equality:

- [x] YAML frontmatter block (file start through the second `---` line).
- [x] `## What This Skill Does` section.
- [x] `## Required Input` section.
- [x] `## Output Contract` section.
- [x] `## Ownership Filter` section.
- [x] `## Report Structure` section.
- [x] `## Sanitization Rules` section.
- [x] `## Handoff To Consult Issue` section.

For the two tamdoma variants only, additionally hash and compare:

- [x] `## Framework Context Anchor` section (the pre-existing dangling `## Locked Text Fragments` reference is preserved by this hash check).
- [x] `## Per-Skill Anchor Map` section.
- [x] `## Activation And Fallback` section.
- [x] `## Anchor Capture Format` section.

Any pre/post hash mismatch on a named excluded section is a fail-stop.

### Leg 4 — Out-of-scope file untouched check

- [x] Confirm `~/.claude/skills/consult-issue/SKILL.md`, `~/.claude/skills/tamdoma-consult-issue/SKILL.md`, `~/.codex/skills/consult-issue/SKILL.md`, and `~/.codex/skills/tamdoma-consult-issue/SKILL.md` are byte-identical pre/post-edit.
- [x] Confirm `issue-series-structure.md` is byte-identical pre/post-edit.
- [x] Confirm no framework behavior/source file outside this issue artifact is modified.

## Rollout Notes

- The four target files live in user-global `~/.claude/skills/` and `~/.codex/skills/`. Verification cannot use framework-checkout git tooling. Use direct file snapshots or SHA-256 of the four absolute paths.
- The canonical replacement is conflict-independent across the four files; the implementing agent's tool runtime determines whether to apply them in parallel, sequentially, or via a single multi-file patch.
- The CRLF/LF anchor risk on Windows hosts is mitigated by deriving the affected range from live file content immediately before editing. Do not reconstruct the affected range from this plan or from a stale snapshot.
- The companion `P-draft-planning-grill-gate` issue is unaffected by this implementation. The lockstep-drift sentence inside the `### Forbidden-pattern guard` subsection references the companion's planning brief; the two issues' exclusion lists must drift together or not at all.

## Done Means

- All four target SKILL.md files have been edited and saved on disk.
- Regression Checklist Legs 1, 2, 3, and 4 have passed.
- Per-target edit results inspected individually; no partial-success state present.
- The four `## Seed Grill Gate` sections produce one identical SHA-256.
- Every named excluded section is byte-identical pre/post-edit.
- No consult-issue file is modified. No `issue-series-structure.md` is modified. No framework behavior/source file outside this issue artifact is modified.
- This `implementation/plan.md` carries a synthesis addendum entry timestamped at the synthesis moment.
- `planning/plan.md` carries a synthesis-handoff addendum entry confirming the implementation phase is execution-ready.
- The issue root advances to `C-ready-seed-grill-gate` in both the main checkout and the active worktree after implementation and QA complete.

## Framework Anchors

### Skills

- None consulted from the framework checkout's `.claude/skills/` tree during this synthesis. The four target skills live in user-global `~/.claude/skills/` and `~/.codex/skills/` and are surfaces being edited, not framework-grounding anchors.

### Documentation

- Inherited from `planning/plan.md` `## Framework Anchors`: `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`.
- No fresh framework-doc reads during this synthesis pass; the planning anchor map is the authoritative grounding capture.

### Workflow

- Inherited from `planning/plan.md` `## Framework Anchors`: `.claude/workflow/orchestrator.md`.

### Principles

- None directly consulted. Implementation execution is mechanical edit-and-verify; no category-principle applies.

### Root Artifacts

- `issues/I-draft-seed-grill-gate/planning/plan.md` — inherited decision authority for wire-in shape, internal subsection content, byte-identical parity, exclusion-list source of truth, and reference-index inapplicability.
- `issues/I-draft-seed-grill-gate/implementation/claude.md` — consultant independent position plus two rebuttal rounds, source of the canonical text content cross-checked against `planning/plan.md`.
- `issues/I-draft-seed-grill-gate/implementation/codex.md` — consultant independent position plus two rebuttal rounds, source of the editor-tool-neutrality, parallelism-as-conflict-safety, named-section preservation, and planning-brief-as-authority refinements.

## Doc/Code Tensions

None observed during the implementation grounding pass beyond the one already recorded in `planning/plan.md` `## Doc/Code Tensions` (the pre-existing dangling `## Locked Text Fragments` reference in both tamdoma variants' `## Framework Context Anchor` block). That tension is preserved verbatim by Regression Checklist Leg 3's named-section hash check and is out of scope for this issue.

## Addendum Log

- Scaffold created during planning import. Awaiting planning synthesis approval and implementation-phase entry.
- 2026-05-21 — Implementation synthesis pass complete. Merged both consultant independent positions and both rebuttal rounds. Locked: (1) one canonical replacement payload per file with workflow renumber and `## Seed Grill Gate` insertion applied together as one atomic affected-range change; (2) editor-tool-neutral execution language — `Edit`, `apply_patch`, or any deterministic exact-replacement primitive is acceptable (Codex R1, Claude conceded); (3) parallelism as conflict-safety finding, not tool-concurrency mandate — the four target paths are conflict-independent; the implementing agent picks the batching shape (Codex R2, Claude conceded); (4) verification by named-section hashing of every excluded section, not line-range diffing (Codex R3, Claude conceded); (5) canonical gate text cross-checked subsection-by-subsection against `planning/plan.md` `### Internal layout of ## Seed Grill Gate` as the authority (Codex R4 + Claude's operational refinement that the planning brief describes subsections by content not literal markdown, so synthesis performs a content-faithfulness check, not a literal lift); (6) CRLF/LF risk mitigated by deriving the affected range from live file content immediately before editing (Claude S3, Codex's reframe accepted); (7) per-target edit result inspected independently to prevent partial-success state (Claude S2, generalized across editor primitives). No real fork remained at synthesis; both rebuttal rounds converged. The canonical replacement payload is locked under `## Ordered Execution Structure` `### Step 4`.
- 2026-05-21 — Implementation complete. Applied the canonical affected-range replacement to all four user-global seed-issue skill files, corrected the gate text to match the locked payload exactly, restored the intended blank line before `## Report Structure`, ran the main verification legs, completed the mandatory QA reviewer pass, reconciled QA's snapshot-evidence gap, and prepared the issue for `C-ready`.
- 2026-05-21 — Independent Claude cross-check of Codex's check-issue contract review. Re-derived all four regression checklist legs from live file content with a fresh Python extraction script independent of Codex's verification path. Leg 1: line-bounded SHA-256 of `## Seed Grill Gate` (boundary: heading line through line immediately preceding `## Report Structure`, line-split LF-normalized extraction) reproduces `68d653df4ec5ce487c68713dbc92261493cca5ab57f0affef1112006bbed2bc1` on all four files. Leg 2: canonical workflow lines 3–7 and all five gate subsection headings each appear exactly once per file; `Do not spawn subagents for this workflow.` preserved once per file; `## Report Structure` preserved at exactly one position per file; no `## Grill Capture` or `### Auto Mode definition` additions found; the `## Mutual Understanding` substring hits in each file are the intended in-text prohibition inside `### Capture format`, not a separate section. Leg 3: every named excluded section is byte-identical across all four files (cross-file SHA-256 equality on the seven base sections plus the four tamdoma-specific anchor sections); the pre-existing dangling `## Locked Text Fragments` reference is preserved exactly once in each tamdoma variant. Leg 4: four consult-issue SKILL.md files have no `Seed Grill Gate` substring and carry mtimes pre-dating the implementation pass; `.claude/workflow/issue-series-structure.md` has no git diff against HEAD; no framework source file outside `issues/` was touched in the recent worktree commits. Both checkouts confirm exactly one prefixed root (`D-merge-seed-grill-gate`); Duplicate-State Guard satisfied. Claude's independent cross-check confirms Codex's clean check pass; the implementation is merge-ready. No additional contract findings.
- 2026-05-21 - Review by Codex (Checker LLM: Codex (GPT-5; session label from system); addendum authored by Codex). Contract review found no required fixes. Verified the canonical workflow/gate payload in all four user-global target files, the shared gate hash, absence of forbidden capture sections, named out-of-scope headings, and no framework checkout diff outside this issue artifact. Advanced issue state to `D-merge-seed-grill-gate`.
