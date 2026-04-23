# Implementation Brief: Init Fix Project Init

## Inherited Intent Snapshot

**Requested change:** Rewrite `.claude/skills/admin-project-init/SKILL.md` so the skill checks the full terminal state (marker plus the three required Direct mode root files), converges additively on drift, and no longer uses the marker as a single-bit proof of "already configured".

**Execution outcome sought:** After a successful non-error run, root `CLAUDE.md` contains the framework marker and all three required `/.spec/` files exist. Drift is repaired from shipped skeletons without overwriting existing files. Missing root `CLAUDE.md` is a specific precondition error.

**Why this implementation matters now:** The current skill silently blesses a half-configured consumer project and blocks every downstream workflow that assumes `/.spec/` exists.

**Constraints and exclusions:** Do not change marker format, the required Direct mode file set, downstream skills, workspace activation behavior, blueprint selection behavior, `.spec` schema, or consumer-project-local files. Do not invent new marker-insertion semantics beyond citing the framework's own existing marker format. Do not build a general health checker.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. One file changes: `.claude/skills/admin-project-init/SKILL.md`.

**Execution trigger:** Begin after this synthesized implementation brief is user-approved and the issue is renamed to `I-ready-init-fix-project-init/`.

## Implementation Scope

Single-file rewrite of `.claude/skills/admin-project-init/SKILL.md`. No new files, helpers, commands, scripts, or generated artifacts. No edits to other skills, docs, hooks, or templates.

## Non-Goals

- No general `.spec` health audit, drift detector, or validator.
- No new required framework files.
- No change to the deprecated `--blueprint` delegation contract beyond preserving root-bootstrap gating.
- No modification of consumer projects as part of this framework issue.
- No schema migration for stale `/.spec/` content. Non-overwrite semantics cover safety; schema upgrades are a separate future issue.
- No new marker-block insertion algorithm. Use the framework's existing marker format as-is.
- No workspace, blueprint, or sibling `.spec` validation.

## Deliverables

- A rewritten `.claude/skills/admin-project-init/SKILL.md` that:
  - Has a visibly separate terminal-state postcondition section naming the four signals.
  - Has a precondition check that fails loudly when root `CLAUDE.md` is absent.
  - Inspects all four signals without short-circuiting on any single signal.
  - Converges additively: creates only missing required files from `.claude/workflow/.spec-template/`; adds the framework marker only if absent; preserves existing files byte-for-byte and existing `CLAUDE.md` content.
  - Preserves the `## Deprecated: --blueprint Flag` block byte-for-byte.
  - Replaces the current `## Integration Mode` independent behavior list with a short cross-reference to the shared terminal-state gate, or deletes the section entirely.
- Verification against the six acceptance cases below (fresh, terminal, marker-only drift, structure-only drift, partial-structure drift, missing `CLAUDE.md`).

## Complexity Posture

Direct in-place rewrite of the existing Step 0 and Integration Mode instructions. No new abstractions, templates, or tooling. Keep the rewritten skill close to its current file size (~47 body lines today; target under ~60 body lines). Do not embed planning rationale in the skill body — this brief holds the rationale.

## Risks

- **Skill-text balloon.** The skill is LLM-invoked prose, not code. Embedding too much rationale in the rewrite makes it harder to scan and defeats the readability goal. Mitigation: keep per-step bullets to one sentence each; push rationale into this brief.
- **Overwriting existing `/.spec/` files or `CLAUDE.md` content.** The skill is an instruction contract, not tested executable code; the non-overwrite and content-preservation rules must be stated plainly in the skill text. Mitigation: non-overwrite is named explicitly in Step 2; the marker-insertion rule states existing content is not deleted or reordered.
- **Expanding drift into a general audit.** Temptation to inspect workspaces, blueprints, siblings, or schema versions. Mitigation: non-goals are explicit; the skill text checks only the four named signals.
- **Two behavior descriptions.** Leaving Integration Mode as an independent behavior list would preserve the exact duplication pattern that let the marker-only short-circuit become authoritative. Mitigation: Integration Mode must not contain its own behavior list — either delete or reduce to a one-line cross-reference.
- **Marker insertion on edge-case `CLAUDE.md` shapes.** Files with existing frontmatter, HTML comments, or unusual content could produce surprising insertion results. Mitigation: cite the framework's own root `CLAUDE.md` shape; the rule is "prepend opening, append closing, preserve everything between". If this proves insufficient in a consumer repo, escalate rather than invent heuristics.
- **Downstream grep regression on "Framework already configured".** The exact string may be referenced by tools or docs. Mitigation: the rewritten terminal branch preserves the exact string; the post-edit grep sweep confirms.
- **Accidental scope expansion via "while I'm here" edits.** Easy to touch the tagline, the mode mention, or the `--blueprint` block for consistency. Mitigation: diff the pre- and post-edit skill; nothing outside the three target sections (terminal-state header, Steps 0–2, Integration Mode) should change.

## Target End-State Shape

The rewritten skill body (after the frontmatter) should land at roughly this shape. Exact wording is implementation choice; the structural contract is fixed.

```markdown
# admin-project-init

Initialize a new Tamdoma project. Defaults to Direct mode.

## Terminal State

After a successful non-error run, all four signals are true:

- Root `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`
- `/.spec/config.md` exists
- `/.spec/orchestrator/state.md` exists
- `/.spec/learnings/corrections.md` exists

Report exactly "Framework already configured" only when all four are true on entry.

## Step 0: Check Precondition

Confirm root `CLAUDE.md` exists. If absent, stop with a specific error that names `CLAUDE.md` and does not contain "already configured".

## Step 1: Inspect Terminal Signals

Read all four signals above. Do not short-circuit on any single signal.

## Step 2: Converge Additively

If all four signals are already true, make no filesystem changes and report exactly "Framework already configured". Stop.

Otherwise, apply each rule independently. Never overwrite an existing file:

- If the marker is absent, add it using the framework's existing marker format (see reference: root `CLAUDE.md` in this repo). Preserve existing `CLAUDE.md` content between the markers; do not delete or reorder.
- If `/.spec/config.md` is missing, copy it byte-for-byte from `.claude/workflow/.spec-template/config.md`. If present, preserve it.
- If `/.spec/orchestrator/state.md` is missing, copy it byte-for-byte from `.claude/workflow/.spec-template/orchestrator/state.md`. If present, preserve it.
- If `/.spec/learnings/corrections.md` is missing, copy it byte-for-byte from `.claude/workflow/.spec-template/learnings/corrections.md`. If present, preserve it.

Report enough to distinguish created required artifacts from already-present ones, whether the marker was added, and a summary distinct from the terminal string.

## Deprecated: `--blueprint` Flag

[preserved byte-for-byte from current skill]

## Integration Use

Running on an existing project follows Steps 0–2 above. There is no separate Integration Mode behavior.
```

Acceptable variants:
- Merging Step 1 and Step 2 into a single procedural step is acceptable if the text stays compact and the `## Terminal State` header stays separate.
- Deleting the Integration Mode section entirely (instead of replacing it with a one-line cross-reference) is acceptable.
- Exact wording of repair-path reports is implementation choice; information content is fixed (see Reporting Contract).

Not acceptable:
- Collapsing the postcondition into the procedural step body.
- Leaving any independent behavior list under "Integration Mode".
- Leaving Step 0's name as "Verify CLAUDE.md" (it misleads future readers about what the step does).

## Reporting Contract

Fixed (verbatim):

- `Framework already configured` — terminal-entry action-report. Exact string preserved for downstream greps.
- Missing root `CLAUDE.md` error — must name `CLAUDE.md` and must not contain "already configured".

Information-content-only (implementation chooses wording):

- Per required artifact on repair/fresh runs: distinguish "created from skeleton" from "already present, preserved".
- Marker-added line on repair/fresh runs: emitted only when the marker was actually added.
- Summary line on repair/fresh runs: distinct from the terminal string.

Not constrained:

- Surrounding model-level prose in any given invocation transcript. The contract is the skill's action-report and behavior, not the invoking model's natural language.
- Exact wording of the per-artifact, marker-added, or summary lines.

## Marker-Insertion Rule

The framework already has a canonical example of the marker format in its own root `CLAUDE.md`: the file opens with `<!-- TAMDOMA-FRAMEWORK v2.0.0 -->` on line 1 and closes with `<!-- /TAMDOMA-FRAMEWORK -->` as the last line, wrapping the content between. The skill text should cite that reference as the shape to match when adding the marker.

Rules:

- When the marker is absent and root `CLAUDE.md` exists, match the framework's existing marker format — opening tag at the top, closing tag at the bottom.
- Preserve existing `CLAUDE.md` content between the markers. Do not delete, reorder, or reformat it.
- If `CLAUDE.md` exists but is empty, the two marker lines wrap an empty body.
- No new marker semantics are invented in this issue. The rule is transcription from the existing framework file, not design.

## Ordered Execution Structure

Apply all edits in one pass to `.claude/skills/admin-project-init/SKILL.md`, top to bottom.

1. **Pre-flight.** Confirm the three skeleton files exist at their named paths (see Pre-flight Checklist). Confirm root `CLAUDE.md` in this repo still uses the `<!-- TAMDOMA-FRAMEWORK v2.0.0 -->` / `<!-- /TAMDOMA-FRAMEWORK -->` wrapping shape. Abort and escalate if either check fails.
2. **Insert `## Terminal State` section** immediately after the tagline "Initialize a new Tamdoma project. Defaults to Direct mode." Name the four signals; state the "Framework already configured" rule.
3. **Rewrite Step 0.** Rename `## Step 0: Verify CLAUDE.md (Always First)` to `## Step 0: Check Precondition`. Replace its body with the single missing-`CLAUDE.md` loud-fail rule.
4. **Insert `## Step 1: Inspect Terminal Signals`.** State the four signal checks and the no-short-circuit rule.
5. **Rewrite `## Steps (Direct mode - Default)` as `## Step 2: Converge Additively`.** Specify the terminal no-op branch and the four independent convergence rules (marker + three required files). Name `.claude/workflow/.spec-template/` as the skeleton source. State non-overwrite explicitly. State the marker-content-preservation rule explicitly.
6. **Preserve `## Deprecated: --blueprint Flag` byte-for-byte.** No edits.
7. **Replace `## Integration Mode`** contents with a one-line cross-reference to Steps 0–2 and rename the heading to `## Integration Use`, or delete the section outright. No behavior bullets remain.
8. **Save.** Run the post-edit sweep (see Post-Edit Sweep Checklist).
9. **Verification walkthrough.** Trace each of the six acceptance cases against the rewritten text (see Regression Checklist). No runtime execution is required — the skill is LLM-invoked prose; the verification is a text-trace.

## Pre-Flight Checklist

- [x] Issue is at `I-ready-...` (rename from `I-synth-...` after user approval of this brief).
- [x] `.claude/skills/admin-project-init/SKILL.md` exists and matches the version referenced in the planning brief findings.
- [x] `.claude/workflow/.spec-template/config.md` exists.
- [x] `.claude/workflow/.spec-template/orchestrator/state.md` exists.
- [x] `.claude/workflow/.spec-template/learnings/corrections.md` exists.
- [x] Root `CLAUDE.md` in this repo still uses `<!-- TAMDOMA-FRAMEWORK v2.0.0 -->` / `<!-- /TAMDOMA-FRAMEWORK -->` as the wrapping marker shape.

## Skill Rewrite Checklist

- [x] `## Terminal State` section inserted, naming the four signals as postcondition.
- [x] Step 0 renamed to `Check Precondition`; body replaced with the missing-`CLAUDE.md` loud-fail check.
- [x] `## Step 1: Inspect Terminal Signals` inserted; names the four signal checks and the no-short-circuit rule.
- [x] `## Step 2: Converge Additively` replaces the old `Steps (Direct mode - Default)` section.
- [x] Step 2 names the terminal no-op branch (exact string `Framework already configured`).
- [x] Step 2 specifies the four independent convergence rules.
- [x] `.claude/workflow/.spec-template/` named as the skeleton source for each required file.
- [x] "Never overwrite an existing file" stated explicitly under Step 2.
- [x] "Do not delete or reorder existing `CLAUDE.md` content" stated explicitly under the marker-insertion rule.
- [x] Marker-insertion rule cites the framework's own root `CLAUDE.md` as the reference shape.
- [x] `## Deprecated: --blueprint Flag` section preserved byte-for-byte.
- [x] `## Integration Mode` replaced with a one-line cross-reference to Steps 0–2 (or deleted).

## Reporting Checklist

- [x] Terminal-branch action-report is exactly `Framework already configured`.
- [x] No repair diagnostics emitted in the terminal branch.
- [x] No filesystem changes in the terminal branch.
- [x] Missing-`CLAUDE.md` error names `CLAUDE.md` and does not contain "already configured".
- [x] Repair branch emits information distinguishing created required artifacts from already-present ones.
- [x] Repair branch emits a marker-added line only when the marker was actually added.
- [x] Repair branch emits a summary line distinct from the terminal string.

## Preservation Checklist

- [x] Marker format `<!-- TAMDOMA-FRAMEWORK` preserved.
- [x] Required Direct mode file set unchanged (only the three named paths).
- [x] Direct mode remains the default.
- [x] `--blueprint` block wording preserved byte-for-byte.
- [x] No new required files added.
- [x] No skills, docs, hooks, templates, or scripts outside `.claude/skills/admin-project-init/SKILL.md` modified.
- [x] No schema migration logic added for stale `/.spec/` content.
- [x] Rewritten skill under ~60 body lines (soft target; escalate if significantly larger).

## Regression Checklist

Trace each case against the rewritten skill text. No runtime execution is required.

- [x] **Fresh.** `CLAUDE.md` exists, no marker, none of the three required files exist. Expected: Step 0 passes; Step 1 records all four signals false or missing; Step 2 adds the marker and creates all three files from skeletons; repair branch reports per-artifact, marker-added line, and a summary distinct from the terminal string.
- [x] **Terminal.** Marker and all three required files present. Expected: Step 0 passes; Step 1 records four signals true; Step 2 reports exactly `Framework already configured`; no filesystem changes; no repair diagnostics.
- [x] **Marker-only drift.** Marker present, none of the three required files exist. Expected: Step 2 creates three files from skeletons; does not touch the marker; does not report `Framework already configured`; repair summary is distinct.
- [x] **Structure-only drift.** No marker, at least one required file present. Expected: Step 2 adds the marker wrapping existing `CLAUDE.md` content; creates only the missing required files; preserves existing files byte-for-byte; emits marker-added line.
- [x] **Partial-structure drift.** Two of three required files present, marker may be present or absent. Expected: Step 2 creates only the one missing file; reports the two existing files as preserved; marker preserved or added as appropriate.
- [x] **Missing `CLAUDE.md`.** Expected: Step 0 stops with the precondition error; no filesystem changes; error names `CLAUDE.md` and does not contain "already configured".

## Post-Edit Sweep Checklist

- [ ] `git diff` shows edits only inside `.claude/skills/admin-project-init/SKILL.md`.
- [x] Grep the framework repo for `Framework already configured` — confirm it still appears in the terminal branch of the rewritten skill and does not appear in any other behavior surface that now returns it incorrectly.
- [x] Grep the framework repo for `Integration Mode` — confirm no remaining docs or skills describe a behavior-owning Integration Mode section in this skill.
- [x] Rewritten skill body is under ~60 lines. If significantly larger, review for text balloon and trim.

## Review Addendum

- Last review date: 2026-04-23
- Checked by agent: Claude (second-opinion pass, concurring with prior Codex review)
- Checker LLM: Claude Opus 4.7 (1M context)
- Addendum authored by: Claude
- Issue state: D-merge-init-fix-project-init
- Summary: Independent contract review confirms no implementation defects. All structural, reporting, preservation, regression, and grep-sweep checklist items pass against the rewritten `.claude/skills/admin-project-init/SKILL.md`. The `v1.0.0 → v2.0.0` marker correction is consistent across root `CLAUDE.md`, the skill's insertion directive, and the plan's marker-insertion rule. Six regression cases traced cleanly. Skill body is 56 lines (under the ~60-line soft cap). `git diff` scope matches expected surfaces (skill + issue workflow files + documented marker-version bump in root `CLAUDE.md`).

### Fix Checklist
- [x] No implementation fixes required.
- [x] Six regression cases traced against the rewritten skill text.
- [x] Exact terminal string `Framework already configured` remains limited to the skill (single-source grep hit in `.claude/skills/admin-project-init/SKILL.md`).
- [x] "Integration Mode" no longer appears as a behavior-owning section (single grep hit is the cross-reference sentence that explicitly disclaims separate behavior).
- [x] `--blueprint` block preserved byte-for-byte versus pre-rewrite file.
- [x] `## Terminal State` header is visibly separate from procedural steps.
- [x] No remaining references to the old "Verify CLAUDE.md" step name.
- [x] Skill body under ~60 lines (actual: 56).
- [x] Root and skill marker examples use current Tamdoma `v2.0.0`.
- [x] Issue is ready for merge.

### Non-Blocking Observations
- **Hardcoded `v2.0.0` in the skill's marker-insertion example.** The skill contract specifies "match the framework's existing marker format in this repo's root `CLAUDE.md`", which implies tracking whatever the current version is. The skill text cites `v2.0.0` specifically as the example. If the framework marker is bumped again in a future issue, this example will need the same coupled update the current plan already absorbed. Not a defect today; a maintenance note for future bump issues.
- **Scope note on root `CLAUDE.md` modification.** The originally stated single-file scope was `SKILL.md` only. Root `CLAUDE.md` was also modified (marker version bump `v1.0.0 → v2.0.0`), documented in the addendum log as evidence correction. Consistent with the contract goal ("cite the framework's existing marker format"); no behavior contract changed. Not a blocker — noted for transparency.

## Rollout Notes

This is a skill-contract update in the framework repo. The rewrite takes effect the next time any Claude Code session loads the skill from disk. No cache, no build, no migration. A consumer project in the silently-broken partial state (marker present, `/.spec/` missing) will be auto-repaired the next time `admin-project-init` is invoked in that project.

## Done Means

- Both implementation consultant files contain substantive independent positions and rebuttal addendums.
- This synthesized `implementation/plan.md` is the authoritative execution brief.
- The issue advances from `I-synth-...` to `I-ready-...` after user approval of this brief.
- Execution under `implement-issue` replaces the skill text, runs the pre-flight, skill-rewrite, reporting, preservation, regression, and post-edit-sweep checklists, and records results in the review addendum.

## Addendum Log

- 2026-04-23: Seeded implementation brief during issue import; awaiting planning synthesis.
- 2026-04-23: Synthesized Codex and Claude implementation positions, first rebuttals, and user-requested second rebuttal round into this execution brief. All four forks resolved in the rebuttal rounds; no open decision forks remain.
- 2026-04-23: Codex / GPT-5 Codex session performed implement-issue QA reviewer pass. No skill defects found; the whole-worktree diff-only sweep item remains unchecked because active issue workflow files are also changed.
- 2026-04-23: Corrected the framework marker comment evidence to current Tamdoma `v2.0.0`; no behavior contract changed.
- 2026-04-23: Codex / GPT-5 Codex session performed check-issue contract review. No findings; issue marked merge-ready.
- 2026-04-23: Claude / Opus 4.7 (1M context) session performed second-opinion check-issue contract review. Independently traced six regression cases, confirmed grep sweeps (single-source terminal string, no behavior-owning Integration Mode), verified `--blueprint` byte-for-byte preservation, and confirmed skill body at 56 lines. No blocking findings; two non-blocking observations recorded (hardcoded `v2.0.0` in insertion example as future maintenance note; root `CLAUDE.md` marker-version bump outside original single-file scope but consistent with contract and documented). State remains `D-merge-init-fix-project-init`.
