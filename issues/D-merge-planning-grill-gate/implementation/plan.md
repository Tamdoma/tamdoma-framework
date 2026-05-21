# Implementation Plan — Planning Grill Gate

## Inherited Intent Snapshot

- **Requested change**: Carry forward `planning/plan.md`'s locked decisions (D1 as refined to Option A, D2–D5, P1–P2, T1–T2) into the four user-global `consult-issue` skill files by adding one new normative `## Planning Grill Gate` section per file plus four small wire-in amendments per file: a single cross-reference sentence inside `## Standard Review Sequence`, one operation-label line inside `## Output Standard`, and conditional grill-mode dispatches inside `## Create Flow` (step 9) and `## Portable Seed Report Import Flow` (step 15). The four target files are `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`, `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md`, `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`, and `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md`.
- **Execution outcome sought**: After execution, all four consult-issue variants carry a durable, default-off, operator-invoked planning grill mode that runs once per planning phase before any independent planning position is written. The grill is **executed by the issue-creating agent** — whichever runner the operator invokes for `## Create Flow` or `## Portable Seed Report Import Flow` — and replaces the creating consultant's first-independent-position write for that single invocation. The grill sharpens the planning brief in place against operator-answered material fuzz and exits. When the operator does not invoke grill mode, every existing consult-issue behavior is unchanged byte-for-byte.
- **Why this implementation matters now**: The planning brief is locked under Option A. The framework's host codebase (the four user-global `consult-issue` skill files) is the correct surface because the gate modifies how a skill's workflow runs as a whole, not a self-contained reusable procedure callable from elsewhere — so the change belongs as inline `SKILL.md` text rather than a new subroutine under the skill-shape contract's subroutine pattern (`.claude/workflow/skill-shape-contract.md`). The change is skill-level consult workflow guidance inside the Workspace > Blueprint > Phase > Skill hierarchy, not a framework-runtime change (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`).
- **Constraints and exclusions**: Do not modify `## Plan Editing Rule`, `issue-series-structure.md`, the consultant file template, the seed file if present in the working tree, or the Tamdoma variants' `## Framework Context Anchor` / `## Per-Skill Anchor Map` / `## Activation And Fallback` / `## Anchor Capture Format` sections. Do not add any new subheading beyond `## Planning Grill Gate`. Do not insert a renumbered or prerequisite step ahead of any existing pass step. Do not introduce sequential single-question API behavior, per-question gating, or design-tree walking. Do not write the four edits into the framework checkout at `D:\Code\Tamdoma\tamdoma-framework\`; the framework checkout does not own these user-global skills. D3 variant-specific trigger wording is unchanged — the existing grounding contracts in each skill variant (framework grounding in the two Tamdoma variants, host-codebase grounding in the two base variants) are honored by the gate as written, with no new grounding requirements added by this issue.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The locked deliverables budget is exactly one new section plus four small amendments per file; do not exceed it.
- **Execution trigger**: Operator approval of this synthesized implementation plan promotes the issue root from `I-synth-planning-grill-gate` to `I-ready-planning-grill-gate` for the execute phase (`tamdoma-implement-issue` runs against this same plan).

## Implementation Scope

In scope:

- Insert one new `## Planning Grill Gate` section in each of the four target SKILL.md files. The section text carries the six gate contracts from planning Workstream A (firing, integration, exit, termination, invocation-and-skip, forbidden-pattern guard) plus the three D2 lane constraints. The section's trigger-position paragraph is variant-specific per D3; everything else is identical across the four files.
- Insert one cross-reference sentence inside each file's existing `## Standard Review Sequence` block, placed after the numbered pass steps and before the `Require exactly one rebuttal round before synthesis.` paragraph. The sentence describes the gate as an operator-invoked mode, never as a renumbered or prerequisite step.
- Insert one operation-label line `` - `planning grill pass` `` into each file's existing `## Output Standard` labels list, between `new issue creation` and `initial independent planning position` (chronological lifecycle order).
- Amend each file's `## Create Flow` step 9 (the consultant-file-write step) to be conditional on grill mode: when grill mode is active in the invocation, run the grill (per `## Planning Grill Gate`) in place of writing the first independent position and exit; otherwise, write or update the consultant file as today.
- Amend each file's `## Portable Seed Report Import Flow` step 15 (the consultant-file-write step) with the same conditional. The Claude-runner variants name `planning/claude.md` in both step 9 and step 15; the Codex-runner variants name `planning/codex.md`. The conditional wording is otherwise identical across runners.

Out of scope:

- Any edit to the Tamdoma variants' four framework-anchor sections.
- Any edit to `## Plan Editing Rule`.
- Any new subheading beyond `## Planning Grill Gate`.
- Any cross-reference to `## Locked Text Fragments` or `### Forbidden-term scan list` (the gate's forbidden-pattern paragraph is self-contained).
- Any edit to `issue-series-structure.md`.
- Any edit to the consultant file template inside `## Create Flow` step 7.
- Any edit to `## File Roles` (the per-runner `claude.md`-first vs. `codex.md`-first ordering is preserved).
- Any edit to `## Disagreement Walkthrough Standard`.
- Any edit to `## Attach Flow` — the grill does not fire from attach-flow invocations; the gate is tied to create / seed-import only.
- Any write to the framework checkout copy of these skills (if any exists under `D:\Code\Tamdoma\tamdoma-framework\`).

## Non-Goals

- Do not introduce a separate `grill.md`, `## Mutual Understanding` block, new file, or design-tree walker.
- Do not introduce a fixed round count, sequential single-question API, or per-question gating loop.
- Do not force the gate to fire on clean briefs; zero-question-batch termination is a valid run.
- Do not extend the gate to rebuttal addendums, synthesis passes, attach-flow non-initial passes, or any implementation-phase pass.
- Do not allow the grill to fire from `## Attach Flow` against an already-existing issue; the gate is wired into create / seed-import only.
- Do not add a cross-reference inside `## Plan Editing Rule`.
- Do not add any new grounding requirement to the gate; the existing variant-specific grounding contracts (D3 trigger wording, leveraging `## Framework Context Anchor` in the Tamdoma variants and the host-codebase paragraph in the base variants) are sufficient.

## Deliverables

- Four edited SKILL.md files (the four user-global paths above), each containing the new `## Planning Grill Gate` section and the four wire-in amendments.
- One verification artifact: a direct file-content read-back of each touched file confirming the six positive contract anchors, the cross-reference sentence, the new operation label, the two conditional dispatches in Create Flow / Seed Import Flow, and the byte-for-byte preservation of the Tamdoma framework-anchor sections.

## Surface Choice And Skill-Shape Fit

The gate's home is inline `SKILL.md` text in all four target files, not a new subroutine. The framework's skill-shape contract reserves subroutines for discrete execution procedures callable from multiple contexts; the gate modifies when and how the consult-issue workflow runs as a whole, which is a skill-wide workflow invariant rather than a callable procedure (`.claude/workflow/skill-shape-contract.md`). The four target files are user-global skill files under `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`; they are not indexed in the framework's `.claude/docs/reference-index.md` because they live outside the framework checkout (`.claude/docs/reference-index.md`). The active worktree rule applies to issue artifacts only; the four SKILL.md files are not issue artifacts, so the writes go to user-global absolute paths and are not rolled back by closing the worktree or merging the branch (`.claude/workflow/orchestrator.md`).

The Option A wiring choice places the grill inside `## Create Flow` and `## Portable Seed Report Import Flow` specifically — the two skill surfaces that already run a single agent (the issue-creating agent) and that already write the first consultant position in the same invocation. Replacing step 9 / step 15 with a conditional grill dispatch is the smallest change that preserves the single-agent single-invocation property the operator wants, without adding a new attach-flow code path or a new state machine.

## Canonical Gate Text (shared across all four files modulo D3 trigger paragraph)

The block below is the canonical source draft. Two trigger-position paragraphs are variant-specific per D3; the rest is byte-identical across the four files.

```markdown
## Planning Grill Gate

The planning grill gate is a single-consultant, operator-invoked mode that runs once per planning phase before any independent planning position is written. It sharpens the planning brief in place against operator-answered material fuzz.

**When the gate fires.** The gate is default-off. It fires only when the operator includes a grill-mode signal in a `consult-issue` invocation that runs `## Create Flow` or `## Portable Seed Report Import Flow` — example phrases: "grill the brief first," "do a planning grill pass," "grill the planning phase," "sharpen the brief." When no grill-mode signal is present, the create flow or seed-import flow runs as today (the creating consultant writes its own first independent position in the same invocation per step 9 / step 15). When the signal is present, the creating consultant runs the grill in place of writing its first independent position. Only one grill runs per planning phase, and it is always run by the issue-creating agent — the runner the operator invoked to run create flow or seed-import flow.

**Trigger position.**
[Tamdoma variants only — replace the bracketed line with this paragraph:] The grill mode fires after framework grounding, phase-brief reading, and relevant host-codebase context — after the consultant has read `.claude/docs/reference-index.md`, the linked docs and live `.claude/` surfaces relevant to the issue, the phase brief, and the host-codebase patterns that ground the recommendation.
[Base variants only — replace the bracketed line with this paragraph:] The grill mode fires after phase-brief reading and relevant host-codebase context — after the consultant has read the phase brief and grounded in the host codebase's modules, conventions, and extension points.

**What the gate does.** The consultant scans the planning brief for material fuzz against five consequence surfaces — scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture. When material fuzz remains, the consultant asks the operator a batched set of questions in one turn, grouped by category. The consultant does not use a sequential single-question API; does not use per-question gating loops; does not walk a design tree of follow-up questions. Question batching by category within a single turn is the only in-grill parallelism.

**Authorized `plan.md` edit lane during the grill.** The consultant in grill mode is authorized to write operator answers into `plan.md` in place, scoped by three explicit constraints:

1. Edits are limited to the brief's existing content sections (scope, decision triggers, acceptance criteria, non-goals, constraints) — integrating operator answers as sharpened wording inside those sections, per the existing `## Plan Editing Rule`.
2. One neutral one-line entry per grill round may be appended to the brief's existing `## Addendum Log` section.
3. No new subheading is introduced anywhere — not in `plan.md`, not in `claude.md`, not in `codex.md`, not in the seed file.

**Termination.** Termination is self-attested: the consultant declares the grill complete when no remaining material fuzz threatens any of the five consequence surfaces. The same five-surface list serves as both the scanning prompt ("is there ambiguity in any of these surfaces?") and the termination test ("does any remaining fuzz still threaten one of these surfaces?"). There is no minimum-batch floor; zero-question-batch termination is a valid run on a clean brief.

**Mid-grill operator short-circuit.** The operator may short-circuit the grill at any time with natural language — example phrases: "that's enough," "fast path from here," "skip the rest." The consultant honors the short-circuit, writes any sharpening gathered so far (if any), appends the addendum-log entry, and exits.

**Exit.** The consultant in grill mode exits without writing a consultant position to `claude.md` or `codex.md` — the grill replaces step 9 of `## Create Flow` or step 15 of `## Portable Seed Report Import Flow` for the invocation that triggered it. After the grill pass completes, the operator launches separate `consult-issue` invocations — serially, in parallel, or one at a time — to obtain both consultants' first independent positions against the now-sharpened `plan.md`. Both first independent positions are written against the same sharpened input, with no information asymmetry from the live grilling exchange.

**Scope of application.** The grill gate applies only to initial planning position passes invoked through `## Create Flow` or `## Portable Seed Report Import Flow`. It does not fire on rebuttal addendums, on synthesis passes, on `## Attach Flow` invocations against an already-existing issue, or on any implementation-phase pass.
```

Two notes on the canonical text above:

- The bracketed `[Tamdoma variants only ...]` / `[Base variants only ...]` lines are scaffolding — only the variant-appropriate paragraph appears in each file's actual executed text.
- The gate text does not assert framework grounding for the base variants. The base variants lack the `## Framework Context Anchor` block, so a "docs-first counterpart" claim would be fiction (T1). The opening paragraph is variant-neutral; the variant-specific framework-grounding wording is confined to the Tamdoma trigger paragraph.

## Canonical Cross-Reference Sentence (identical across all four files)

```markdown
The operator may invoke `planning grill pass` mode before any initial planning position pass (steps 1 and 2 above) to sharpen the planning brief in place against operator-answered material fuzz — see `## Planning Grill Gate` for the gate's full contract. The gate is default-off; when not invoked, the consultant runs the initial planning position pass as listed above.
```

Placement: standalone paragraph after the numbered steps 1–5, immediately before the existing `Require exactly one rebuttal round before synthesis.` paragraph. The sentence is grammatically a description of an operator-invoked mode, not a numbered step; it does not modify any existing pass step and does not insert a prerequisite step ahead of step 1.

## Canonical Operation Label Line (identical across all four files)

```markdown
- `planning grill pass`
```

Placement: between `` - `new issue creation` `` and `` - `initial independent planning position` `` in each file's `## Output Standard` labels list (chronological lifecycle order).

## Canonical Create Flow Step 9 Amendment

The two Claude-runner variants' current text (in both base and Tamdoma):

```markdown
9. Write or update `planning/claude.md`.
```

Replaced with:

```markdown
9. If the operator's invocation message included a planning-grill signal (see `## Planning Grill Gate`), run the grill in place of this step and exit. Otherwise, write or update `planning/claude.md`.
```

The two Codex-runner variants' current text:

```markdown
9. Write or update `planning/codex.md`.
```

Replaced with:

```markdown
9. If the operator's invocation message included a planning-grill signal (see `## Planning Grill Gate`), run the grill in place of this step and exit. Otherwise, write or update `planning/codex.md`.
```

The conditional preserves the step's normal behavior with a clearly-marked exception. The step number stays 9; no renumbering of subsequent steps.

## Canonical Portable Seed Report Import Flow Step 15 Amendment

The two Claude-runner variants' current text:

```markdown
15. Write or update `planning/claude.md`.
```

Replaced with:

```markdown
15. If the operator's invocation message included a planning-grill signal (see `## Planning Grill Gate`), run the grill in place of this step and exit. Otherwise, write or update `planning/claude.md`.
```

The two Codex-runner variants' current text:

```markdown
15. Write or update `planning/codex.md`.
```

Replaced with:

```markdown
15. If the operator's invocation message included a planning-grill signal (see `## Planning Grill Gate`), run the grill in place of this step and exit. Otherwise, write or update `planning/codex.md`.
```

Step number stays 15; no renumbering of subsequent steps.

## Risks

Severity-ordered consolidated risk list, folding both consultants' independent risk lists into one set, with Option A specifics added.

### R1 — User-global write target is permanent and cross-project (Medium)

The four target files live under `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\` — user-global skill folders that affect every project using the consult-issue or tamdoma-consult-issue variant after the edit lands. Closing the worktree or merging the issue branch does not roll the edits back. This is the issue's deliberate outcome, not a regression. The implementation agent must not attempt to write the four edits into the framework checkout copy at `D:\Code\Tamdoma\tamdoma-framework\`; the framework checkout does not own these user-global skills.

### R2 — Stale placeholder implementation plan was a synthesis blocker (Medium — closed by this synthesis)

The pre-synthesis `implementation/plan.md` carried only "Pending planning synthesis." across every section. This synthesis pass rewrote the placeholder into the present execution-grade contract, so `tamdoma-implement-issue` has something real to execute against. No further action needed; flagged here so the addendum log records the rewrite.

### R3 — Parallelism-regression wording trap (Medium)

A cross-reference sentence that says "at the head of each initial pass," "before any pass below," "as the first step of," or any other wording that frames the grill as an automatic prerequisite would silently reintroduce the parallel-consultation race that planning decision D1 was designed to eliminate. The canonical cross-reference sentence above is safe as written because it describes a separate operator-invoked mode (`may invoke ... mode`), not a prerequisite step. The implementation agent must reject any rewording during execution that converts the sentence into a renumbered or prerequisite step.

### R4 — Variant-fiction risk (Medium)

The base variants do not carry the Tamdoma `## Framework Context Anchor` block; they only ground in the host codebase. Any wording inside the base variants' new gate section that claims the grill is "the operator-intent counterpart to the docs-first grounding methodology already applied to framework documentation" is variant-fiction (T1). The canonical gate text above keeps the opener variant-neutral and confines the framework-grounding language to the Tamdoma trigger paragraph; the implementation agent must preserve that asymmetry during execution.

### R5 — Create Flow / Seed Import Flow conditional anchor disambiguation (Medium)

The Create Flow step 9 and Seed Import Flow step 15 anchors share the same canonical wording (`Write or update \`planning/<consultant>.md\`.` within each file's Claude-runner or Codex-runner variant). This means the literal anchor string appears at least twice per file (once in Create Flow, once in Seed Import Flow). The implementation agent must use context-disambiguated anchors when running the surgical edits — anchoring on enough surrounding text (e.g., the preceding `8. Read the new ...` or `14. Read the new ...` line, plus the following `10. Keep the issue root ...` or `16. Keep the issue root ...` line) so the editing primitive matches the correct occurrence. Both occurrences are amended with the same conditional pattern, but they live in different flows and must be edited as separate operations.

### R6 — Anchor-string drift between files could break uniform anchor matching (Low-Medium)

The pre-edit Read passes during planning and implementation consultation confirmed that the three primary anchor strings (`## Start Gate`, `Require exactly one rebuttal round before synthesis.`, the two-line `` `new issue creation` `` + `` `initial independent planning position` `` label block) appear in identical form in all four files. The four files have small per-runner authoring differences in `## Standard Review Sequence`'s introductory prose, but those differences are upstream of the proposed anchors. The implementation agent must verify the exact anchor matches in each file via a fresh Read before the edit pass — both editing tools (Claude's `Edit` and Codex's `apply_patch`) require unique anchor matches.

### R7 — Forbidden-pattern leakage from the upstream source (Low-Medium)

The Tamdoma variants' `## Framework Context Anchor` paragraph references the upstream `grill-with-docs` pattern and explicitly excludes its forced user-interview mechanics. The implementation agent must not import the source's sequential single-question API, per-question gating, or design-tree walking into the new gate text. The canonical gate text above carries the forbidden-pattern paragraph inline (sequential single-question API, per-question gating, design-tree walking) without referencing the planning brief's `## Locked Text Fragments` list, so this risk is mitigated as long as the implementation agent uses the canonical gate text verbatim.

### R8 — `## Output Standard` label-list chronological placement (Low-Medium)

The existing label list runs chronologically through the issue lifecycle. Inserting `planning grill pass` between `new issue creation` and `initial independent planning position` preserves the chronological flow because the grill, when invoked, runs before the position-writing pass. Inserting it elsewhere (e.g., bottom of the list) is defensible as additive-at-bottom but breaks the chronological read. The canonical placement above is the locked choice.

### R9 — Cross-reference sentence placement could read as a new pass step (Low)

The canonical cross-reference sentence sits as a standalone paragraph between the numbered pass steps and the `Require exactly one rebuttal round before synthesis.` paragraph. Its grammatical form ("The operator may invoke ...") describes an operator-invoked mode, not a numbered step. The implementation agent must keep the canonical wording and must not renumber it as step 0, step 6, or any inline bullet under step 1.

### R10 — Read-before-edit ordering across four files (Low)

Both runners' editing primitives enforce a read-before-write check per file per session. The implementation pass should begin by reading all four target files in one parallel batch, then run the surgical edits per file in subsequent batches. This eliminates serial round-trips and confirms the anchor strings remain uniform at execution time.

## Ordered Execution Structure

The workstreams below carry forward planning Workstreams A–E and add two execution-grade workstreams (F: regression sub-checklist; G: rollout notes). The implementation pass should be runner-neutral: Claude uses its `Edit` operation, Codex uses its `apply_patch` operation; both make five surgical edits per target file, in any order that preserves the anchor uniqueness within each file. Twenty surgical edits in total, executable as four per-file groups.

### Workstream A — Compose the canonical gate text once

- [x] Adopt the canonical gate text from this plan's `## Canonical Gate Text` section as the source draft.
- [x] Verify the gate text carries all six contracts: (1) firing (single-consultant grill mode, operator-invoked, once per planning phase, default-off, by the issue-creating agent during `## Create Flow` or `## Portable Seed Report Import Flow`); (2) what the gate does (batched-question grilling by the issue-creating agent in place of writing its first independent position); (3) authorized `plan.md` edit lane with three explicit constraints; (4) self-attested five-surface termination test; (5) natural-language invocation signal and mid-grill short-circuit; (6) forbidden-pattern guard (no sequential single-question API, no per-question gating, no design-tree walking; question batching by category within a turn is the only in-grill parallelism).
- [x] Prepare two variant-specific trigger-position paragraphs per D3: Tamdoma trigger ("after framework grounding, phase-brief reading, and relevant host-codebase context") and base trigger ("after phase-brief reading and relevant host-codebase context").
- [x] Confirm the gate text introduces NO new subheading beyond `## Planning Grill Gate` itself.
- [x] Confirm the gate text introduces NO cross-reference to `## Locked Text Fragments` or any `### Forbidden-term scan list` heading.
- [x] Confirm the gate's opening paragraph is variant-neutral — no "docs-first counterpart" wording in the base variants.

### Workstream B — Compose the wire-in fragments once

- [x] Adopt the `## Standard Review Sequence` cross-reference sentence from this plan's `## Canonical Cross-Reference Sentence` section.
- [x] Confirm the cross-reference sentence is a standalone paragraph (not a renumbered step) and does not modify any existing pass step.
- [x] Adopt the `## Output Standard` operation-label line from this plan's `## Canonical Operation Label Line` section.
- [x] Confirm the label insertion position is between `` - `new issue creation` `` and `` - `initial independent planning position` `` (chronological-lifecycle order).
- [x] Adopt the `## Create Flow` step 9 amendment from this plan's `## Canonical Create Flow Step 9 Amendment` section. Use the Claude-runner consultant filename (`planning/claude.md`) for the two Claude-runner variants and the Codex-runner consultant filename (`planning/codex.md`) for the two Codex-runner variants.
- [x] Adopt the `## Portable Seed Report Import Flow` step 15 amendment from this plan's `## Canonical Portable Seed Report Import Flow Step 15 Amendment` section. Use the runner-appropriate consultant filename in the same way.
- [x] Confirm the two conditional amendments preserve the step number (no renumbering) and the original consultant-file-write semantics under the `Otherwise, ...` branch.

### Workstream C — Per-file read pass (read-before-edit guard)

- [x] Read `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` in the current session (Claude-runner base).
- [x] Read `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md` in the current session (Claude-runner Tamdoma).
- [x] Read `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` in the current session (Codex-runner base).
- [x] Read `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md` in the current session (Codex-runner Tamdoma).
- [x] Verify each file's `## Start Gate` heading anchor appears exactly once.
- [x] Verify each file's `Require exactly one rebuttal round before synthesis.` anchor appears exactly once.
- [x] Verify each file's `` `new issue creation` `` + `` `initial independent planning position` `` two-line label anchor appears exactly once.
- [x] Verify each file's `## Create Flow` step 9 anchor (`9. Write or update \`planning/<consultant>.md\`.`) appears exactly once inside Create Flow.
- [x] Verify each file's `## Portable Seed Report Import Flow` step 15 anchor (`15. Write or update \`planning/<consultant>.md\`.`) appears exactly once inside Portable Seed Report Import Flow.
- [x] Note that step 9 and step 15 share the same consultant-file-write text inside each file — the editing primitive must use context disambiguation (surrounding step numbers or step neighbors) so each amendment lands in the correct flow.
- [x] Verify each file's `## Standard Review Sequence` heading is immediately followed by `## Start Gate` (this is the current live-file layout; the new section's insertion point depends on it).
- [x] Recommend running the four Reads in one parallel batch.

### Workstream D — Per-file surgical edit batch (five edits × four files)

The five surgical edits per file are:

1. **Insert the new `## Planning Grill Gate` section.** Anchor: the existing `## Start Gate` heading. Operation: insert the canonical gate text (with the variant-appropriate trigger paragraph) immediately above `## Start Gate`, separated by a blank line on each side. If a future local copy has drifted such that `## Start Gate` is no longer the immediate next heading after `## Standard Review Sequence`, place the new section between `## Standard Review Sequence` and whichever existing section now sits there, preserving the Tamdoma anchor block in the two Tamdoma variants. This guidance is based on the current live-file inspection of all four files.
2. **Insert the cross-reference sentence.** Anchor: the existing sentence `Require exactly one rebuttal round before synthesis.` at the end of `## Standard Review Sequence`. Operation: insert the canonical cross-reference sentence as a standalone paragraph immediately before that anchor, separated by a blank line on each side.
3. **Insert the operation-label line.** Anchor: the two consecutive lines `` - `new issue creation` `` followed by `` - `initial independent planning position` `` in `## Output Standard`. Operation: insert `` - `planning grill pass` `` as a new bullet between those two lines.
4. **Replace the Create Flow step 9 line.** Anchor: the `9. Write or update \`planning/<consultant>.md\`.` line inside `## Create Flow`, disambiguated by context (e.g., the preceding `8. Read the new \`planning/plan.md\` first.` line). Operation: replace the matched line with the canonical Create Flow step 9 amendment (`If the operator's invocation message included a planning-grill signal ... Otherwise, write or update \`planning/<consultant>.md\`.`).
5. **Replace the Portable Seed Report Import Flow step 15 line.** Anchor: the `15. Write or update \`planning/<consultant>.md\`.` line inside `## Portable Seed Report Import Flow`, disambiguated by context (e.g., the preceding `14. Read the new \`planning/plan.md\` first.` line). Operation: replace the matched line with the canonical step 15 amendment.

Per-file execution:

- [x] File 1 (`C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`, base): apply edits 1 (with base trigger paragraph), 2, 3, 4, and 5 using the runner's local editing primitive. Consultant filename is `planning/claude.md`.
- [x] File 2 (`C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md`, Tamdoma): same five edits with the Tamdoma trigger paragraph in edit 1. Consultant filename is `planning/claude.md`.
- [x] File 3 (`C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`, base): same five edits as File 1 but with consultant filename `planning/codex.md` in edits 4 and 5.
- [x] File 4 (`C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md`, Tamdoma): same five edits as File 2 but with consultant filename `planning/codex.md` in edits 4 and 5.
- [x] Recommend running the twenty edits as four per-file groups of five (per-file grouping keeps anchor disambiguation simple); the four groups can run in parallel batches subject to the runner's tool semantics.

### Workstream E — Verification by direct file-content read

- [x] Read each of the four touched SKILL.md files post-edit and confirm the new `## Planning Grill Gate` heading appears exactly once per file.
- [x] Confirm each touched file contains all six positive contract anchors: `default-off`, `five consequence surfaces`, `without writing a consultant position`, `no new subheading`, `natural language`, `single-question API`.
- [x] Confirm each touched file's `## Planning Grill Gate` section mentions `## Create Flow` and `## Portable Seed Report Import Flow` by name in the "When the gate fires" and "Exit" paragraphs.
- [x] Confirm each touched file's `## Standard Review Sequence` contains the cross-reference anchor `operator may invoke ` followed by `` `planning grill pass` ``. Must appear exactly once per file inside `## Standard Review Sequence`.
- [x] Confirm each touched file's `## Output Standard` contains `` - `planning grill pass` `` exactly once, between `` - `new issue creation` `` and `` - `initial independent planning position` ``.
- [x] Confirm each touched file's `## Create Flow` step 9 begins with `If the operator's invocation message included a planning-grill signal` and ends with the runner-appropriate `Otherwise, write or update \`planning/<consultant>.md\`.` clause.
- [x] Confirm each touched file's `## Portable Seed Report Import Flow` step 15 follows the same conditional pattern with the same runner-appropriate consultant filename.
- [x] Confirm Create Flow step numbering is preserved (steps 1–11 in the same order, with step 9 amended in place).
- [x] Confirm Portable Seed Report Import Flow step numbering is preserved (steps 1–17 in the same order, with step 15 amended in place).
- [x] For the two Tamdoma variants, confirm by direct read that `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` are byte-for-byte unchanged versus the Workstream C snapshots.
- [x] Confirm no file gained any heading other than `## Planning Grill Gate`. A heading-list diff against the Workstream C snapshots should show exactly that one new heading per file.
- [x] Confirm `## Plan Editing Rule` is unchanged in all four files.
- [x] Confirm the consultant file template inside `## Create Flow` step 7 is unchanged in all four files.
- [x] Confirm `## Attach Flow` is unchanged in all four files — the grill is wired into create / seed-import only.
- [x] Confirm the framework checkout copy of these skills (if any exists under `D:\Code\Tamdoma\tamdoma-framework\`) is NOT modified; the framework checkout does not own these user-global skills (`.claude/docs/reference-index.md`).
- [x] Verification stance: direct file-content read of all four user-global target paths. The framework's reference-index has no `Related Docs` row for these files, so reference-index coverage cannot serve as proxy verification.

### Workstream F — Regression sub-checklist (preservation guards)

- [x] No edit touches `issue-series-structure.md` in either checkout.
- [x] No edit adds a cross-reference inside `## Plan Editing Rule` in any of the four target files.
- [x] No edit touches the four Tamdoma framework-anchor sections in either Tamdoma variant.
- [x] No edit touches the consultant file template in `## Create Flow` step 7 in any of the four target files.
- [x] No edit touches the file-role descriptions in `## File Roles` in any of the four target files (the per-runner `claude.md`-first vs. `codex.md`-first ordering inside `## File Roles` is preserved).
- [x] No edit touches `## Disagreement Walkthrough Standard` in any of the four target files.
- [x] No edit touches `## Attach Flow` in any of the four target files. The grill does not fire from attach-flow invocations against an already-existing issue.
- [x] The aggregate edit cost stays at exactly one new section plus four small amendments per file. No fifth amendment per file.
- [x] **Anti-pattern guard (parallelism-regression wording)**: No execution-time rewording of the cross-reference sentence introduces "at the head of each initial pass," "before any pass below," "as the first step of," or any wording that frames the grill as an automatic prerequisite to a numbered consultant pass step. The canonical wording ("The operator may invoke `planning grill pass` mode ...") must be preserved.
- [x] **Anti-pattern guard (no new grounding requirements)**: No execution-time rewording of the gate text adds new grounding requirements beyond what the variant-specific D3 trigger paragraph already names. The Tamdoma variants leverage the existing `## Framework Context Anchor` block; the base variants leverage the existing host-codebase grounding paragraph. The gate does not introduce any new grounding contract.
- [x] **Seed-file preservation (conditional)**: If `issues/P-draft-planning-grill-gate.md` exists in either checkout's working tree or index at execution time, verify the edit pass did not touch it. The pre-import seed report was a transient pre-planning artifact; whether or not it is present today, no edit in this implementation pass should write to it.

### Workstream G — Rollout notes

- [x] Acknowledge that the four user-global skill files affect every project using the consult-issue or tamdoma-consult-issue variant after the edit lands. There is no per-project gating mechanism for skill behavior; the gate is default-off, so post-edit behavior of any invocation that does not include a grill-mode signal remains byte-identical to today (`.claude/docs/framework-overview.md`).
- [x] Acknowledge that the issue-folder writes (claude.md, plan.md, etc.) continue to go into the active worktree per the active worktree rule, while the four SKILL.md edits go to user-global absolute paths outside the worktree (`.claude/workflow/orchestrator.md`).
- [x] Acknowledge that under Option A, a grill-mode invocation costs the operator one extra `consult-issue` invocation compared to today: the create-or-seed-import invocation runs the grill instead of writing the first independent position, so the operator runs separate invocations afterward for both consultants' first independent positions. The trade-off is that both first independent positions are written against the same sharpened brief with no information asymmetry from the live grilling exchange.
- [x] After this synthesis is approved, the issue root advances from `I-synth-planning-grill-gate` to `I-ready-planning-grill-gate` for the execute phase; `tamdoma-implement-issue` runs against this same plan.
- [x] After the four-file edit and verification pass complete, the issue root advances to `C-ready-planning-grill-gate` for the check phase.
- [x] No follow-up cleanup is needed for the four-file edit itself; the new `## Planning Grill Gate` section and the conditional dispatches are permanent skill surfaces.

## Review Addendum

- Last review date: 2026-05-21
- Checked by agent: Claude (re-check confirming Codex's earlier check pass)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-planning-grill-gate
- Summary: Clean re-check confirming the merge-ready verdict. All twenty surgical edits applied correctly across the four user-global SKILL.md files. Six positive contract anchors verified per file. Cross-reference sentence, operation label, and Create Flow / Portable Seed Report Import Flow step amendments verified per file with runner-appropriate consultant filenames. Tamdoma framework-anchor sections byte-for-byte unchanged. Base variants' gate openings remain variant-neutral (R4 variant-fiction guard satisfied). No forbidden-pattern leakage. No findings.

### Fix Checklist

- [x] No required fixes identified.

## Regression Checklist

Captured under Workstream F above. The execution pass should treat Workstream F as the regression-test contract.

## Rollout Notes

Captured under Workstream G above. The change has no per-project gating mechanism and no rollback knob; the default-off semantics keep unchanged invocations byte-identical to today's behavior.

## Done Means

The implementation phase is done when:

- All four target SKILL.md files contain the new `## Planning Grill Gate` section with the six positive contract anchors verified by direct read, plus explicit references to `## Create Flow` and `## Portable Seed Report Import Flow` in the When-the-gate-fires and Exit paragraphs.
- Each file's `## Standard Review Sequence` contains the canonical cross-reference sentence as a standalone paragraph, not a renumbered step.
- Each file's `## Output Standard` contains `` - `planning grill pass` `` between `new issue creation` and `initial independent planning position`.
- Each file's `## Create Flow` step 9 and `## Portable Seed Report Import Flow` step 15 carry the canonical conditional dispatch with the runner-appropriate consultant filename.
- Step numbering is preserved in both Create Flow and Portable Seed Report Import Flow.
- The Tamdoma variants' four framework-anchor sections are byte-for-byte unchanged.
- `## Plan Editing Rule`, the consultant file template, `## File Roles`, `## Attach Flow`, `## Disagreement Walkthrough Standard`, and `issue-series-structure.md` are unchanged.
- The aggregate edit cost is exactly one new section plus four small amendments per file.
- The verification pass under Workstream E records direct file-content reads of all four user-global target paths.
- Operator approval of the executed change advances the issue root to `C-ready-planning-grill-gate`.

## Framework Anchors

### Skills

- None consulted from the framework checkout's own `.claude/skills/` tree at synthesis. The four target SKILL.md files live in user-global skill folders and were read as evidence rather than as framework anchors.

### Documentation

- `.claude/docs/reference-index.md` — confirmed at synthesis that the four target SKILL.md files have no `Related Docs` row in the framework's reference index, so verification must be direct file-content read.
- `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` — vocabulary anchoring for the Workspace > Blueprint > Phase > Skill hierarchy and for the default-off rollout posture.

- `.claude/docs/validation.md` and `.claude/docs/naming-convention.md` - review-time grounding for deterministic verification posture and naming/placement drift checks.

### Workflow

- `.claude/workflow/orchestrator.md` — confirmed at synthesis that the active worktree rule applies to issue artifacts only; the four user-global SKILL.md edits are outside the worktree write target.
- `.claude/workflow/skill-shape-contract.md` — confirmed at synthesis that the gate is skill-wide workflow behavior, not a callable subroutine, so inline `SKILL.md` text is the right surface.

### Principles

- `.claude/skills/_principles/principles-test.md` and `.claude/skills/_principles/principles-meta.md` - review-time grounding for severity-ordered contract review and skill-surface fit.

### Root Artifacts

- None directly consulted at synthesis beyond the four target SKILL.md files (named under Implementation Scope).

## Doc/Code Tensions

None observed during the implementation grounding pass. Planning T1 (base variants lack the Tamdoma `## Framework Context Anchor` block) and T2 (the gate opens a new `plan.md` edit lane that the legacy `## Plan Editing Rule` did not anticipate) are ratified upstream in `planning/plan.md` and inherited here without re-litigation. The canonical gate text honors both: the trigger paragraph is variant-specific to honor T1, and the three explicit lane constraints inside the gate are the sole authorization surface for the new `plan.md` edit lane to honor T2.

Check-phase review found no additional doc/code tensions.

## Addendum Log

- 2026-05-21 - Claude re-check pass (`tamdoma-check-issue` in the worktree) confirms the no-findings result and merge-readiness. Independently verified per file: exactly one new `## Planning Grill Gate` heading positioned between `## Standard Review Sequence` and `## Start Gate`; all six positive contract anchors present (`default-off`, `five consequence surfaces`, `without writing a consultant position`, `no new subheading`, `natural language`, `single-question API`); cross-reference sentence as standalone paragraph with canonical operator-may-invoke wording (no parallelism-regression phrasing); `planning grill pass` label inserted between `new issue creation` and `initial independent planning position` in `## Output Standard`; Create Flow step 9 and Portable Seed Report Import Flow step 15 carry the canonical conditional dispatch with runner-appropriate consultant filename (`planning/claude.md` for Claude-runner variants, `planning/codex.md` for Codex-runner variants); Create Flow steps 1–11 and Portable Seed Report Import Flow steps 1–17 preserved in number and order; Tamdoma framework-anchor sections (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`) byte-for-byte unchanged; `## Plan Editing Rule`, consultant file template, `## File Roles`, `## Attach Flow`, and `## Disagreement Walkthrough Standard` unchanged. Folder rename `C-ready-planning-grill-gate` → `D-merge-planning-grill-gate` already applied in both checkouts. Checked by agent: Claude. Checker LLM: Claude Opus 4.7 (1M context). Addendum authored by: Claude.

- 2026-05-21 - Codex review pass (`tamdoma-check-issue`) found no contract findings and marked the issue merge-ready. Checked by agent: Codex. Checker LLM: Codex session (model label not exposed in session). Addendum authored by: Codex.

- 2026-05-20 — Placeholder file created during portable seed import.
- 2026-05-21 — Wrote initial independent implementation positions (Codex and Claude) from the locked planning brief, and wrote both owned rebuttal addendums. Both consultants converged on the four-file SKILL.md edit shape; no real implementation-shape fork remained for synthesis to escalate.
- 2026-05-21 — Synthesized the implementation plan (first pass). Folded Codex's framework-vocabulary framing of the change as "skill-level consult workflow guidance, not a framework-runtime change" into `## Inherited Intent Snapshot` and added `## Surface Choice And Skill-Shape Fit` to record the SKILL.md-vs-subroutine surface-choice rationale. Adopted Claude's canonical gate-text draft, canonical cross-reference sentence, and canonical operation-label line. Applied four tightenings from Codex's rebuttal: (1) removed the "docs-first counterpart" opener phrase from the shared gate text so the base variants do not claim framework grounding; (2) reworded the gate's exit paragraph from "After the operator accepts the sharpened brief" to "After the grill pass completes"; (3) rewrote the execution plan in tool-neutral terms ("surgical edits per file" using each runner's local editing primitive); (4) stated the `## Start Gate`-as-immediate-anchor guidance as "based on current live-file inspection" with a drift-fallback. Consolidated risks into a nine-item list R1–R9.
- 2026-05-21 — Re-synthesized post-operator-Option-A refinement. The grill is now executed by the issue-creating agent — whichever runner the operator invokes to run `## Create Flow` or `## Portable Seed Report Import Flow`. The grill replaces step 9 of `## Create Flow` and step 15 of `## Portable Seed Report Import Flow` for the invocation that triggered it; the consultant exits without writing its first independent position. Two new canonical sections added (`## Canonical Create Flow Step 9 Amendment`, `## Canonical Portable Seed Report Import Flow Step 15 Amendment`). The canonical gate text's "When the gate fires" paragraph rewritten to tie the gate-mode signal to create / seed-import invocations; the "Exit" paragraph rewritten to name the step-9/step-15 replacement and the no-information-asymmetry property. The "Scope of application" paragraph extended to exclude attach-flow invocations explicitly. Implementation Scope, Non-Goals, Deliverables, and Done Means expanded to cover the two new wire-in surfaces. Risks list grew to ten items (R5 added for Create Flow / Seed Import Flow anchor disambiguation). Workstream B expanded with the two new wire-in fragments. Workstream C expanded with two new pre-edit Read verification items. Workstream D updated from three edits per file to five edits per file (twelve total → twenty total). Workstream E verification anchors expanded. Workstream F regression checklist expanded with the attach-flow preservation guard and the no-new-grounding-requirements anti-pattern guard. Workstream G rollout notes acknowledge the one extra `consult-issue` invocation cost Option A introduces. D3 variant-specific trigger wording is unchanged — the existing grounding contracts in each skill variant (framework grounding in Tamdoma, host-codebase grounding in base) are honored by the gate as written, with no new grounding requirements added.
