# Position

The planning brief (`planning/plan.md`) locks every fork that affects the execution surface: D1 (single-consultant operator-invoked grill mode), D2 (three explicit lane constraints inside the gate text, no `## Plan Editing Rule` cross-reference), D3 (variant-specific "after grounding" trigger wording), D4 (single five-surface termination list), D5 (natural-language invocation and mid-grill short-circuit), P1 (inspect live `## Standard Review Sequence` for wire-in placement), and P2 (new section deliverable required). Doc/Code tensions T1 and T2 are ratified. The implementation surface is therefore well-defined and the execution path is a four-file edit with three surgical changes per file. No execution decision survives that needs re-litigating at the implementation-planning round.

Live-file inspection of the four target SKILL.md files confirms two execution-relevant facts: (a) the consultant pass order is identical across all four files — initial Codex pass at step 1, initial Claude pass at step 2, with the rebuttal and synthesis steps following uniformly — so the runner-variant labels in the planning brief describe **file ownership only**, not pass order, and the gate's wire-in placement does not vary by runner; (b) `## Standard Review Sequence` is immediately followed by `## Start Gate` in all four files, so the new `## Planning Grill Gate` section slots cleanly between those two headings without any other section reorganization. The Tamdoma variants carry `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` at the top of the file, well above `## Standard Review Sequence`, so the gate's insertion target sits structurally below the framework-anchor sections and no edit comes near them.

The one real execution hazard is that the four target files live outside the framework checkout, under `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\` — user-global skill folders that are not indexed in `.claude/docs/reference-index.md` (`.claude/docs/reference-index.md`). The implementation phase will permanently modify user-global skill files, which affects every project using the four consult-issue variants thereafter. This is the issue's deliberate outcome, not a regression risk, but the implementation agent needs to know up-front that these writes are not scoped to the active worktree and do not roll back when the worktree is closed or merged. The active worktree rule (`.claude/workflow/orchestrator.md`) applies to issue artifacts (consult/plan files); the four SKILL.md files are not issue artifacts.

# Recommended Direction

Execute the four-file edit as **one parallel batch of three Edit operations per file** (twelve Edit calls total, four parallel groups of three). The three operations per file are: (1) insert the new `## Planning Grill Gate` section between `## Standard Review Sequence`'s closing paragraph and the `## Start Gate` heading; (2) add a single cross-reference sentence at the end of `## Standard Review Sequence`'s numbered-step block (placed before the existing "Require exactly one rebuttal round..." paragraph); (3) insert the `planning grill pass` operation label into the `## Output Standard` labels list, between `new issue creation` and `initial independent planning position`. The four files are disjoint, so the four per-file edit groups can run as one parallel batch in a single message.

## Per-file target paths and edit anchors

The four target paths are user-global skill files; absolute paths required since the active worktree is in a separate location:

- File 1 — `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` (Claude-runner base; no framework-anchor wrapping)
- File 2 — `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md` (Claude-runner Tamdoma; framework-anchor sections present at the top, untouched)
- File 3 — `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` (Codex-runner base; no framework-anchor wrapping)
- File 4 — `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md` (Codex-runner Tamdoma; framework-anchor sections present at the top, untouched)

The insertion anchor for Edit operation 1 (new section) is the literal `\n## Start Gate\n` heading in each file — appears exactly once in each of the four files, so `old_string` for the Edit can be `\n## Start Gate\n` paired with `new_string` of `\n## Planning Grill Gate\n\n<gate body>\n\n## Start Gate\n`. This places the new section immediately above `## Start Gate` and immediately below the existing `## Standard Review Sequence` content without disturbing either neighboring section.

The insertion anchor for Edit operation 2 (cross-reference sentence) is the literal text `Require exactly one rebuttal round before synthesis.` — appears exactly once in each of the four files, at the end of `## Standard Review Sequence`. Pair `old_string` with that sentence and `new_string` with the new cross-reference sentence followed by a blank line and then the original "Require exactly one rebuttal round..." sentence; the cross-reference lands between the numbered steps and the rebuttal-round rule, which is the natural position-flow placement.

The insertion anchor for Edit operation 3 (operation label) is the literal text `- \`new issue creation\`\n- \`initial independent planning position\`` — appears exactly once in each file. Pair `old_string` with those two lines and `new_string` with the same two lines plus `- \`planning grill pass\`` inserted between them. This places the new label in chronological lifecycle order, before the position-writing labels.

## Proposed gate text (shared across all four files modulo D3 trigger wording)

The gate text below carries all six Workstream A contracts (firing, integration, exit, termination, invocation-and-skip, forbidden-pattern guard) plus the three D2 lane constraints. Two trigger-position paragraphs are variant-specific per D3; everything else is identical across the four files.

```markdown
## Planning Grill Gate

The planning grill gate is a single-consultant, operator-invoked mode that runs once per planning phase before any independent planning position is written. It sharpens the planning brief in place against operator answers; it is the operator-intent counterpart to the docs-first grounding methodology already applied to framework documentation.

**When the gate fires.** The gate is default-off. It fires only when the operator includes a grill-mode signal in the consult-issue invocation message — example phrases: "grill the brief first," "do a planning grill pass," "grill the planning phase," "sharpen the brief." When no grill-mode signal is present, the consultant runs the standard initial planning position pass without grilling. The consultant in grill mode is whichever single consultant the operator first invokes in grill mode; the other consultant does not run a parallel grill.

**Trigger position.**
[Tamdoma variants:] The grill mode fires after framework grounding, phase-brief reading, and relevant host-codebase context — after the consultant has read `.claude/docs/reference-index.md`, the linked docs and live `.claude/` surfaces relevant to the issue, the phase brief, and the host-codebase patterns that ground the recommendation.
[Base variants:] The grill mode fires after phase-brief reading and relevant host-codebase context — after the consultant has read the phase brief and grounded in the host codebase's modules, conventions, and extension points.

**What the gate does.** The consultant scans the planning brief for material fuzz against five consequence surfaces — scope, decision triggers, acceptance criteria, non-goals, and risk/rollout posture. When material fuzz remains, the consultant asks the operator a batched set of questions in one turn, grouped by category. The consultant does not use a sequential single-question API; does not use per-question gating loops; does not walk a design tree of follow-up questions. Question batching by category within a single turn is the only in-grill parallelism.

**Authorized `plan.md` edit lane during the grill.** The consultant in grill mode is authorized to write operator answers into `plan.md` in place, scoped by three explicit constraints:

1. Edits are limited to the brief's existing content sections (scope, decision triggers, acceptance criteria, non-goals, constraints) — integrating operator answers as sharpened wording inside those sections, per the existing `## Plan Editing Rule`.
2. One neutral one-line entry per grill round may be appended to the brief's existing `## Addendum Log` section.
3. No new subheading is introduced anywhere — not in `plan.md`, not in `claude.md`, not in `codex.md`, not in the seed file. The grill's only durable artifact is the sharpened brief itself.

**Termination.** Termination is self-attested: the consultant declares the grill complete when no remaining material fuzz threatens any of the five consequence surfaces. The same five-surface list serves as both the scanning prompt ("is there ambiguity in any of these surfaces?") and the termination test ("does any remaining fuzz still threaten one of these surfaces?"). There is no minimum-batch floor; zero-question-batch termination is a valid run on a clean brief.

**Mid-grill operator short-circuit.** The operator may short-circuit the grill at any time with natural language — example phrases: "that's enough," "fast path from here," "skip the rest." The consultant honors the short-circuit, writes any sharpening gathered so far (if any), appends the addendum-log entry, and exits.

**Exit.** The consultant in grill mode exits without writing a consultant position to `claude.md` or `codex.md`. After the operator accepts the sharpened brief, the operator launches the two independent consultations as usual — serially, in parallel, or one at a time — and both consultants read the now-sharpened `plan.md` when writing their independent positions.

**Scope of application.** The grill gate applies only to initial planning position passes. It does not fire on rebuttal addendums, on synthesis passes, on attach-flow non-initial passes, or on any implementation-phase pass.
```

The bracketed `[Tamdoma variants:]` / `[Base variants:]` labels are placeholders — only the variant-appropriate paragraph appears in each file's actual text. The Tamdoma variants get the framework-grounding-prerequisite wording; the base variants get the host-codebase-only wording.

## Proposed cross-reference sentence (identical across all four files)

```
The operator may invoke `planning grill pass` mode before any initial planning position pass (steps 1 and 2 above) to sharpen the planning brief in place against operator-answered material fuzz — see `## Planning Grill Gate` for the gate's full contract. The gate is default-off; when not invoked, the consultant runs the initial planning position pass as listed above.
```

Placement: after the numbered steps 1–5, before the existing `Require exactly one rebuttal round before synthesis.` paragraph. The cross-reference does not modify any of the existing pass steps and does not insert a prerequisite step ahead of them, per planning Workstream B.

## Verification approach

After the four-file edit batch, run direct file-content reads of each touched file to confirm:

1. Each file contains a new `## Planning Grill Gate` heading exactly once.
2. The gate body contains the six Workstream A contracts (search anchors: "default-off," "five consequence surfaces," "without writing a consultant position," "no new subheading," "natural language," "single-question API").
3. Each file's `## Standard Review Sequence` contains the new cross-reference sentence anchored on "operator may invoke `planning grill pass` mode."
4. Each file's `## Output Standard` labels list contains `planning grill pass` between `new issue creation` and `initial independent planning position`.
5. The Tamdoma variants' four framework-anchor sections at the top of each file (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`) are byte-for-byte unchanged.
6. No file gained a `## Locked Text Fragments` reference or any other new subheading beyond `## Planning Grill Gate`.
7. The four edits are structurally identical modulo the D3 trigger-position paragraph variation. A four-way structural diff (heading-list comparison) should show identical heading sequences after the edits.

Direct file-content read is the verification stance per planning Workstream E — `.claude/docs/reference-index.md` coverage cannot serve as proxy verification because the four target files have no `Related Docs` row in the framework's reference index (`.claude/docs/reference-index.md`).

# Risks

## R1 — User-global write target is permanent and cross-project (Medium)

The four target files live under `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`. These are user-global skill folders, not project files. Edits to them affect every project using the consult-issue or tamdoma-consult-issue variant thereafter; closing the worktree or merging the issue branch does not roll the edits back. This is the issue's deliberate outcome, but the implementation agent needs to know up-front that the four file writes are not under the active worktree rule (`.claude/workflow/orchestrator.md`) and need no special worktree-write guard. The implementation phase must NOT attempt to write the four edits into the framework checkout copy at `D:\Code\Tamdoma\tamdoma-framework\` — the framework checkout does not own these skills.

## R2 — Anchor-string drift between files could break uniform Edit calls (Medium)

The proposed Edit anchors (`## Start Gate`, `Require exactly one rebuttal round before synthesis.`, the two label lines) appear in identical form in all four files based on the read passes above. But the four files have small per-runner authoring differences in `## Standard Review Sequence`'s introductory prose (e.g., the Claude variants use "read enough of the host codebase (its modules, scripts, conventions, ...)" while the Codex variants use "first read enough of the host codebase to understand how it actually works"). The proposed anchors are downstream of those differences and should match uniformly, but the implementation agent must verify the exact `old_string` matches in each file via Read before the Edit pass — the Edit tool's read-before-write requirement enforces this.

## R3 — Forbidden-term scan list / Locked Text Fragments cross-reference temptation (Medium)

The two Tamdoma variants reference `this plan's ## Locked Text Fragments, ### Forbidden-term scan list` inside `## Framework Context Anchor` (paragraph 3). The word "this plan's" points to a planning brief, not to the SKILL.md file itself; the four target SKILL.md files do NOT contain a `## Locked Text Fragments` section. An implementing agent reading the framework-anchor paragraph could be tempted to add a `Locked Text Fragments` cross-reference into the new gate section, but planning Workstream D explicitly forbids this unless the same edit also creates the fragment list inside the same SKILL.md surface. The proposed gate text above includes the forbidden-pattern paragraph inline (sequential single-question API, per-question gating, design-tree walking) without referencing the planning brief's fragment list, so this risk is mitigated as long as the implementation agent uses the proposed gate text verbatim.

## R4 — `## Output Standard` label-list placement (Low-Medium)

The label list runs chronologically through the issue lifecycle: `new issue creation`, `initial independent planning position`, `initial independent implementation position`, then `planning rebuttal addendum`, `implementation rebuttal addendum`, then the two `synthesis walkthrough` labels, then the two `plan migration` labels, then the two `addendum update` labels. Inserting `planning grill pass` between `new issue creation` and `initial independent planning position` preserves the chronological flow (the grill pass, when invoked, runs before the position-writing pass). Inserting it elsewhere (e.g., after `implementation addendum update` at the bottom) is defensible as additive-at-bottom but breaks the chronological read. Recommend the chronological position to keep the label list internally consistent.

## R5 — Cross-reference sentence placement could read as a new pass step (Low)

Planning Workstream B explicitly forbids inserting a prerequisite step ahead of any existing pass step. The proposed cross-reference sentence is a standalone paragraph between the numbered steps and the "Require exactly one rebuttal round..." paragraph; it is grammatically a description of an operator-invoked mode, not a numbered step. The implementation agent must keep the proposed wording ("The operator may invoke ...") and must NOT renumber it as step 0 or prepend it to step 1's bullet list.

## R6 — Tamdoma variant section ordering not disrupted (Low)

The proposed insertion point (between `## Standard Review Sequence` and `## Start Gate`) is structurally below the Tamdoma variants' four framework-anchor sections at the top of each file (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`). No edit touches those sections. Verification (V5 in the Verification approach above) confirms this explicitly.

## R7 — Per-runner authoring-convention differences in `## Disagreement Walkthrough Standard` (Low)

The Codex-runner variants use a slightly different fork-explanation format inside `## Disagreement Walkthrough Standard` (`Claude:` / `Codex:` / `Merged decision:` shape) versus the Claude-runner variants' (`### Fork N` heading with bold `**Claude's argument:**` / `**Codex's argument:**` / `**Why [winner] won:**` shape). This difference is downstream of the gate's wire-in point and does not affect the four edits in this issue. The four files remain structurally parallel for the gate-related sections (`## Standard Review Sequence`, `## Planning Grill Gate`, `## Output Standard`); the per-runner authoring differences sit in sections the gate does not touch.

## R8 — Read-before-Edit ordering across four files (Low)

The Edit tool enforces a read-before-write check per file. The Read operations in this consult pass (above) satisfy that check for the in-session view of each file. If the implementation agent works in a fresh session, each Edit must be preceded by a Read of the same file in that session. Recommend: implementation begins by Read'ing all four files in one parallel batch, then runs the twelve-Edit batch in one or more parallel groups.

# Simpler Alternative

The seed and the planning brief locked the "one new section plus two small amendments per file" deliverables budget (planning Acceptance Criteria, planning Sub-fork P2). Both simpler-alternative options (one-line replacement, three-bullet replacement) were closed as rejected at planning. So there is no implementation-level simpler alternative on the section-shape axis.

There is one simpler EXECUTION variant inside the locked deliverables: **single-Write-per-file** instead of three-Edit-per-file. The implementation agent reproduces each target file's full content with all three changes applied at once and uses the Write tool to overwrite the file. Tradeoffs:

- Pros of single-Write: one operation per file (four operations total vs. twelve); no anchor non-uniqueness risk; clean diff if the file's other text has anchor-string drift.
- Cons of single-Write: must reproduce the full target file content perfectly; any reproduction error silently regresses unmodified text; the diff is harder to review because every line shows as "changed" even when the line was unchanged.

Recommend the three-Edit-per-file path for the following reasons: (a) the anchors above are uniform and pre-verified by the Read pass; (b) Edit's surgical approach matches the global rule "Keep diffs minimal"; (c) the four files have many lines of dense workflow contract text and full-content reproduction multiplies regression risk; (d) the verification step is materially easier to perform on a surgical diff (twelve added paragraphs to inspect) than on a full-file rewrite (full file to diff). The single-Write alternative is not strictly worse — it is just higher-variance — and is mentioned here so the implementing agent can fall back to it if anchor matching fails unexpectedly on one of the four files.

# Checklist

The implementation checklist below carries forward Workstreams A–E from `planning/plan.md` and reframes each item as an execution action. The checklist is structured as ordered execution steps per the consult-issue minimum implementation content (`.claude/docs/reference-index.md`).

## Workstream A — Compose the canonical gate text once

- [ ] Compose the full `## Planning Grill Gate` section text in a single canonical form, using the proposed gate text in `# Recommended Direction` above as the starting draft.
- [ ] Confirm the gate text carries all six Workstream A contracts: (1) when the gate fires (single-consultant grill mode, operator-invoked, once per planning phase, default-off); (2) what it does (batched-question grilling by whichever single consultant the operator first invokes in grill mode); (3) authorized `plan.md` edit lane with three explicit constraints; (4) self-attested five-surface termination test; (5) natural-language invocation signal and mid-grill short-circuit; (6) forbidden-pattern guard (no sequential single-question API, no per-question gating, no design-tree walking; question batching by category within a turn is the only in-grill parallelism).
- [ ] Prepare two variant-specific trigger-position paragraphs per D3: Tamdoma trigger ("after framework grounding, phase-brief reading, and relevant host-codebase context") and base trigger ("after phase-brief reading and relevant host-codebase context").
- [ ] Confirm the gate text introduces NO new subheading beyond `## Planning Grill Gate` itself.
- [ ] Confirm the gate text introduces NO cross-reference to `## Locked Text Fragments` or any `### Forbidden-term scan list` heading inside any of the four target files.

## Workstream B — Compose the wire-in fragments once

- [ ] Compose the `## Standard Review Sequence` cross-reference sentence (proposed above): "The operator may invoke `planning grill pass` mode before any initial planning position pass (steps 1 and 2 above) to sharpen the planning brief in place against operator-answered material fuzz — see `## Planning Grill Gate` for the gate's full contract. The gate is default-off; when not invoked, the consultant runs the initial planning position pass as listed above."
- [ ] Confirm the cross-reference sentence is a standalone paragraph (not a renumbered step) and that it does not modify any existing pass step.
- [ ] Compose the `## Output Standard` operation-label line: `- \`planning grill pass\``.
- [ ] Plan the label insertion position: between `- \`new issue creation\`` and `- \`initial independent planning position\`` (chronological-lifecycle order).

## Workstream C — Per-file Read pass (read-before-Edit guard)

- [ ] Read `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` in the current session (Claude-runner base).
- [ ] Read `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md` in the current session (Claude-runner Tamdoma).
- [ ] Read `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` in the current session (Codex-runner base).
- [ ] Read `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md` in the current session (Codex-runner Tamdoma).
- [ ] Verify each file's `\n## Start Gate\n` heading anchor appears exactly once.
- [ ] Verify each file's `Require exactly one rebuttal round before synthesis.` anchor appears exactly once.
- [ ] Verify each file's `` `new issue creation` `` + `` `initial independent planning position` `` two-line label anchor appears exactly once.
- [ ] Recommend running the four Reads in one parallel batch.

## Workstream D — Per-file Edit batch (three edits × four files)

- [ ] For File 1 (`C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`, base): Edit `\n## Start Gate\n` → `\n## Planning Grill Gate\n\n<gate body with base trigger>\n\n## Start Gate\n`; Edit `Require exactly one rebuttal round before synthesis.` → `<cross-reference sentence>\n\nRequire exactly one rebuttal round before synthesis.`; Edit `- \`new issue creation\`\n- \`initial independent planning position\`` → `- \`new issue creation\`\n- \`planning grill pass\`\n- \`initial independent planning position\``.
- [ ] For File 2 (`C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md`, Tamdoma): same three Edits, but use the Tamdoma trigger-position paragraph in the gate body.
- [ ] For File 3 (`C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`, base): same three Edits as File 1.
- [ ] For File 4 (`C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md`, Tamdoma): same three Edits as File 2.
- [ ] Recommend running the twelve Edits as four parallel groups of three (per-file group keeps anchor disambiguation simple) within one or two parallel batches.

## Workstream E — Verification by direct file-content read

- [ ] Read each of the four touched SKILL.md files and confirm the new `## Planning Grill Gate` heading appears exactly once per file.
- [ ] Grep each touched file for the six gate contract anchors: `default-off`, `five consequence surfaces`, `without writing a consultant position`, `no new subheading`, `natural language`, `single-question API`. All six must appear in each of the four files.
- [ ] Grep each touched file for the cross-reference sentence anchor `operator may invoke \`planning grill pass\``. Must appear exactly once per file inside `## Standard Review Sequence`.
- [ ] Grep each touched file for the operation-label anchor `- \`planning grill pass\``. Must appear exactly once per file inside `## Output Standard`.
- [ ] For the two Tamdoma variants, verify by direct read that `## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, and `## Anchor Capture Format` are byte-for-byte unchanged (compare to the Read snapshots from Workstream C).
- [ ] Verify no file gained any heading other than `## Planning Grill Gate`. Run a heading-list diff against the Workstream C snapshots; the only new heading should be `## Planning Grill Gate`.
- [ ] Verify `## Plan Editing Rule` is unchanged in all four files.
- [ ] Verify the consultant file template (the seven-section `# Position` / `# Recommended Direction` / `# Risks` / `# Simpler Alternative` / `# Checklist` / `## Rebuttal Addendum` / `## Addendum Log` shape inside `## Create Flow` step 7) is unchanged in all four files.
- [ ] Verify the seed file at `D:\Code\Tamdoma\tamdoma-framework\.claude\worktrees\planning-grill-gate\issues\P-draft-planning-grill-gate.md` is unchanged. (Note: per `## Portable Seed Report Import Flow`, the seed file is also unchanged.)
- [ ] Verify the framework-checkout copy of these skills (if any exists under `D:\Code\Tamdoma\tamdoma-framework\`) is NOT modified. The framework checkout does not own these user-global skills (`.claude/docs/reference-index.md`).

## Workstream F — Regression sub-checklist (preservation guards)

- [ ] No edit touches `issue-series-structure.md` in either checkout.
- [ ] No edit adds a cross-reference inside `## Plan Editing Rule` in any of the four target files.
- [ ] No edit adds a cross-reference inside `## Plan Editing Rule` in the framework checkout's own copies of the orchestrator or any related document.
- [ ] No edit touches the four Tamdoma framework-anchor sections in either Tamdoma variant.
- [ ] No edit touches the consultant file template in `## Create Flow` step 7 in any of the four target files.
- [ ] No edit touches the file-role descriptions in `## File Roles` in any of the four target files (the per-runner `claude.md`-first vs. `codex.md`-first ordering inside `## File Roles` is preserved).
- [ ] No edit touches `## Disagreement Walkthrough Standard` in any of the four target files (the per-runner format differences there are out of scope for this issue).
- [ ] The aggregate edit cost stays at exactly one new section plus two small amendments per file. No fourth amendment per file.

## Workstream G — Rollout notes

- [ ] Acknowledge that the four user-global skill files affect every project using the consult-issue or tamdoma-consult-issue variant after the edit lands. There is no per-project gating mechanism for skill behavior, and the gate is default-off so post-edit behavior of unchanged invocations remains identical to today (`.claude/docs/framework-overview.md`).
- [ ] Acknowledge that the issue-folder writes (claude.md, plan.md, etc.) continue to go into the active worktree per the active worktree rule (`.claude/workflow/orchestrator.md`), while the four SKILL.md edits go to user-global paths outside the worktree.
- [ ] After the four-file edit and verification pass complete, the issue root advances from `I-draft-planning-grill-gate` → `I-synth-planning-grill-gate` once both implementation consultant files contain substantive independent positions plus substantive rebuttal addendums (`.claude/workflow/orchestrator.md`).
- [ ] After implementation synthesis and approval, the issue root advances to `I-ready-planning-grill-gate` for the execute phase (the same implementation plan is what `tamdoma-implement-issue` will run against).
- [ ] No follow-up cleanup is needed for the four-file edit itself; the new `## Planning Grill Gate` section is a permanent skill surface.

## Rebuttal Addendum

Codex and Claude converged on every element of the recommended direction. Same target files (the four user-global `SKILL.md` paths). Same edit shape (one new `## Planning Grill Gate` section plus two small amendments per file). Same variant-specific trigger wording per D3. Same set of untouchable surfaces (`## Plan Editing Rule`, the Tamdoma framework-anchor sections, the consultant-file template, the seed file, `issue-series-structure.md`). Same verification stance (direct file-content read, no reference-index proxy). No real implementation-shape fork exists. The two positions differ only in **framing emphasis** and in **execution-grade specificity**, and the merged direction should fold the best of both rather than choose between them.

### Conceded to Codex

**Implementation-plan placeholder must be rewritten during synthesis (Codex Risk 1, Codex Checklist 1).** Codex correctly flags that `implementation/plan.md` still reads "Pending planning synthesis" across every section, and that the synthesis pass must rewrite it into an execution-grade contract before `tamdoma-implement-issue` runs. My position acknowledged the I-draft → I-synth → I-ready progression in Workstream G but did not name the placeholder-rewrite as a specific synthesis-pass deliverable. Concede and fold: the synthesis pass must rewrite `implementation/plan.md` from this position plus Codex's position plus both rebuttal addendums into a coherent execution brief that names the ordered execution steps, concrete target surfaces, regression sub-checklist, verification steps, and rollout notes (`.claude/workflow/orchestrator.md`). The current placeholder is non-substantive for the synthesis judge to read, so the synthesis pass cannot just delta-edit on top of it — it must rewrite the whole file.

**Framework-vocabulary framing of the change (Codex Position paragraph 1).** Codex frames the issue as "skill-level consult workflow guidance, not a framework-runtime change," anchoring it in the Workspace > Blueprint > Phase > Skill hierarchy (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`). My position skipped this framing and went straight to the file-edit mechanics. Codex's framing is the better mental anchor for why the four-file SKILL.md edit is the right surface (vs., e.g., an orchestrator rule, a new skill subroutine, or a new issue artifact). Concede the framing: the synthesis should open with the skill-surface-fit argument so the implementation agent understands the why before the what.

**Subroutines vs SKILL.md surface choice (Codex Recommended Direction paragraph 4).** Codex correctly identifies that the gate is skill-wide consult behavior, not a discrete subroutine procedure, so inline `SKILL.md` text is the right home rather than a new subroutine under `.claude/workflow/skill-shape-contract.md`'s subroutine pattern (`.claude/workflow/skill-shape-contract.md`). My position assumed the SKILL.md placement without considering the subroutine alternative. Concede: the SKILL.md placement is correct because the gate modifies when and how the consult-issue workflow runs as a whole, not a self-contained procedure callable from other contexts. The synthesis should record this surface-choice rationale.

**Parallelism-regression wording trap (Codex Risk 3).** Codex names a specific wording trap I missed: a sentence that says the grill runs "before any pass below" or "at the head of each initial pass" would reintroduce the parallel-consultation race the operator corrected at the planning round. My R5 flagged that the cross-reference sentence must not read as a new pass step, but Codex's R3 is sharper — it names the exact wording vectors that regress D1. Concede and merge with R5: the proposed cross-reference sentence "The operator may invoke `planning grill pass` mode before any initial planning position pass (steps 1 and 2 above)..." is safe as written because it describes a separate operator-invoked mode, not a prerequisite step. The implementation agent must reject any rewording that says "at the head of each initial pass," "before any pass below," "as the first step of," or any other wording that frames the grill as an automatic prerequisite. Synthesis should encode this as an explicit anti-pattern in the regression sub-checklist.

**Tamdoma section-order observation (Codex Recommended Direction paragraph 3).** Codex describes the Tamdoma variants' section order more precisely than I did: "`## Anchor Capture Format` currently ends before the canonical file model and the review sequence follows later." My position said the framework-anchor sections sit "well above `## Standard Review Sequence`" — same fact, less precise framing. Both descriptions resolve to the same insertion point (between `## Standard Review Sequence` and `## Start Gate`), but Codex's wording is clearer for an implementation agent reading the Tamdoma files cold.

### Held against Codex

**Concrete Edit anchor strings (held).** My position names the exact `old_string` anchors for all three Edit operations per file (`\n## Start Gate\n`, `Require exactly one rebuttal round before synthesis.`, the two-line `\`new issue creation\`` + `\`initial independent planning position\`` label block). Codex names the operation shape ("add three things") but does not name the literal anchor strings. Hold — the execution-grade anchor detail is what the implementation agent needs to make the twelve-Edit batch run without anchor-string ambiguity errors. The synthesis should carry forward the literal anchor strings.

**Inline gate-text proposal (held).** My position inlines the full proposed gate text as a markdown code block, ready to copy modulo the D3 variant paragraph swap. Codex lists eight bullets summarizing the contracts but does not inline a draft paragraph set. Hold — the inlined gate text reduces implementation-agent re-drafting work and reduces the risk of contract-content drift between the synthesis decision and the executed text. The synthesis should carry forward the full inline gate text as the canonical reference draft, while remaining open to wording polish during execution.

**Execution-level simpler alternative (held).** My Simpler Alternative discusses single-Write-per-file vs three-Edit-per-file as an execution-tool choice. Codex's Simpler Alternative addresses the SHAPE-level alternative (one-sentence cross-reference without the gate section) and correctly rejects it. The two simpler-alternative discussions are at different axes (shape vs execution tool), both useful. Hold the execution-tool discussion — the implementation agent benefits from knowing why three-Edit-per-file is preferred (surgical diff, regression-risk minimization) and from having single-Write-per-file documented as the documented fallback if anchor matching fails unexpectedly on one of the four files.

**User-global write target is permanent and cross-project (held; Claude R1).** My R1 calls out that the four target files affect every project using these skills thereafter, and that closing the worktree or merging the issue branch does not roll the edits back. Codex's risk list does not flag this. The fact is operationally important — the implementation agent must not assume worktree-scoped changes, and must not attempt to write the edits into the framework checkout copy at `D:\Code\Tamdoma\tamdoma-framework\` even though that's where the worktree lives. The active worktree rule applies to issue artifacts only, not to user-global skill files (`.claude/workflow/orchestrator.md`). Hold.

**Read-before-Edit batching guidance (held; Claude R8 + Workstream C).** My position names the Edit tool's read-before-write tool-enforcement and recommends a four-file parallel Read batch before the twelve-Edit batch. Codex's Checklist item 2 says "Inspect all four target files immediately before editing" without naming the tool-enforced read-before-Edit pattern or the parallel-batch optimization. Hold — the specificity helps the implementation agent run the reads in one round-trip rather than four serial round-trips.

**Positive-anchor verification grep list (held; Claude Workstream E).** My verification checklist names six positive grep anchors (`default-off`, `five consequence surfaces`, `without writing a consultant position`, `no new subheading`, `natural language`, `single-question API`) that the implementation agent grep-checks per file to confirm the six Workstream A contracts are all present in the executed gate text. Codex's Checklist items 9-10 name two negative-anchor scans (no "fires by default" wording, no `## Mutual Understanding`/`grill.md`/template heading) but does not name positive contract anchors. Hold — both positive and negative verification anchors are needed; the synthesis should fold both sets into the regression sub-checklist.

### Synthesis simplification opportunity

Both positions name the same eight or so execution risks at different levels of specificity. The synthesis should consolidate into one ordered risk list that takes Codex's framing for R-placeholder, R-over-edit, R-parallelism-regression, R-variant-fiction, and R-forbidden-pattern-leakage, plus Claude's framing for R-user-global-write-target, R-anchor-string-drift, R-label-list-placement, and R-read-before-edit-batching. The consolidated list has roughly nine items; severity ordering can group Medium (user-global, placeholder, parallelism-regression wording, variant-fiction) above Low-Medium (anchor drift, forbidden-pattern leakage, label placement) above Low (read-before-Edit batching, over-editing temptation). No item is dropped; the consolidation just renames overlapping items so the implementation agent sees the union without duplication.

### Net effect on the recommended direction

The merged execution direction is **Claude's position with Codex's framing folded in plus two specific additions**:

1. **Framing**: Open the execution brief with Codex's "skill-level consult workflow guidance, not a framework-runtime change" framing and the `.claude/workflow/skill-shape-contract.md` SKILL.md-vs-subroutine surface-choice rationale.
2. **Implementation-plan placeholder**: Add an explicit synthesis-pass requirement to rewrite `implementation/plan.md` from the merged position into an execution-grade contract; the implementation agent does not execute from the current placeholder text.
3. **Parallelism-regression wording trap**: Add an anti-pattern bullet to the regression sub-checklist forbidding "at the head of each initial pass" / "before any pass below" / "as the first step of" wording in the executed cross-reference sentence.
4. **Tamdoma section-order observation**: Carry forward Codex's more precise framing of the Tamdoma section order in the synthesized brief.

Everything else from my position stands as-is: the four target paths, the three-Edit-per-file execution shape with named anchor strings, the inline gate text proposal, the cross-reference sentence draft, the operation-label insertion position, the eight risks, the single-Write-per-file execution-level simpler alternative, the Workstream A–G checklist structure, the positive-anchor grep verification, the user-global-write rollout note.

No fork in this issue rises to "user choice required." Every divergence resolves on framing-and-merge rather than on tradeoff. Synthesis can finalize `## Decision` after folding the four merges above.

## Addendum Log

- 2026-05-20 — Placeholder file created during portable seed import.
- 2026-05-21 — Wrote initial independent implementation position from `planning/plan.md` (locked decisions D1–D5, P1–P2, T1–T2) and direct reads of all four target SKILL.md files. The implementation surface is fully specified by the planning brief; no execution-level decision survives that needs re-litigating. Recommended execution path is one parallel batch of three Edit operations per file (twelve Edits total, four parallel groups of three), preceded by a four-file parallel Read batch to satisfy the Edit tool's read-before-write guard. Proposed candidate gate text, cross-reference sentence, and operation-label line are inlined in `# Recommended Direction`. Eight risks called out (R1 user-global write target, R2 anchor-string drift, R3 forbidden-term scan list temptation, R4 label-list placement, R5 cross-reference reads as a new step, R6 Tamdoma section ordering preservation, R7 per-runner authoring differences sit outside the touched sections, R8 read-before-Edit ordering). One simpler EXECUTION variant (single-Write-per-file) discussed and rejected in favor of three-Edit-per-file for surgical-diff and regression-risk reasons.
- 2026-05-21 — Wrote rebuttal addendum against Codex's independent implementation position. Conceded five points: (1) implementation-plan placeholder must be rewritten during synthesis as an explicit deliverable, not just implied by the I-synth phase transition; (2) Codex's framework-vocabulary framing of the issue as "skill-level consult workflow guidance, not a framework-runtime change" is the better mental anchor and should open the synthesized brief; (3) Codex correctly identifies that the gate belongs in inline SKILL.md text rather than as a subroutine, citing the framework's skill-shape contract; (4) Codex's R3 names a sharper parallelism-regression wording trap ("at the head of each initial pass," "before any pass below") that should be encoded as an explicit anti-pattern in the regression sub-checklist; (5) Codex's Tamdoma section-order framing is more precise than mine. Held seven points: (a) literal Edit anchor strings for all three operations per file; (b) inlined full gate-text proposal; (c) execution-level simpler alternative (single-Write-per-file) plus reasoned rejection; (d) R1 user-global write target risk that Codex did not flag; (e) read-before-Edit parallel-batch guidance; (f) positive-anchor grep verification list; (g) my position's general execution-grade specificity (per-file anchor detail, twelve-Edit batching structure). One synthesis simplification: consolidate the two risk lists into one ordered nine-item list grouped by severity. Net effect: merge with Codex's framing added to Claude's execution detail; no real fork remains; synthesis can finalize `## Decision`.
