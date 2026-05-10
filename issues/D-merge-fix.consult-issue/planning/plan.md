# Planning — Fix consult-issue host-codebase awareness

## User Intent Snapshot

- **Requested change**: Make the `consult-issue` skill (both the Claude global copy at `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and the Codex global copy at `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`) actively context-aware of the host codebase across every existing pass it runs. Independent positions, rebuttal addendums, and synthesis must each begin by scanning how the host codebase actually works (modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code are placed, configuration and registration patterns, and extension points) and then keep their recommendations inside that codebase's own infrastructure where possible.
- **Outcome sought**: Consultant positions, rebuttals, and synthesized `plan.md` briefs reflect what the host codebase already provides and prefer reusing or reshaping its existing infrastructure, naming conventions, abstraction types, and placement patterns over inventing parallel paths or importing patterns from unrelated codebases. The rule does NOT forbid new code, files, folders, or abstractions; it requires that every new thing (a) follow the host codebase's existing conventions, and (b) be justified by the absence of an existing primitive that already covers the need.
- **Why this matters now**: Without an active host-codebase scan, the dual-consult workflow produces technically coherent plans that quietly clash with the host repo's modules, scripts, conventions, folder layout, and extension points, forcing rework during implementation. The same skill is invoked across multiple consumer codebases (Tamdoma framework, satellite-network worktrees, future framework consumers); the gap is symmetric across the Claude and Codex copies and across every phase of the workflow.
- **Constraints and exclusions**:
  - Do not add a new section, new heading (including any `###` sub-heading inside the existing `##` sections), new state prefix, or new consultant artifact.
  - Do not add a new review lens to the planning or implementation lens lists.
  - Do not introduce a separate "infrastructure audit" pass, a separate gate, or a separate output requirement in `claude.md` / `codex.md`.
  - Do not rephrase or restructure the existing `Standard Review Sequence`, `Synthesis Rule`, or `Output Standard` beyond the minimal insertion needed.
  - Do not change the `seed-issue` or `merge-issue` skills. (Originally also forbade `implement-issue` and `check-issue`; superseded 2026-05-10 by Path B scope expansion — see `## Path B Scope Expansion Addendum`.)
  - The rule's wording must NOT name any specific framework, stack, or repo so the same text applies uniformly across every codebase the skill is invoked inside.
  - The rule MUST permit new code, folders, files, abstractions, and naming when an existing primitive does not cover the need, provided the new addition still follows the host codebase's existing conventions.
  - The step-6 edit to `## Synthesis Rule` is additive only: `host-codebase fit` is inserted beside `whole-framework fit`; the existing `whole-framework fit` clause is never replaced.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The change is a small textual addition to two SKILL.md files; surrounding rules are not rewritten.
- **Decision trigger**: Locked when both `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` carry a single in-line rule that (a) governs every numbered pass under `## Standard Review Sequence` (initial positions, rebuttals, synthesis), (b) is visibly cross-referenced or mirrored from `## Synthesis Rule` so synthesis-only entry points pick it up, (c) names the host-codebase scan and the stay-inside-existing-infrastructure expectation in framework-agnostic wording, (d) explicitly permits new additions when no existing primitive covers the need and requires the absence-of-primitive justification to be visible in the consultant output, and (e) carries semantically equivalent content across both copies so the contract is symmetric across consultants.

## Scope

This issue makes a small textual addition to the two `consult-issue` SKILL.md files. Path B also authorizes the sibling-skill additions captured later in `## Path B Scope Expansion Addendum`. No new sections, no new headings, no new lenses, no new phases, no new artifacts, no new state prefixes are added to `consult-issue`.

In scope:

- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`:
  - Insert the canonical Claude-voice rule block (one opening sentence + five bullets) directly after the `## Standard Review Sequence` heading and before `1. Initial Codex pass`. Plain prose plus bullets, no `###` sub-heading. Blank line above and below the inserted block.
  - Apply the one-clause additive edit to `## Synthesis Rule` step 6 (line 495): insert `the host-codebase fit, ` between `the phase brief, ` and `the whole-framework fit,`.
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`:
  - Insert the canonical Codex-voice rule block at the same location with the same five obligations and the same opening sentence in Codex-voice prose.
  - Apply the same one-clause additive edit to `## Synthesis Rule` step 6 (line 492).
- Both copies' new rule wording is framework-agnostic. It uses generic terms (modules, scripts, conventions, folder layout, naming conventions, abstraction types, placement patterns, configuration / registration patterns, extension points) and never names a specific framework, stack, language, or repo.
- The new rule explicitly permits new code, folders, files, abstractions, and placement locations when no existing primitive covers the need, AND requires that the new addition follow the host codebase's existing conventions, AND requires the absence-of-primitive justification to be visible in the consultant output (only when a new addition is being recommended; no full inventory is required for every recommendation).
- Both copies preserve byte-for-byte equivalence on every line not directly modified by the insertion.

Out of scope:

- The `seed-issue` and `merge-issue` skills remain out of scope and unchanged. `implement-issue` and `check-issue` are in scope only for the Path B sibling-skill additions captured in `## Path B Scope Expansion Addendum`.
- Any host-repo-specific cleanup or convention work in the Tamdoma framework, satellite-network worktrees, or any consumer repo.
- New review lenses, new mandatory sections, new consultant artifacts, new state prefixes, new sub-headings inside the existing `##` sections.
- A separate "infrastructure scan" pass with its own output file.
- Rewording or restructuring of the existing `## Standard Review Sequence`, `## Synthesis Rule`, `## Required User Intent Block`, or `## Output Standard` sections beyond the minimal insertion.
- Coordinated rollout, deprecation, or migration of existing in-flight issues. The rule applies to new passes from the moment the SKILL.md files are updated; existing in-flight consultant files are not retroactively required to add an infrastructure-scan paragraph.

## Non-Goals

- Naming any specific framework, runtime, language, build system, or repo in the rule's wording. The rule must be framework-agnostic in text and context-specific in behavior.
- Mandating a specific host-codebase-scan tool, command, or output format. The skill remains prompt-native; consultants are LLMs that read the host codebase the same way they read the phase brief — through the available tools (Read, Grep, Glob, etc.).
- Adding the rule to the planning or implementation lens lists (would inflate the lens count from six to seven and change the brief shape).
- Adding the rule as a new "review-lens" sub-bullet inside the existing planning or implementation lens lists. The intent is that the scan precedes lens application, not that it becomes one of the lenses.
- Forcing every consultant artifact to enumerate every existing primitive examined. The justification requirement applies only to new additions (new files, folders, abstractions, naming conventions, or placement locations being recommended). The primitive-kind enumeration in the rule reads as definitional, not procedural — it tells the consultant what counts as a primitive when asserting absence, not what to inventory on every recommendation.
- Producing a "host-codebase scan report" as a separate artifact. The scan is in-line; its output is the consultant's recommendation grounded in the host codebase, not a separate document.
- Replacing `whole-framework fit` in `## Synthesis Rule` step 6. The edit is additive only.

## Deliverables

1. Edit to `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`:
   - **Canonical Claude-voice rule block**, inserted directly after the `## Standard Review Sequence` heading and before `1. Initial Codex pass`:

     ```markdown
     Before any pass below — initial independent position, rebuttal addendum, or synthesis — read enough of the host codebase (its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code live, configuration and registration patterns, and extension points) to ground the recommendation in how that codebase actually works.

     - Reuse or reshape what the host codebase already provides instead of introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations.
     - Adding new code, files, folders, abstractions, or placement locations is permitted only when no existing primitive of any kind — module, helper, configuration, convention, or extension point — covers the need; any such new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration / extension points, and the absence-of-primitive justification must be visible in the consultant output.
     - When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase.
     - When synthesizing, weigh both consultant positions through host-codebase fit alongside the six internal review lenses; do not promote a recommendation that quietly clashes with the host codebase's existing infrastructure.
     - This rule applies uniformly to whatever codebase the skill is currently running inside; the wording is framework-agnostic, but the behavior it requires is context-specific to the host repo.
     ```

   - **One-clause additive edit to `## Synthesis Rule` step 6** (Claude copy line 495):
     - Before: `6. Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path.`
     - After: `6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.`

2. Edit to `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`:
   - **Canonical Codex-voice rule block**, inserted at the same structural location:

     ```markdown
     Before any pass below — initial independent position, rebuttal addendum, or synthesis — first read enough of the host codebase to understand how it actually works. That includes the modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents, scripts, and code live, configuration and registration patterns, and extension points. The recommendation that comes out of the pass must be grounded in that scan.

     - Prefer reusing or reshaping what the host codebase already provides over introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations.
     - Adding new code, new files, new folders, new abstractions, or new placement locations is permitted, but only when no existing primitive of any kind — whether a module, helper, configuration, convention, or extension point — covers the need. Any new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration or extension points. The absence-of-primitive reason must be visible in the consultant output.
     - When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase; the rebuttal must be grounded in the same scan that grounds the independent position.
     - When synthesizing, weigh both consultant positions through host-codebase fit alongside the six internal review lenses. Do not promote a recommendation that quietly clashes with the host codebase's existing infrastructure.
     - The rule's wording is framework-agnostic so the same text applies to whatever codebase this skill is invoked inside; the behavior it mandates is context-specific to whichever codebase that is.
     ```

   - **One-clause additive edit to `## Synthesis Rule` step 6** (Codex copy line 492):
     - Before: `6. Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path.`
     - After: `6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.`

3. **Implementation latitude on the canonical wording**: The two voice variants above are canonical baseline wording. Implementation may make minor copy edits (word substitution, conjunction adjustment, em-dash to comma reflow) to fit each file's surrounding cadence, but must NOT (a) drop any of the five bullets, (b) drop the opening sentence, (c) modify the obligations stated in any bullet (the active-read scan, the reuse preference, the new-additions allowance with absence-of-primitive justification, the rebuttal coverage, the synthesis coverage, the framework-agnostic-wording / context-specific-behavior closing), (d) modify the one-clause step-6 extension, or (e) introduce framework-specific examples, names, or paths in the rule text.

4. Verification:
   - Both files parse as valid markdown (no broken sections, no orphan anchor references).
   - Both files preserve every other section verbatim.
   - The insertion appears in `## Standard Review Sequence` AND the cross-reference appears inside `## Synthesis Rule` step 6 in both copies.
   - Spot-check by direct read of both files end-to-end: the rule is visible to a future consultant reading the section in order, framework-agnostic wording, host-codebase-scan expectation visible at the top of the section, the explicit "new primitives are permitted when no existing one fits" allowance is present, the absence-of-primitive justification requirement is present (gated to new additions), and the additive step-6 edit preserves `whole-framework fit`.
   - No fresh consult-issue invocation against this issue is required as a smoke test (read-level verification only).

## Inputs Reviewed

- Portable seed report `issues/P-draft-fix.consult-issue.md` (this issue's source).
- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` — the Claude global copy of the skill, all 557 lines. Specifically: `## Standard Review Sequence` (lines 129–163), `## Synthesis Rule` (lines 488–503), `## Required User Intent Block` (lines 103–127, including the existing "Complexity posture" default that prefers reuse over parallel paths), `## Single-Agent Review Standard` (lines 335–357), `## Attach Flow` (lines 271–311), `## Portable Seed Report Import Flow` (lines 235–269).
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` — the Codex global copy, all 555 lines. Same sections at corresponding line ranges. Differences from the Claude copy are confined to: (a) the consultant-name ordering in canonical file lists (`codex.md` listed before `claude.md` in the Codex copy), (b) `## Issue Root State Prefix` line 41–43 has slightly different wording about approval gates, (c) `## Disagreement Walkthrough Standard` lines 425–477 use a plainer / more verbose teaching-voice style in the Codex copy.
- User clarification at issue creation time: "this issue doesn't mean that these skills can't create new code and folders, but that everything must be consistent with the infrastructure and naming conventions of the existing codebase. If something new is being added, it must be because the existing codebase doesn't already have a primitive for it."
- Existing consultant-file shapes from a sibling worktree: `D:\Code\Tamdoma\tamdoma-framework\issues\satellite-network\05-skills-status-and-maintenance\I-draft-pbn-status-html-report\planning\claude.md` (used as a structural reference for the depth and format of an independent position).
- Tamdoma framework structure: orchestrator at `.claude/workflow/orchestrator.md`, hooks at `.claude/hooks/`, skill folders under `.claude/skills/[prefix]-[name]/`, project state at `/.spec/`, naming convention at `.claude/docs/naming-convention.md`, skill shape contract at `.claude/workflow/skill-shape-contract.md`. The skill-shape-contract line 10 explicitly authorizes `SKILL.md` to contain "skill-wide invariants" — the new in-line rule at the top of `## Standard Review Sequence` is exactly such an invariant, which means the change is contract-compliant by an existing framework standard rather than only by the absence of a constraint.
- `package.json` `skills:scan` script: bound to `.claude/hooks/scripts/scan-skill-shape.ts`, scans `.claude/skills/` inside the repo only. Both target SKILL.md files live outside the repo (`C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`), so the framework's skill-shape scanner is structurally incapable of validating these edits. Verification must be direct read of both global files.

## Findings

1. **The gap exists in both copies and is symmetric.** Neither copy of `## Standard Review Sequence` requires the consultant to read the host codebase. Each numbered pass lists exactly the same artifacts as required reading: phase `plan.md`, sibling `planning/plan.md` (in implementation phases), and the peer consultant file (in rebuttal or synthesis modes). The host repo is mentioned only obliquely in `## Single-Agent Review Standard` line 6 ("Make material issues evidence-backed") and `## Synthesis Rule` line 11 ("Use actual repo evidence for the walkthrough"), neither of which mandates an active scan before writing the position.

2. **The existing "Complexity posture" default is in the right spirit but the wrong scope.** Lines 127 (Claude) / 125 (Codex) read: "Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths." This is a value statement about the change being recommended, not an instruction to learn what's already in the host codebase before recommending. A consultant can satisfy "lowest net complexity" while still ignoring the host's actual infrastructure (e.g., by inventing a brand-new lightweight helper instead of reusing a slightly heavier existing helper). The new rule complements, rather than duplicates, the Complexity posture: the Complexity posture governs the change being recommended; the new rule governs how the consultant grounds the recommendation in the host codebase.

3. **Synthesis Rule line 6 is close but framework-agnostic in the wrong way.** Step 6 says: "Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path." "Whole-framework fit" is ambiguous: it could mean fit-with-the-Tamdoma-framework, fit-with-the-consult-issue-framework-of-rules, or fit-with-the-host-codebase. In practice, consultants read this as the second meaning. The new rule needs to explicitly call out host-codebase fit. The fix is additive (insert `host-codebase fit` beside `whole-framework fit`); replacing `whole-framework fit` would lose the consult-workflow's-own-rules concept that has independent value.

4. **The skill-shape contract authorizes the placement.** `.claude/workflow/skill-shape-contract.md` line 10: "SKILL.md is the local entrypoint for the skill. It contains guidance that is universal within that skill: startup rules, handoff-reading rules, logging requirements, verification rules, skill-wide invariants, and navigation into the skill's advertised subroutine catalog." A new in-line rule at the top of `## Standard Review Sequence` is exactly a skill-wide invariant, so the placement is contract-compliant by an existing framework standard rather than only by the absence of a constraint.

5. **The seed report's structural shape is correct and survived rebuttal.** Single in-line rule at the top of `## Standard Review Sequence`, mirrored by a one-clause additive edit inside `## Synthesis Rule` step 6, framework-agnostic wording, no new section, no new sub-heading. This is the minimum surface change that produces the maximum semantic coverage. Both consultants converged on this shape.

6. **The user's clarification refines the wording, not the structure.** The seed report's "Reuse or reshape what is already there instead of introducing parallel paths, new naming conventions, new abstraction types, or new placement locations" reads (out of context) as a near-prohibition on new things. The user's clarification expands it: new things ARE permitted, but only when (a) consistent with existing conventions and (b) justified by the absence of an existing primitive. The final rule wording carries both halves explicitly inside the same bullet so it cannot be misread as a blanket no-new-things rule.

7. **Two locations is the minimum needed for full coverage.** A rule placed only at the top of `## Standard Review Sequence` covers the five numbered passes when consultants read the section in order. But synthesis-only entry points (a user attaches with `consult-issue ... synthesize`) may follow `## Attach Flow` and `## Synthesis Rule` without re-reading `## Standard Review Sequence` first. A one-clause cross-reference inside `## Synthesis Rule` step 6 closes that gap. One-location-only placement risks the synthesis-only attach case escaping the rule.

8. **Voice asymmetry between the two copies is preserved by design.** The Codex copy's `## Disagreement Walkthrough Standard` (lines 425–477) uses plainer, more beginner-friendly framing than the Claude copy's (lines 426–486); the canonical lists order consultants differently. Forcing verbatim parity for the new rule would subtly disrupt that established tone difference. The contract requires semantic equivalence; the voice follows each copy's existing register. F6 closes on this evidence.

9. **The new rule does not need to mandate scan tooling.** The skill is prompt-native and the consultants (LLMs) already have file-read, glob, and grep tools available. Mandating a specific scan command would couple the SKILL.md to a specific tooling surface and break the framework-agnostic constraint. The rule describes the scan as a behavior (read enough of the host codebase to ground the recommendation) and leaves the mechanics to the consultant's available tools.

10. **The primitive-kind enumeration is definitional, not procedural.** A 7-item parenthetical enumeration (the Claude position's original wording) read by a future consultant under deadline could land as procedural ("I must check each of these and report findings") even if it is definitional ("these are what count as primitives when you assert none exists"). The synthesized rule uses a 5-item form ("module, helper, configuration, convention, or extension point") with an explicit "of any kind" prefix that frames the enumeration as illustrative, not as an audit checklist. This preserves protection against narrow-interpretation gaming (a consultant cannot claim "no existing primitive" by silently restricting the search to one kind of thing — the "of any kind" framing forces a broader search) while reading as a tight definitional gloss.

11. **Repo-level scanners cannot validate the global-copy edit.** Both target SKILL.md files live outside the repo. `bun run skills:scan` and `bun run hooks:verify` cannot reach them. Verification is a direct read of both global files end-to-end, plus targeted text-search for the inserted block and the one-clause edit, plus before/after diffs of the two affected sections.

## Judge Synthesis

Both consultants converged on substantially the same answer through three rounds (initial positions, primary rebuttals, user-requested deeper rebuttal). The final synthesis position is:

- **Structural shape (no fork)**: Two SKILL.md edits, no other changes. Insertion at top of `## Standard Review Sequence` (plain prose + 5 bullets, no sub-heading) plus one-clause additive edit to `## Synthesis Rule` step 6.
- **Wording posture (no fork)**: Active "read" verb in the opening sentence; the user-clarification allowance embedded inside the same bullet as the reuse mandate; explicit rebuttal-pass coverage; explicit synthesis-pass coverage; framework-agnostic constraint embedded as a closing bullet so it self-documents inside the live rule.
- **F6 voice parity (closed on evidence)**: Semantic parity, voice preserved per file. Existing voice asymmetry in the two SKILL.md copies (consultant ordering, walkthrough-rules voice) is sufficient evidence to close this without user input.
- **M3 primitive-kind enumeration (modified to definitional form)**: 5-item enumeration with "of any kind" prefix. The Claude rebuttal's deeper-debate concession to Codex's audit-checklist concern lands here. Reads as definitional (what counts as a primitive when asserting absence), not procedural (what to inventory on every recommendation). Codex's reader-interpretation concern is addressed without forfeiting protection against narrow-interpretation gaming.
- **Pinned canonical wording (compromise)**: The synthesized brief carries the two voice variants as canonical baseline wording with explicit narrow latitude for implementation copy edits (word substitution, conjunction adjustment, em-dash-to-comma reflow), but no obligation drops, no bullet drops, no opening-sentence drop, no step-6-extension changes, no framework-specific examples. This addresses Codex's "copy exercise" concern while keeping F6's "preserved voice" enforceable against concrete prose.
- **Step-6 edit constraint (escalated to binding)**: Additive only. `host-codebase fit` is inserted beside `whole-framework fit`; the existing `whole-framework fit` clause is never replaced. Recorded in `## Constraints and exclusions` and in the Detailed Checklist as a binding constraint, not as a risk.
- **Verification (read-level only)**: Direct read of both global files end-to-end, targeted text-search for the inserted block, before/after diff of the two affected sections. No fresh consult-issue smoke invocation against this issue.

Both consultants applied the six review lenses internally and reached the same conclusions: QA (the gap is real and reproducible across both copies), Systems (the change is local to two files and does not touch downstream skills), Security (no security surface), Scale (no scale surface — the skill is prompt-native), Intent (the user clarification is correctly encoded structurally), DRY (the new rule complements rather than duplicates the existing Complexity posture default).

## Decision

Approved. The synthesized planning brief locks the following:

1. **Insertion location**: Top of `## Standard Review Sequence` in both global SKILL.md copies, directly after the heading and before `1. Initial Codex pass`. Plain prose plus 5 bullets. No sub-heading.
2. **Insertion content (Claude copy)**: The Claude-voice variant in `## Deliverables` item 1, verbatim or with minor copy-edit latitude per the implementation-latitude clause.
3. **Insertion content (Codex copy)**: The Codex-voice variant in `## Deliverables` item 2, verbatim or with minor copy-edit latitude per the implementation-latitude clause.
4. **Cross-reference (both copies)**: One-clause additive edit to `## Synthesis Rule` step 6: insert `the host-codebase fit, ` between `the phase brief, ` and `the whole-framework fit,`. Never replace `whole-framework fit`.
5. **Voice posture**: Semantic parity, preserved voice. F6 closed on evidence.
6. **Primitive enumeration**: 5-item form with "of any kind" prefix. Reads as definitional, not procedural. M3 modification adopted.
7. **Implementation latitude**: Canonical wording is baseline; minor copy edits permitted per the implementation-latitude clause; no obligation, bullet, or opening-sentence drops permitted; no framework-specific examples permitted.
8. **Verification**: Read-level only. No fresh consult-issue invocation against this issue.

No residual forks. The phase is awaiting user approval for advancement to `I-draft`.

## Detailed Checklist

### Pre-edit verification

- [ ] Confirm both `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` exist and are writable.
- [ ] Confirm the two copies' `## Standard Review Sequence` and `## Synthesis Rule` sections line up section-for-section (visual scan, not git diff — the two copies live in separate user-home folders).
- [ ] Confirm no in-flight `consult-issue` invocation is currently running against either copy at edit time.
- [ ] Re-read the canonical Claude-voice and Codex-voice variants in `## Deliverables` items 1 and 2 once more before applying the edits.

### Apply edits — Claude global copy

- [ ] Open `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`.
- [ ] Locate the `## Standard Review Sequence` heading (around line 129).
- [ ] Insert the canonical Claude-voice rule block (`## Deliverables` item 1) directly after the heading line and before `1. Initial Codex pass`. Blank line separates the heading from the rule block; blank line separates the rule block from `1. Initial Codex pass`. No `###` sub-heading.
- [ ] Locate `## Synthesis Rule` step 6 (around line 495). Apply the one-clause additive edit: insert `the host-codebase fit, ` between `the phase brief, ` and `the whole-framework fit,`. Confirm `the whole-framework fit, ` remains unchanged after the edit.
- [ ] Save the file.

### Apply edits — Codex global copy

- [ ] Open `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`.
- [ ] Locate the `## Standard Review Sequence` heading (around line 127).
- [ ] Insert the canonical Codex-voice rule block (`## Deliverables` item 2) directly after the heading line and before the first numbered pass. Blank line separates the heading from the rule block; blank line separates the rule block from the first numbered pass. No `###` sub-heading.
- [ ] Locate `## Synthesis Rule` step 6 (around line 492). Apply the same one-clause additive edit. Confirm `the whole-framework fit, ` remains unchanged after the edit.
- [ ] Save the file.

### Implementation-latitude guardrails

- [ ] If applying minor copy edits (word substitution, conjunction adjustment, em-dash-to-comma reflow) to fit each file's surrounding cadence, confirm after each edit that:
  - The opening sentence is present and uses the active "read" verb (or its semantic equivalent in the local voice).
  - All five bullets are present.
  - Each bullet's obligation is intact: (a) reuse preference, (b) new-additions allowance with absence-of-primitive justification, (c) rebuttal coverage, (d) synthesis coverage, (e) framework-agnostic-wording / context-specific-behavior closing.
  - The primitive-kind enumeration retains the "of any kind" definitional framing and the 5-item list (module, helper, configuration, convention, extension point).
  - The step-6 edit is additive only.
  - No framework-specific names, examples, or paths appear in the rule text.

### Verification

- [ ] Re-read both updated SKILL.md files end-to-end.
- [ ] Confirm `## Standard Review Sequence` carries the new rule visibly, before the five numbered passes.
- [ ] Confirm `## Synthesis Rule` step 6 carries the additive `host-codebase fit, ` clause without removing `whole-framework fit, `.
- [ ] Confirm every other line in each file is byte-identical to its pre-edit content (use a before/after diff captured at the start of the edit session).
- [ ] Confirm no new section, no new sub-heading, no new lens, no new state prefix, no new consultant artifact has been added.
- [ ] Confirm the rule is framework-agnostic: no Tamdoma, no satellite-network, no Astro, no Cloudflare, no Bun, no TypeScript, no Claude, no Codex, no specific stack name in the rule text.
- [ ] Confirm the "new is permitted" allowance and the "absence-of-primitive justification" requirement are both present in the new-additions bullet.
- [ ] Confirm the rebuttal-specific bullet and the synthesis-specific bullet are both present.
- [ ] Confirm the closing framework-agnostic-wording / context-specific-behavior bullet is present.
- [ ] Confirm `seed-issue` and `merge-issue` skill files at `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\` remain unchanged, and confirm `implement-issue` / `check-issue` carry only the Path B D5-D9 additions.
- [ ] Confirm the change is localized to two files; nothing else under `~/.claude/` or `~/.codex/` was touched.
- [ ] Do NOT run a fresh consult-issue invocation against this issue's `implementation/` phase as a smoke test (would create unrelated workflow artifacts; read-level verification is sufficient).

## Acceptance Criteria

- The `consult-issue` skill, in both the Claude global copy at `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and the Codex global copy at `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`, contains an explicit rule stating that every consultant pass — initial independent position, rebuttal addendum, and synthesis — must first read enough of the host codebase to understand how it currently works (including its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, configuration / registration patterns, and established patterns for where documents/scripts/code are placed) and then keep its recommendation inside that codebase's own infrastructure where possible, preferring reuse or reshape over parallel paths, new naming conventions, new abstraction types, or new placement locations.
- The rule explicitly permits new code, files, folders, abstractions, naming, or placement locations when no existing primitive of any kind covers the need, AND requires that any such new addition follow the host codebase's existing conventions AND that the absence-of-primitive justification be visible in the consultant output (gated to the new-additions case; no full inventory required for every recommendation).
- The rule visibly applies across all phases of the workflow, not just one. A reader of the skill should be able to see that the same scan-and-stay-inside expectation governs initial positions, rebuttals, and synthesis alike. This is achieved by placement at the top of `## Standard Review Sequence` (governing all five numbered passes) AND by a one-clause additive cross-reference from inside `## Synthesis Rule` step 6 (governing synthesis-only attach entry points).
- The rule's wording does not name any specific framework, stack, language, runtime, or repo, so it applies uniformly to any codebase the skill is run inside; at the same time, the rule requires the consultant to be context-aware of, and bound by, the actual infrastructure of whichever codebase the skill is currently running in. The closing bullet of the inserted block embeds this constraint inside the live rule itself so it self-documents across future edits.
- The rule lives inside an existing section (`## Standard Review Sequence` and `## Synthesis Rule`), not in a new section. No `###` sub-heading is introduced inside either existing section.
- No new mental models, file roles, phases, prefixes, lenses, or required artifacts are added.
- The change is a small textual addition; surrounding rules are not rewritten. The step-6 edit is additive only; `whole-framework fit` remains in place.
- Both the Claude and Codex versions carry semantically equivalent wording so the contract stays symmetric across consultants and across phases. Verbatim parity is not required; voice follows each copy's existing register.

## Done Means

- Both `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` carry the new in-line rule at the top of `## Standard Review Sequence` AND the additive cross-reference inside `## Synthesis Rule` step 6.
- A direct read of either file shows: the rule is framework-agnostic, the host-codebase-scan expectation is named and active-verb ("read"), the reuse-over-parallel-paths preference is explicit, the new-is-permitted allowance is explicit, the absence-of-primitive justification requirement is explicit and definitional (gated to new additions), the rebuttal-specific bullet is present, the synthesis-specific bullet is present, the closing framework-agnostic / context-specific bullet is present.
- A direct read of either file shows: no new section, no new lens, no new state prefix, no new consultant artifact, no new sub-heading inside the existing sections.
- The remaining 99% of each SKILL.md file is byte-identical to its pre-edit content.
- The step-6 edit is additive only: `host-codebase fit` appears beside `whole-framework fit`; both remain in the bullet.
- Read-level verification (direct file reads, targeted text searches, before/after diffs of the two affected sections) confirms all of the above without requiring a fresh consult-issue invocation against this issue.

## Path B Scope Expansion Addendum

(Added 2026-05-10 after check-issue review found that the implementer extended host-codebase content into `implement-issue` and `check-issue` SKILL.md files. The user chose Path B — authorize the sibling-skill extensions retroactively — over Path A (revert). This addendum captures the canonical wording for the additional edits and supersedes the original constraint that forbade modifying `implement-issue` and `check-issue`. The constraint forbidding `seed-issue` and `merge-issue` modifications remains in force; both copies of those two sibling skills were verified clean (0 matches for `host-codebase` and `host codebase`).)

### Newly authorized scope

In addition to the originally scoped two `consult-issue` SKILL.md edits, Path B authorizes the following six in-place textual additions across four sibling SKILL.md files:

- `C:\Users\ijura\.claude\skills\implement-issue\SKILL.md` — three additions.
- `C:\Users\ijura\.codex\skills\implement-issue\SKILL.md` — three additions, byte-identical to the Claude copy's additions.
- `C:\Users\ijura\.claude\skills\check-issue\SKILL.md` — two additions.
- `C:\Users\ijura\.codex\skills\check-issue\SKILL.md` — two additions, byte-identical to the Claude copy's additions.

Voice asymmetry between Claude / Codex copies is NOT preserved for these sibling-skill additions: the implementer used identical wording in both copies (different from how the `consult-issue` rule was handled). Path B accepts that uniform-wording approach for these sibling skills as the canonical state. Only `consult-issue` retains the explicit Claude-voice / Codex-voice variant split.

### Canonical sibling-skill wording (D5–D9)

**D5. `implement-issue` line 78 — scan-the-host-codebase obligation in the prep checklist** (both copies, byte-identical):

```
3. Inspect the live repo surfaces the work will touch, including host-codebase naming conventions, existing abstraction types, and established patterns for where documents, scripts, and code are placed.
```

**D6. `implement-issue` line 121 — host-codebase drift as a QA-pass finding** (both copies, byte-identical):

```
   - drift from host-codebase naming conventions, abstraction types, or placement patterns for documents, scripts, and code, unless the implementer surfaced an explicit and defensible reason in the implementation summary or the implementation `plan.md`
```

**D7. `implement-issue` line 129 — `## Editing Standard` opening paragraph** (both copies, byte-identical):

```
Before editing, scan the host codebase enough to understand its naming conventions, the abstraction types it already uses, and the established patterns for where documents, scripts, and code are placed. Implement using those same conventions, abstraction types, and placement patterns where the host codebase already provides a primitive that fits. Introduce new names, new abstraction types, or new placement locations only when the host codebase does not already provide a primitive that fits, and name the reason in the implementation summary so the QA reviewer pass and `check-issue` can judge it. When the deviation is material to later review, also record one short sentence inside the existing implementation `plan.md`. This rule is independent of any specific stack or framework.
```

**D8. `check-issue` line 69 — host-codebase drift as a Review Contract priority** (both copies, byte-identical):

```
- drift from the host codebase's existing naming conventions, existing abstraction types, and established placement patterns for documents, scripts, and code, when the implementer did not surface a defensible reason for introducing new ones, judged with the same severity discipline already used for regressions and net complexity growth
```

**D9. `check-issue` line 79 — host-codebase findings under Review Standard** (both copies, byte-identical):

```
   Treat the host codebase's existing naming conventions, abstraction types, and placement patterns as relevant requirements when implicit. Treat a deviation reason as weak, and therefore a finding under the same severity discipline used for regressions and net complexity growth, when it identifies neither a specific existing primitive considered and the reason it does not fit, nor the relevant pattern space scanned and the reason it is empty for the artifact type.
```

### Updated Acceptance Criteria for Path B

- The original two `consult-issue` SKILL.md edits remain canonical and verified by the existing acceptance criteria.
- The four sibling skill files (`implement-issue` Claude / Codex; `check-issue` Claude / Codex) carry the D5–D9 additions as captured above. Both copies of each sibling skill are byte-identical for the additions (uniform wording; no voice variants).
- `seed-issue` and `merge-issue` (both copies) remain unchanged. Verified by `Grep host-codebase` and `Grep "host codebase"` returning 0 matches each.
- The framework-agnostic-wording / context-specific-behavior posture is preserved in the sibling-skill additions: no Tamdoma, satellite-network, Astro, Cloudflare, Bun, TypeScript, Claude, Codex, or other stack name appears in the inserted text.

## Addendum Log

- **Seed import (entry):** Imported portable seed report `issues/P-draft-fix.consult-issue.md` into the canonical planning brief structure on 2026-05-09. Carried forward the report's user intent, observed symptom, expected behavior, violated framework intent, broken systemic contract, recommended direction, acceptance criteria, and constraints / exclusions.
- **User clarification (entry):** At issue creation, the user clarified: "this issue doesn't mean that these skills can't create new code and folders, but that everything must be consistent with the infrastructure and naming conventions of the existing codebase. If something new is being added, it must be because the existing codebase doesn't already have a primitive for it." Encoded into User Intent Snapshot, Constraints and exclusions, the new-additions bullet of the canonical wording (with the absence-of-primitive justification requirement), and Acceptance Criteria.
- **Planning synthesis (entry, 2026-05-09):** Synthesized both consultant positions, both primary rebuttal addendums, and the user-requested deeper rebuttal-of-rebuttal round. Closed F1 (insertion location: top of `## Standard Review Sequence` + one-clause additive edit to `## Synthesis Rule` step 6), F2 (form: tight bullet list, 5 bullets), F3 (length: 5 bullets, ~10–14 lines), F4 (allowance embedded in same bullet as reuse mandate), F5 (justification visibility "in the consultant output" without prescribing a section), F6 (semantic parity with preserved voice, closed on evidence). Adopted Claude's C1, C2, C3, M1, M2, M4 and Codex's endorsements thereof. Adopted the M3 modification from the deeper-debate round (5-item enumeration with "of any kind" prefix; definitional, not procedural). Adopted the pinned-canonical-wording compromise (baseline wording with narrow implementation latitude). Escalated the additive-only step-6 constraint from a Codex risk to a binding constraint. Downgraded the smoke-test from a fresh consult-issue invocation to read-level verification. Recorded the complementarity (not duplication) between the new rule and the existing Complexity posture default. Zero residual forks; phase awaiting user approval for advancement to `I-draft`.
- **Path B scope expansion (entry, 2026-05-10):** Check-issue review (Claude second-pass after Codex first-pass) found the implementer extended host-codebase content into both copies of `implement-issue` and both copies of `check-issue` SKILL.md files — six additions total — outside the original contract's permitted edit surface. User chose Path B (authorize the sibling-skill extensions retroactively) over Path A (revert). Captured the canonical sibling-skill wording in `## Path B Scope Expansion Addendum` as deliverables D5–D9. Updated the User Intent Snapshot Constraint to scope the sibling-skill exclusion to `seed-issue` and `merge-issue` only. The original constraint forbidding `implement-issue` and `check-issue` modifications is recorded as superseded. Both copies of `seed-issue` and `merge-issue` verified clean (0 matches). Note: voice-asymmetry preservation that applies to the `consult-issue` Claude-voice / Codex-voice variants does NOT apply to the sibling-skill additions — the implementer used uniform wording across both Claude / Codex copies of each sibling skill, and Path B accepts that uniform-wording approach for these sibling skills.
