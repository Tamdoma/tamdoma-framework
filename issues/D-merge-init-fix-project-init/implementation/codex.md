# Position

The implementation should be a direct skill-contract rewrite in `.claude/skills/admin-project-init/SKILL.md`. The planning decision is specific enough that no new helper surface, command implementation, generated artifact, or broader framework audit is needed.

The current defect lives in Step 0: it treats `<!-- TAMDOMA-FRAMEWORK` in `CLAUDE.md` as sufficient proof that the project is configured. The implementation should replace that with a terminal-state gate that checks root `CLAUDE.md`, the marker, and the three required Direct mode root files before deciding whether to no-op, repair, bootstrap, or fail.

The safest implementation posture is additive convergence. If `CLAUDE.md` exists and any terminal artifact is missing, the skill should instruct the runner to create only missing owned pieces from `.claude/workflow/.spec-template/`, preserve existing files, and avoid touching unrelated `.spec` content.

# Recommended Direction

Rewrite Step 0 into one authoritative "verify or converge terminal state" section:

1. Check that root `CLAUDE.md` exists.
2. If `CLAUDE.md` is missing, stop with a specific precondition error naming `CLAUDE.md`.
3. Check all four terminal signals:
   - `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`
   - `/.spec/config.md` exists
   - `/.spec/orchestrator/state.md` exists
   - `/.spec/learnings/corrections.md` exists
4. If all four signals are present, make no filesystem changes and report exactly "Framework already configured".
5. If any signal is missing and `CLAUDE.md` exists, converge additively:
   - add the marker only if absent, without deleting existing `CLAUDE.md` content
   - create only missing required files from `.claude/workflow/.spec-template/`
   - preserve existing required files byte-for-byte
   - do not validate, rewrite, or report unrelated `.spec` content as part of this contract
6. Report fresh and repair runs with enough detail to identify created and already-present required artifacts; never report "Framework already configured" on repair.

The Direct mode section should remain simple, but it should align with the terminal-state rule by naming the same three required files and skeleton source. The deprecated `--blueprint` block should stay intact except for any wording necessary to refer to the new root bootstrap postcondition.

The current Integration Mode behavior list should not remain as a second source of behavior. The lowest-complexity implementation is likely to replace it with a short note that existing projects follow the shared terminal-state gate above. Deleting the section is also acceptable if the surrounding skill still reads clearly.

# Risks

The main implementation risk is accidentally converting the planning decision into a broader health checker. The skill should not inspect workspaces, blueprints, app-local files, sibling `.spec` files, or schema versions.

A second risk is overwriting existing `/.spec` files or rewriting existing `CLAUDE.md` content while adding the marker. The implementation text must state preservation plainly because the skill is an instruction contract, not executable code with tests enforcing byte-for-byte behavior.

A third risk is leaving two behavior descriptions in the skill: a corrected Step 0 and a stale Integration Mode section. That would preserve the exact duplication pattern that allowed the marker-only short-circuit to become authoritative.

A fourth risk is over-specifying exact output strings beyond the terminal no-op. The only exact string required by planning is "Framework already configured" for terminal entry. Non-terminal reporting must be diagnostic, but its wording can stay implementation-level.

# Simpler Alternative

A smaller but weaker alternative would be to change only Step 0 to say "also check `/.spec/` exists." That is not sufficient because the planning decision requires the three named root files, additive repair from skeletons, marker-missing structure drift handling, missing-`CLAUDE.md` failure, and Integration Mode deduplication.

The recommended direct rewrite is still small. It changes the skill contract in one file without introducing a new abstraction or expanding the target surface.

# Checklist

- [ ] Edit `.claude/skills/admin-project-init/SKILL.md` only unless a directly coupled generated artifact is discovered.
- [ ] Replace marker-only Step 0 with a full terminal-state gate.
- [ ] State that root `CLAUDE.md` missing is a precondition error.
- [ ] Define terminal state as marker plus the three required root files.
- [ ] Preserve exact terminal no-op report: "Framework already configured".
- [ ] Require marker addition only when absent and without deleting existing `CLAUDE.md` content.
- [ ] Require missing `/.spec/config.md` creation from `.claude/workflow/.spec-template/config.md`.
- [ ] Require missing `/.spec/orchestrator/state.md` creation from `.claude/workflow/.spec-template/orchestrator/state.md`.
- [ ] Require missing `/.spec/learnings/corrections.md` creation from `.claude/workflow/.spec-template/learnings/corrections.md`.
- [ ] State that existing required files are preserved byte-for-byte.
- [ ] State that unrelated `.spec` content is not validated, rewritten, migrated, or cleaned up.
- [ ] Remove or replace the Integration Mode independent behavior list with a cross-reference to the shared gate.
- [ ] Preserve Direct mode as default.
- [ ] Preserve the deprecated `--blueprint` warning and workspace activation boundary.
- [ ] Verify the final text covers fresh, terminal, marker-only drift, structure-only drift, partial-structure drift, and missing `CLAUDE.md`.

## Rebuttal Addendum

Claude's implementation position is strong on the central execution shape: keep the change to `.claude/skills/admin-project-init/SKILL.md`, make terminal state explicit, preserve the deprecated `--blueprint` block, remove Integration Mode as an independent behavior source, and verify the shipped `.spec-template` paths before execution. I agree with the broad direction and with the useful implementation detail that the skill is LLM-facing prose, so the final text should be short, scan-friendly, and harder to misread than the current Step 0.

I would adopt Claude's `## Terminal State` section. My initial position was comfortable putting the postcondition inside the rewritten Step 0, but Claude is right that a top-level success definition helps prevent the same marker-only mistake from reappearing later. That is a small increase in text for a real improvement in maintainability.

I would also adopt the Step 0 / Step 1 / Step 2 split if the final implementation plan keeps it compact. It maps cleanly to the planning decision: precondition, inspect all signals, then converge additively. The important constraint is that the skill must not become a pasted planning document. The implementation plan should preserve Claude's shape while trimming rationale and keeping the prose operational.

The main point I would narrow is marker insertion. Claude proposes a specific wrapping shape using `<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` at the top and `<!-- /TAMDOMA-FRAMEWORK -->` at the bottom, based on this repo's root `CLAUDE.md`. The planning decision explicitly says not to change marker syntax and requires preserving existing `CLAUDE.md` content, but it does not require this issue to define a full marker-block insertion algorithm. The implementation plan should say to add the existing framework marker format used by the framework without deleting or reordering content. If the current skill or framework convention already requires the opening and closing wrapper, use it; do not turn that into new marker semantics inside this issue.

I would also soften exact non-terminal output strings. Claude's proposed "Direct mode bootstrap complete" and "Drift repaired - terminal state reached" are reasonable examples, but planning intentionally left exact non-terminal wording as implementation detail. The implementation contract should require terminal no-op to report exactly "Framework already configured", require missing `CLAUDE.md` to name the precondition, and require fresh/repair paths to report created versus already-present required artifacts. It should not freeze summary strings unless the implementation plan finds an existing consumer dependency.

Claude's verification checklist is valuable, but the "terminal-entry output is exactly `Framework already configured` and nothing else" line may be too strict for an LLM-facing skill contract if the model naturally provides contextual prose around an action report. The planning decision's important invariant is that the terminal no-op branch preserves that exact report and does not produce repair diagnostics or filesystem changes. I would phrase this as "the terminal branch's configured result string remains exactly `Framework already configured`" rather than banning any surrounding explanation in every possible invocation transcript.

Net: Claude's proposed structure should mostly win, but the synthesized implementation plan should keep Codex's restraint on two surfaces: do not define new marker insertion semantics beyond the existing framework marker format and content-preservation rule, and do not over-freeze non-terminal report wording. The final execution brief should specify the one-file rewrite, top-level terminal-state section, precondition/signal/convergence steps, Integration Mode cross-reference or deletion, and verification cases.

## Second Rebuttal Addendum

Claude's second rebuttal usefully narrows the disagreement. I agree with the reporting concession: the implementation plan should require the exact terminal string, require the missing-`CLAUDE.md` error to name the file and avoid "already configured", and require repair-path information content without freezing every non-terminal phrase.

I also agree that the synthesized plan should require a visibly separate terminal-state postcondition section. That is now clearly the better implementation shape. My remaining preference is only about keeping the procedural section compact: after the postcondition is separated, the implementation can use Step 0 / Step 1 / Step 2 or a shorter procedural layout as long as it preserves precondition, full signal inspection, and additive convergence without reabsorbing the postcondition into procedure.

On marker wrapping, I partially accept Claude's point. The implementation plan should name the observed framework marker wrapper in root `CLAUDE.md` as the reference shape: `<!-- TAMDOMA-FRAMEWORK v1.0.0 -->` opening and `<!-- /TAMDOMA-FRAMEWORK -->` closing, with existing content preserved between. The important guardrail is that this remains an implementation reference for applying the existing marker format, not a redesign of marker syntax or versioning. If the implementer discovers a separate authoritative marker helper or convention during execution, that source should win over inventing text locally.

I fully agree with the additive verification items: pre-flight skeleton-path checks, post-edit grep for `Framework already configured`, post-edit grep for behavior-owning `Integration Mode`, and a line-count sanity check to prevent the skill from turning into embedded planning rationale. These are cheap and directly protect the LLM-facing nature of the skill.

Net for synthesis: choose Claude's separated terminal-state section and marker-shape reference, keep Codex's compactness constraint and non-terminal wording restraint, and add the pre-flight/post-edit verification sweep. There is no remaining decision fork that needs user input.

## Addendum Log

- 2026-04-23: Placeholder file created during seed import.
- 2026-04-23: Wrote initial independent implementation position from approved planning synthesis, implementation brief, live `admin-project-init` skill text, and `.spec-template` file inventory; peer implementation position not read.
- 2026-04-23: Added rebuttal to Claude's independent implementation position.
- 2026-04-23: Added second-round response to Claude's implementation rebuttal at user request.
