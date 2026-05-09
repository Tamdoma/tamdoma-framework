# Planning — Fix consult-issue host-codebase awareness

## User Intent Snapshot

- **Requested change**: Make the `consult-issue` skill (both the Claude global copy at `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and the Codex global copy at `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`) actively context-aware of the host codebase across every existing pass it runs. Independent positions, rebuttal addendums, and synthesis must each begin by scanning how the host codebase actually works (modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code are placed, configuration and registration patterns, and extension points) and then keep their recommendations inside that codebase's own infrastructure where possible.
- **Outcome sought**: Consultant positions, rebuttals, and synthesized `plan.md` briefs reflect what the host codebase already provides and prefer reusing or reshaping its existing infrastructure, naming conventions, abstraction types, and placement patterns over inventing parallel paths or importing patterns from unrelated codebases. The rule does NOT forbid new code, files, folders, or abstractions; it requires that every new thing (a) follow the host codebase's existing conventions, and (b) be justified by the absence of an existing primitive that already covers the need.
- **Why this matters now**: Without an active host-codebase scan, the dual-consult workflow produces technically coherent plans that quietly clash with the host repo's modules, scripts, conventions, folder layout, and extension points, forcing rework during implementation. The same skill is invoked across multiple consumer codebases (Tamdoma framework, satellite-network worktrees, future framework consumers); the gap is symmetric across the Claude and Codex copies and across every phase of the workflow.
- **Constraints and exclusions**:
  - Do not add a new section, new heading, new state prefix, or new consultant artifact.
  - Do not add a new review lens to the planning or implementation lens lists.
  - Do not introduce a separate "infrastructure audit" pass, a separate gate, or a separate output requirement in `claude.md` / `codex.md`.
  - Do not rephrase or restructure the existing `Standard Review Sequence`, `Synthesis Rule`, or `Output Standard` beyond the minimal insertion needed.
  - Do not change the `seed-issue`, `implement-issue`, `check-issue`, or `merge-issue` skills.
  - The rule's wording must NOT name any specific framework, stack, or repo so the same text applies uniformly across every codebase the skill is invoked inside.
  - The rule MUST permit new code, folders, files, abstractions, and naming when an existing primitive does not cover the need, provided the new addition still follows the host codebase's existing conventions.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The change is a small textual addition to two SKILL.md files; surrounding rules are not rewritten.
- **Decision trigger**: Locked when both `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` carry a single in-line rule that (a) governs every numbered pass under `## Standard Review Sequence` (initial positions, rebuttals, synthesis), (b) is visibly cross-referenced or mirrored from `## Synthesis Rule` so synthesis-only entry points pick it up, (c) names the host-codebase scan and the stay-inside-existing-infrastructure expectation in framework-agnostic wording, (d) explicitly permits new additions when no existing primitive covers the need and requires the absence-of-primitive justification to be visible in the consultant output, and (e) carries equivalent semantic content across both copies so the contract is symmetric across consultants.

## Scope

This issue makes a small textual addition to two existing SKILL.md files. No new sections, no new lenses, no new phases, no new artifacts, no new state prefixes.

In scope:

- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`:
  - Insert the new in-line "host codebase scan and stay-inside" rule once at the top of `## Standard Review Sequence` (between the section heading and the numbered passes), so it visibly governs the five numbered passes (Initial Codex pass, Initial Claude pass, Codex rebuttal pass, Claude rebuttal pass, Synthesis pass).
  - Add a one-line cross-reference from inside `## Synthesis Rule` (lifted into the existing step 6: "Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path." → extend to also name the host-codebase fit) so synthesis-only entry points (when a user attaches with explicit synthesis intent) pick up the same expectation.
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`:
  - Apply the equivalent insertion at the top of `## Standard Review Sequence`.
  - Apply the equivalent cross-reference inside `## Synthesis Rule` step 6.
  - Wording matches semantically; the Codex copy's existing voice (slightly more verbose, more beginner-friendly framing in `## Disagreement Walkthrough Standard`) is preserved.
- Both copies' new rule wording is framework-agnostic. It uses generic terms (modules, scripts, conventions, folder layout, naming conventions, abstraction types, placement patterns, configuration / registration patterns, extension points) and never names a specific framework, stack, language, or repo.
- The new rule explicitly permits new code/folders/files/abstractions when no existing primitive covers the need, AND requires the absence-of-primitive justification to be visible in the consultant output (the consultant must name the primitives examined and why each was insufficient, or explicitly state that no comparable primitive exists in the codebase).
- Both copies preserve byte-for-byte equivalence on every line not directly modified by the insertion.

Out of scope:

- The `seed-issue`, `implement-issue`, `check-issue`, and `merge-issue` skills (other framework skills are not modified).
- Any host-repo-specific cleanup or convention work in the Tamdoma framework, satellite-network worktrees, or any consumer repo.
- New review lenses, new mandatory sections, new consultant artifacts, new state prefixes.
- A separate "infrastructure scan" pass with its own output file.
- Rewording or restructuring of the existing `## Standard Review Sequence`, `## Synthesis Rule`, `## Required User Intent Block`, or `## Output Standard` sections beyond the minimal insertion.
- Coordinated rollout, deprecation, or migration of existing in-flight issues. The rule applies to new passes from the moment the SKILL.md files are updated; existing in-flight consultant files are not retroactively required to add an infrastructure-scan paragraph.

## Non-Goals

- Naming any specific framework, runtime, language, build system, or repo in the rule's wording. The rule must be framework-agnostic in text and context-specific in behavior.
- Mandating a specific host-codebase-scan tool, command, or output format. The skill remains prompt-native; consultants are LLMs that read the host codebase the same way they read the phase brief — through the available tools (Read, Grep, Glob, etc.).
- Adding the rule to the planning or implementation lens lists (would inflate the lens count from six to seven and change the brief shape).
- Adding the rule as a new "review-lens" sub-bullet inside the existing planning or implementation lens lists. The intent is that the scan precedes lens application, not that it becomes one of the lenses.
- Forcing every consultant artifact to enumerate every existing primitive examined. The justification requirement applies only to new additions (new files, folders, abstractions, naming conventions, or placement locations being recommended).
- Producing a "host-codebase scan report" as a separate artifact. The scan is in-line; its output is the consultant's recommendation grounded in the host codebase, not a separate document.

## Deliverables

1. Edit to `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`:
   - One-paragraph (or tight bullet list) new rule inserted at the top of `## Standard Review Sequence`, before the five numbered passes. Approximately 5–8 sentences or 4–6 bullets.
   - One-line extension or cross-reference inside `## Synthesis Rule` step 6 so synthesis-only entry points carry the same expectation.
2. Equivalent edit to `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`:
   - Same insertion point, same semantic content. Voice may match the Codex copy's slightly plainer style (consistent with the existing tone differences in `## Disagreement Walkthrough Standard` between the two copies).
3. Verification:
   - Both files parse as valid markdown (no broken sections, no orphan anchor references).
   - Both files preserve every other section verbatim.
   - The insertion appears in `## Standard Review Sequence` AND is cross-referenced from `## Synthesis Rule` in both copies.
   - Spot-check by reading both files and confirming: framework-agnostic wording, host-codebase-scan expectation visible at the top of the section, the explicit "new primitives are permitted when no existing one fits" allowance is present, and the absence-of-primitive justification requirement is present.

## Inputs Reviewed

- Portable seed report `issues/P-draft-fix.consult-issue.md` (this issue's source).
- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` — the Claude global copy of the skill, all 557 lines. Specifically: `## Standard Review Sequence` (lines 129–163), `## Synthesis Rule` (lines 488–503), `## Required User Intent Block` (lines 103–127, including the existing "Complexity posture" default that prefers reuse over parallel paths), `## Single-Agent Review Standard` (lines 335–357), `## Attach Flow` (lines 271–311), `## Portable Seed Report Import Flow` (lines 235–269).
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` — the Codex global copy, all 555 lines. Same sections at corresponding line ranges. Differences from the Claude copy are confined to: (a) the consultant-name ordering in canonical file lists (`codex.md` listed before `claude.md` in the Codex copy), (b) `## Issue Root State Prefix` line 41–43 has slightly different wording about approval gates, (c) `## Disagreement Walkthrough Standard` lines 425–477 use a plainer / more verbose teaching-voice style in the Codex copy.
- User clarification at issue creation time: "this issue doesn't mean that these skills can't create new code and folders, but that everything must be consistent with the infrastructure and naming conventions of the existing codebase. If something new is being added, it must be because the existing codebase doesn't already have a primitive for it."
- Existing consultant-file shapes from a sibling worktree: `D:\Code\Tamdoma\tamdoma-framework\issues\satellite-network\05-skills-status-and-maintenance\I-draft-pbn-status-html-report\planning\claude.md` (used as a structural reference for the depth and format of an independent position).
- Tamdoma framework structure: orchestrator at `.claude/workflow/orchestrator.md`, hooks at `.claude/hooks/`, skill folders under `.claude/skills/[prefix]-[name]/`, project state at `/.spec/`. Confirmed that the framework's own infrastructure (skills, hooks, principles files, state machine, handoff schema) is exactly the kind of thing the new rule would require consultants to scan and reuse before inventing parallel paths.

## Findings

1. **The gap exists in both copies and is symmetric.** Neither copy of `## Standard Review Sequence` requires the consultant to read the host codebase. Each numbered pass lists exactly the same artifacts as required reading: phase `plan.md`, sibling `planning/plan.md` (in implementation phases), and the peer consultant file (in rebuttal or synthesis modes). The host repo is mentioned only obliquely in `## Single-Agent Review Standard` line 6 ("Make material issues evidence-backed") and `## Synthesis Rule` line 11 ("Use actual repo evidence for the walkthrough"), neither of which mandates an active scan before writing the position.

2. **The existing "Complexity posture" default is in the right spirit but the wrong scope.** Lines 127 (Claude) / 125 (Codex) read: "Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths." This is a value statement about the change being recommended, not an instruction to learn what's already in the host codebase before recommending. A consultant can satisfy "lowest net complexity" while still ignoring the host's actual infrastructure (e.g., by inventing a brand-new lightweight helper instead of reusing a slightly heavier existing helper).

3. **Synthesis Rule line 6 is close but framework-agnostic in the wrong way.** Step 6 says: "Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path." "Whole-framework fit" is ambiguous: it could mean fit-with-the-Tamdoma-framework, fit-with-the-consult-issue-framework-of-rules, or fit-with-the-host-codebase. In practice, consultants read this as the second meaning. The new rule needs to explicitly call out host-codebase fit.

4. **The seed report's structural shape is correct.** Single in-line rule at the top of `## Standard Review Sequence`, mirrored / cross-referenced from `## Synthesis Rule`, framework-agnostic wording, no new section. This is the minimum surface change that produces the maximum semantic coverage.

5. **The user's clarification refines the wording, not the structure.** The seed report's "Reuse or reshape what is already there instead of introducing parallel paths, new naming conventions, new abstraction types, or new placement locations" reads (out of context) as a near-prohibition on new things. The user's clarification expands it: new things ARE permitted, but only when (a) consistent with existing conventions and (b) justified by the absence of an existing primitive. The final rule wording must carry both halves explicitly so it cannot be misread as a blanket no-new-things rule.

6. **Two locations is the minimum needed for full coverage.** A rule placed only at the top of `## Standard Review Sequence` covers the five numbered passes when consultants read the section in order. But synthesis-only entry points (a user attaches with `consult-issue ... synthesize`) may follow `## Attach Flow` and `## Synthesis Rule` without re-reading `## Standard Review Sequence` first. A one-line cross-reference from inside `## Synthesis Rule` step 6 closes that gap. One-location-only placement risks the synthesis-only attach case escaping the rule.

7. **Voice asymmetry between the two copies must be preserved.** The Codex copy's `## Disagreement Walkthrough Standard` (lines 425–477) uses plainer, more beginner-friendly framing than the Claude copy's (lines 426–486). Forcing verbatim parity for the new rule would subtly disrupt that established tone difference. The semantic content must be equivalent; the voice may follow each copy's existing register.

8. **The new rule does not need to mandate scan tooling.** The skill is prompt-native and the consultants (LLMs) already have file-read, glob, and grep tools available. Mandating a specific scan command would couple the SKILL.md to a specific tooling surface and break the framework-agnostic constraint. The rule should describe the scan as a behavior (read enough of the host codebase to ground the recommendation) and leave the mechanics to the consultant's available tools.

## Decision Framing

The seed report's recommended direction and the user's clarification together pin most decisions. Six framing questions remain that synthesis must close.

- **F1. Insertion location.** Top of `## Standard Review Sequence` only, vs. top of section + one-line cross-reference inside `## Synthesis Rule` step 6. Lean: section + cross-reference (Finding 6 above).
- **F2. Form.** Single paragraph vs. tight bullet list. Lean: tight bullet list (4–6 bullets) so each behavior (scan first, prefer existing infrastructure, follow naming conventions, justify any new addition by absence of an existing primitive, apply to all three passes) is individually visible. A paragraph risks burying one of the requirements.
- **F3. Length.** 4–6 bullets totaling roughly 8–12 lines. Lean: target 4–6 bullets, ~10 lines, no inline examples (examples would risk naming a specific framework or stack and break the agnostic constraint).
- **F4. Wording of the "new is permitted" allowance.** The rule must permit new additions explicitly. Two options: (a) embed the allowance in the same bullet that mandates reuse ("Reuse or reshape ... when an existing primitive covers the need; otherwise, add a new primitive that follows the host's existing conventions, and make the absence-of-primitive reason visible in the consultant output"), or (b) split into two bullets (one for reuse, one for justified new additions). Lean: option (a) one bullet, two clauses, so the allowance and the requirement are visibly tied.
- **F5. Justification visibility format.** The rule requires the consultant output to make the absence-of-primitive justification visible. Two options: (a) require the justification "in the consultant output" without specifying where, (b) require it adjacent to the recommendation itself (in `# Recommended Direction` or in the synthesis brief's `## Decision`). Lean: option (a) — the rule says "make that reason visible in the consultant output" without prescribing a location, which preserves consultant-author flexibility and avoids forcing a section-level structural change to `claude.md` / `codex.md`.
- **F6. Voice parity.** Forcing verbatim parity vs. preserving each copy's existing voice. Lean: preserve voice; require semantic equivalence. The new rule in the Codex copy may use slightly plainer wording (e.g., "scan how the host codebase actually works" rather than "scan the host codebase's modules and conventions enough to") while carrying the same content.

## Detailed Checklist

### Pre-edit verification

- [ ] Confirm both `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` exist and are writable.
- [ ] Diff the two copies (a quick visual scan, not a `git diff` since they live in separate user-home folders) to confirm `## Standard Review Sequence` and `## Synthesis Rule` line up section-for-section.
- [ ] Confirm no in-flight `consult-issue` invocation is currently running against either copy at edit time.
- [ ] Re-read the seed report and the user clarification one final time before drafting the rule wording, so the "new is permitted" allowance and the "absence-of-primitive justification" requirement are both encoded.

### Rule wording draft (single canonical text, both copies share semantic content)

- [ ] Open with a one-sentence framing: "Before any pass below — initial independent position, rebuttal addendum, or synthesis — scan the host codebase enough to ground the recommendation in how it actually works."
- [ ] First behavior bullet: scan modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code live, configuration and registration patterns, and extension points.
- [ ] Second behavior bullet: prefer reusing or reshaping existing infrastructure over introducing parallel paths.
- [ ] Third behavior bullet (the user-clarified allowance): adding new code, files, folders, abstractions, or placement locations is permitted ONLY when no existing primitive covers the need; new additions must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration / extension points. Make the absence-of-primitive justification visible in the consultant output.
- [ ] Fourth behavior bullet: rebuttals must measure the peer's recommendation against the same host-codebase reality, not against an abstract ideal or a different codebase's patterns.
- [ ] Fifth behavior bullet (synthesis-specific): when synthesizing, weigh both consultant positions through the host-codebase fit alongside the six internal review lenses; do not promote a recommendation that quietly clashes with the host's existing infrastructure.
- [ ] Confirm the wording does NOT name any specific framework, stack, language, runtime, or repo (Tamdoma, satellite-network, Astro, Cloudflare, Bun, TypeScript, etc. are forbidden in the rule text).

### Apply edits

- [ ] Edit `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`: insert the new rule directly after the `## Standard Review Sequence` heading and before the numbered list `1. Initial Codex pass`. Use a `### Host-codebase scan` sub-heading IF the existing convention permits it; otherwise insert as plain prose + bullets without a sub-heading. (Lean: no sub-heading — adding one creates a new heading and may violate the no-new-section constraint.)
- [ ] Extend `## Synthesis Rule` step 6 inside the same file from "Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path." to "Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path." (One inserted clause, no added line.)
- [ ] Edit `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`: apply the same insertion at the same location, using the Codex copy's slightly plainer voice. Apply the same one-clause extension to `## Synthesis Rule` step 6 (Codex copy: `## Synthesis Rule` step 6 is at line 492).
- [ ] Verify both edits with a final read of each file: `## Standard Review Sequence` carries the new rule, `## Synthesis Rule` step 6 carries the cross-reference, every other line is byte-identical to the pre-edit content.

### Verification

- [ ] Re-read both updated SKILL.md files end-to-end and confirm:
  - The new rule is visibly governing the five numbered passes (initial positions, rebuttals, synthesis).
  - The wording is framework-agnostic.
  - The "new is permitted" allowance and "absence-of-primitive justification" requirement are both present.
  - No new section, sub-heading, lens, prefix, or artifact has been added.
  - No surrounding rule has been rewritten beyond the minimal insertion.
- [ ] Confirm the change is localized to two files; nothing else under `~/.claude/` or `~/.codex/` was touched.
- [ ] Run a smoke test: open a fresh `consult-issue` workflow against any new or imported issue and confirm the consultant's first action is to scan the host codebase before drafting the position.
- [ ] Confirm both `seed-issue`, `implement-issue`, `check-issue`, and `merge-issue` skill files are unchanged (the issue's exclusion).

## Acceptance Criteria

- The `consult-issue` skill, in both the Claude global copy at `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and the Codex global copy at `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`, contains an explicit rule stating that every consultant pass — initial independent position, rebuttal addendum, and synthesis — must first scan how the host codebase currently works (including its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, configuration / registration patterns, and established patterns for where documents/scripts/code are placed) and then keep its recommendation inside that codebase's own infrastructure where possible, preferring reuse or reshape over parallel paths, new naming conventions, new abstraction types, or new placement locations.
- The rule explicitly permits new code, files, folders, abstractions, naming, or placement locations when no existing primitive covers the need, AND requires that any such new addition follow the host codebase's existing conventions AND that the absence-of-primitive justification be visible in the consultant output.
- The rule visibly applies across all phases of the workflow, not just one. A reader of the skill should be able to see that the same scan-and-stay-inside expectation governs initial positions, rebuttals, and synthesis alike. This is achieved by placement at the top of `## Standard Review Sequence` (governing all five numbered passes) AND by a one-clause cross-reference from inside `## Synthesis Rule` step 6 (governing synthesis-only attach entry points).
- The rule's wording does not name any specific framework, stack, language, runtime, or repo, so it applies uniformly to any codebase the skill is run inside; at the same time, the rule requires the consultant to be context-aware of, and bound by, the actual infrastructure of whichever codebase the skill is currently running in.
- The rule lives inside an existing section (`## Standard Review Sequence` and `## Synthesis Rule`), not in a new section.
- No new mental models, file roles, phases, prefixes, lenses, or required artifacts are added.
- The change is a small textual addition; surrounding rules are not rewritten.
- Both the Claude and Codex versions carry semantically equivalent wording so the contract stays symmetric across consultants and across phases. Verbatim parity is not required; voice may follow each copy's existing register.

## Done Means

- Both `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` carry the new in-line rule at the top of `## Standard Review Sequence` AND the cross-reference inside `## Synthesis Rule` step 6.
- A direct read of either file shows: the rule is framework-agnostic, the host-codebase-scan expectation is named, the reuse-over-parallel-paths preference is explicit, the new-is-permitted allowance is explicit, and the absence-of-primitive justification requirement is explicit.
- A direct read of either file shows: no new section, no new lens, no new state prefix, no new consultant artifact, no new sub-heading inside the existing sections.
- The remaining 99% of each SKILL.md file is byte-identical to its pre-edit content.
- Spot-check: opening a fresh consult-issue workflow against this very issue's `implementation/` phase produces a Claude or Codex independent position whose first action is a host-codebase scan grounded in the Tamdoma framework's actual infrastructure (`.claude/skills/`, `.claude/hooks/`, `.claude/workflow/`, `/.spec/`, etc.).

## Addendum Log

- **Seed import (this entry):** Imported portable seed report `issues/P-draft-fix.consult-issue.md` into the canonical planning brief structure on 2026-05-09. Carried forward the report's user intent, observed symptom, expected behavior, violated framework intent, broken systemic contract, recommended direction, acceptance criteria, and constraints / exclusions.
- **User clarification (this entry):** At issue creation, the user clarified: "this issue doesn't mean that these skills can't create new code and folders, but that everything must be consistent with the infrastructure and naming conventions of the existing codebase. If something new is being added, it must be because the existing codebase doesn't already have a primitive for it." This clarification has been encoded into the User Intent Snapshot (Outcome sought + Constraints and exclusions), the Decision Framing (F4), the Detailed Checklist (third behavior bullet), and the Acceptance Criteria (second bullet). The rule wording must permit new additions explicitly while requiring (a) consistency with existing conventions and (b) absence-of-primitive justification.
