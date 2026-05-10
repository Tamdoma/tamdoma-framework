# Position

The brief is correct on the diagnosis (the gap is real and symmetric across both copies), correct on the structural shape (single in-line rule at the top of `## Standard Review Sequence`, with a one-clause cross-reference inside `## Synthesis Rule` step 6, no new section / lens / phase / state prefix / consultant artifact), and correct on the framework-agnostic wording constraint. The user's clarification at issue creation — that the rule must permit new code, files, folders, and abstractions when no existing primitive covers the need, provided the new addition still follows the host codebase's conventions — is the single most important refinement and must be embedded in the rule's wording itself rather than treated as a synthesis-time gloss. Without it, the rule reads as a near-prohibition on new things and overcorrects.

The brief frames the right six decision questions but leaves them open for synthesis. I close five of the six on evidence and pin one for synthesis (voice parity vs. semantic equivalence is the only one with a real tradeoff worth a fork). I also pin three corrections to the brief's wording, four missing primitives the rule must carry, and the canonical proposed text in two voice variants (one for the Claude copy, one for the Codex copy) so synthesis has concrete prose to judge rather than abstract intent.

The change is small (a ~10-line insertion + a one-clause edit, applied to two files). The risk is not in the size — it is in producing wording that satisfies all four binding constraints at once: framework-agnostic, behavior-specific, governing every pass, AND explicitly permitting justified new additions. Most of this position pins that wording.

# Recommended Direction

## Corrections to the brief

### C1. The rule's wording must encode the user's clarification structurally, not as a synthesis-time afterthought

The brief's User Intent Snapshot (Outcome sought + Constraints and exclusions) and Decision Framing (F4) carry the user's clarification correctly: new code, files, folders, abstractions, and naming are permitted when no existing primitive covers the need; new additions must still follow existing conventions; the absence-of-primitive justification must be visible. But the brief leaves it to synthesis to decide whether the rule's wording embeds that allowance or splits it across two bullets.

It must be embedded in the rule's wording, not glossed at synthesis time. The seed report's recommended direction phrasing — "Reuse or reshape what is already there instead of introducing parallel paths, new naming conventions, new abstraction types, or new placement locations" — read in isolation by a future consultant who has not seen the User Intent Snapshot, lands as a near-prohibition on new things. A consultant who reads only `## Standard Review Sequence` (which is the whole point of this issue's intervention — to put the rule where consultants will read it) must see, in that same paragraph, that new additions are permitted when no existing primitive fits.

Pin: the bullet that mandates reuse must carry the allowance in the same sentence. Proposed wording (canonical Claude-voice variant):

> Reuse or reshape what the host codebase already provides instead of introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations. Adding new code, files, folders, abstractions, or placement locations is permitted only when no existing primitive (module, helper, configuration field, naming pattern, folder convention, registration / extension point, or established placement) covers the need; any such new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration / extension points, and the absence-of-primitive justification must be visible in the consultant output.

This is one bullet, two clauses, with the allowance and the justification requirement both visibly tied to the reuse mandate. It cannot be misread as a blanket no-new-things rule.

### C2. "Active scan" must be active in the wording, not just in the spirit

The brief uses both "scan" and "first scan ... and then keep its recommendation inside that codebase's own infrastructure where possible" — the right intent. But the seed report and the brief also use softer phrases like "be context-aware" and "respect the host codebase's infrastructure" which a consultant can satisfy with a single ground-the-recommendation sentence and no actual file reading.

Pin: the rule's opening sentence must explicitly mandate reading the host codebase, not just thinking about it. Proposed opening:

> Before any pass below — initial independent position, rebuttal addendum, or synthesis — read enough of the host codebase (its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code live, configuration and registration patterns, and extension points) to ground the recommendation in how that codebase actually works.

The verb is "read", not "consider" or "be aware of". The scan is an action with file-reading cost, not a stance.

### C3. The rule must explicitly govern the rebuttal pass

The brief's Decision Framing (F1) and the seed report both name initial positions, rebuttals, and synthesis as the three pass types governed by the rule. But the rebuttal pass is the most likely pass to fail the rule silently: rebuttals focus on the peer's text, and a consultant writing a rebuttal can drift into "I disagree with the peer's recommendation" reasoning that never re-touches the host codebase.

Pin: the rule must include one bullet that calls out rebuttal explicitly. Proposed wording:

> When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase; the rebuttal must be grounded in the same scan that grounds the independent position.

This protects the rebuttal pass from inheriting the blind spot the issue is meant to fix.

## Missing primitives

### M1. The cross-reference inside `## Synthesis Rule` step 6 must be a one-clause edit, not a new bullet or new step

The brief's Decision Framing (F1) mentions a one-line cross-reference inside `## Synthesis Rule` to cover synthesis-only attach entry points. The brief leaves the form open. The minimum-touch option is to extend the existing step 6:

Current (Claude copy line 495, Codex copy line 492):
> 6. Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path.

Proposed:
> 6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.

One inserted clause ("the host-codebase fit, "). No added line, no added bullet, no added step. The existing line count and step numbering are preserved. This is the lightest-touch placement and the only one that fully satisfies the "do not rephrase or restructure" exclusion.

### M2. The rule's location at the top of `## Standard Review Sequence` should be plain prose + bullets, NOT a sub-heading

The brief's Detailed Checklist proposes either a `### Host-codebase scan` sub-heading or plain prose. A sub-heading is a new heading. The constraints exclude new sections, but the seed report also says "Do not add a new section, new heading, new state prefix, or new consultant artifact." A `###` sub-heading inside an existing `##` section IS a new heading, technically.

Pin: insert as plain prose + bullets, no sub-heading. The rule begins immediately after the `## Standard Review Sequence` line and ends before the numbered list `1. Initial Codex pass`. A blank line separates the rule from the heading above and the numbered list below. No `###` marker.

This satisfies the no-new-heading exclusion strictly.

### M3. The "existing primitive" definition must enumerate the kinds of things that count

A consultant who wants to introduce a new abstraction can claim "no existing primitive" by silently restricting the search to a single kind of thing (e.g., looking only for matching helpers and ignoring matching configuration fields). The rule must enumerate the kinds of primitives the consultant must consider before claiming none exists.

Proposed enumeration (carried inside the bullet from C1):

> module, helper, configuration field, naming pattern, folder convention, registration / extension point, or established placement

This list is broad enough to cover what consumer codebases actually offer (the Tamdoma framework's `_principles/principles-*.md` files, `state-machine.json`, `skill-dependencies.yaml`, `handoff-schema.md` are all "registration / extension points"; the satellite-network worktrees' `phases/`, `prep/`, `mapping/`, `finalize/`, `validation/` partitions are "folder conventions"; the `cast-`, `meta-`, `arch-` skill-name prefixes are "naming patterns"). It is also generic enough to apply to any consumer codebase without naming a framework.

### M4. The rule must NOT modify the consultant file structure

The Output Standard (Claude copy lines 505–517, Codex copy lines 502–514) specifies the consultant file shape:

```markdown
# Position
# Recommended Direction
# Risks
# Simpler Alternative
# Checklist
## Rebuttal Addendum
## Addendum Log
```

The brief is silent on whether the new rule changes this. Pin: the new rule does NOT add, remove, or rename any section in the consultant file. It changes what the consultant writes inside those sections (specifically: `# Recommended Direction` must be grounded in the host-codebase scan; `# Recommended Direction` and `## Rebuttal Addendum` must each carry the absence-of-primitive justification when recommending new additions). It does not change the section list itself.

This satisfies the "no new file roles" exclusion.

## Tightened decision framings (closing 5 of the brief's 6)

- **F1 (insertion location)**: close — top of `## Standard Review Sequence` AND one-clause cross-reference inside `## Synthesis Rule` step 6. Evidence: synthesis-only attach entry points (when a user invokes consult-issue with explicit synthesis intent) may skip `## Standard Review Sequence` and read `## Attach Flow` + `## Synthesis Rule` directly. Without the cross-reference, those entry points escape the rule. Per M1 the cross-reference is one inserted clause, not a new line.
- **F2 (form)**: close — tight bullet list, 5 bullets. Evidence: paragraph form would bury the "new is permitted" allowance and the rebuttal-specific bullet (C3). Bullets make each behavior individually visible; a consultant skimming the section sees five distinct expectations rather than one paragraph that may be skimmed past.
- **F3 (length)**: close — 5 bullets, ~10–14 lines total, no inline examples. Evidence: inline examples would risk naming a specific framework or stack and break the agnostic constraint. The enumeration of primitive kinds (M3) is sufficient grounding without naming any specific codebase.
- **F4 (wording of "new is permitted" allowance)**: close — option (a) embed in same bullet as reuse mandate, per C1. Evidence: split-into-two-bullets risks one bullet being read in isolation; embedded form ties the allowance to the reuse mandate so the consultant cannot read one without the other.
- **F5 (justification visibility format)**: close — "in the consultant output" without prescribing a section, per M4. Evidence: prescribing a section would change the consultant file structure (Output Standard) and violate the no-new-file-roles exclusion.

Genuinely open (defer to synthesis):

- **F6 (voice parity)**: lean preserve voice + require semantic equivalence, BUT the canonical Claude-voice and Codex-voice variants below are close enough that synthesis may choose verbatim parity if it prefers. The tradeoff is small and worth one explicit fork at synthesis.

## Canonical proposed wording — two voice variants

The rule lands in both files. The Claude copy's existing voice is more compressed (e.g., the Claude `## Disagreement Walkthrough Standard` lines 426–486 are slightly more dense than the Codex equivalent at 425–477). The Codex copy's voice is plainer and slightly more verbose. Both variants below carry the same five bullets and the same opening sentence.

### Claude-voice variant (for `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`)

Inserted directly after the `## Standard Review Sequence` heading, before `1. Initial Codex pass`:

```markdown
Before any pass below — initial independent position, rebuttal addendum, or synthesis — read enough of the host codebase (its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code live, configuration and registration patterns, and extension points) to ground the recommendation in how that codebase actually works.

- Reuse or reshape what the host codebase already provides instead of introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations.
- Adding new code, files, folders, abstractions, or placement locations is permitted only when no existing primitive (module, helper, configuration field, naming pattern, folder convention, registration / extension point, or established placement) covers the need; any such new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration / extension points, and the absence-of-primitive justification must be visible in the consultant output.
- When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase.
- When synthesizing, weigh both consultant positions through host-codebase fit alongside the six internal review lenses; do not promote a recommendation that quietly clashes with the host codebase's existing infrastructure.
- This rule applies uniformly to whatever codebase the skill is currently running inside; the wording is framework-agnostic, but the behavior it requires is context-specific to the host repo.
```

Plus one-clause edit to step 6:

```markdown
6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.
```

### Codex-voice variant (for `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`)

Inserted at the same location:

```markdown
Before any pass below — initial independent position, rebuttal addendum, or synthesis — first read enough of the host codebase to understand how it actually works. That includes the modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents, scripts, and code live, configuration and registration patterns, and extension points. The recommendation that comes out of the pass must be grounded in that scan.

- Prefer reusing or reshaping what the host codebase already provides over introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations.
- Adding new code, new files, new folders, new abstractions, or new placement locations is permitted, but only when no existing primitive (module, helper, configuration field, naming pattern, folder convention, registration or extension point, or established placement) covers the need. Any new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration or extension points. The absence-of-primitive reason must be visible in the consultant output.
- When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase; the rebuttal must be grounded in the same scan that grounds the independent position.
- When synthesizing, weigh both consultant positions through host-codebase fit alongside the six internal review lenses. Do not promote a recommendation that quietly clashes with the host codebase's existing infrastructure.
- The rule's wording is framework-agnostic so the same text applies to whatever codebase this skill is invoked inside; the behavior it mandates is context-specific to whichever codebase that is.
```

Plus the same one-clause edit to step 6 (Codex copy line 492):

```markdown
6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.
```

The two variants are semantically equivalent. The Codex variant uses slightly more conjunctive prose ("That includes ..." rather than a parenthetical list, "or" instead of "/" inside the primitive enumeration). Either copy can adopt verbatim parity if synthesis prefers, at the cost of disrupting the established voice asymmetry.

# Risks

1. **The "existing primitive" enumeration may still be read narrowly.** A consultant determined to introduce a new abstraction could claim "no existing primitive" by interpreting the enumeration restrictively (e.g., looking only for an exact-match helper and ignoring a near-match folder convention that could be reshaped). Mitigation: the enumeration in M3 is broad (module, helper, configuration field, naming pattern, folder convention, registration / extension point, established placement) — broader than the seed report's wording. The rule also requires the absence-of-primitive justification to be visible, which means a reviewer reading the consultant output can challenge the claim. Acceptable residual risk; tightening further (e.g., requiring the consultant to enumerate every primitive examined) would push toward checkbox theater the seed forbids.

2. **The one-clause edit to `## Synthesis Rule` step 6 may collide with future edits.** Step 6 is a single-line bullet currently. Adding a clause makes it slightly denser. Future edits to step 6 (e.g., adding a fourth criterion) could tip it over a line and force a refactor. Acceptable: the line is currently short enough to absorb one clause without wrapping, and step-6 edits should be rare given the stability of the Synthesis Rule.

3. **Voice asymmetry between the two copies may diverge over time.** The two variants above are semantically equivalent but not verbatim. Future edits to one copy may not be mirrored to the other. Mitigation: treat the two SKILL.md files as one logical artifact with a deliberate voice asymmetry; any edit to one copy's `## Standard Review Sequence` rule should be reflected in the other copy's same rule, even if the wording differs. Document this in an addendum to whichever framework-level standard governs SKILL.md mirroring (out of scope for this issue, but flag for future).

4. **The rule may interact awkwardly with the existing "Complexity posture" default.** The Complexity posture (in `## Required User Intent Block`) reads: "Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths." The new rule's reuse bullet says: "Reuse or reshape what the host codebase already provides instead of introducing parallel paths ..." These are complementary (the Complexity posture is about the change being recommended; the new rule is about how the consultant grounds the recommendation in the host codebase). But a future reader may see them as duplicative and propose removing one. Mitigation: the new rule's reuse bullet is scoped to "what the host codebase already provides" (about the host repo's infrastructure), while the Complexity posture is scoped to "existing code" generally (about the change's net complexity). The scopes overlap but the rules complement rather than duplicate. Document this complementarity in the addendum log when applying the edit so a future reader does not collapse the two.

5. **The rule has no enforcement mechanism beyond consultant compliance.** The skill is prompt-native; there is no hook that asserts the consultant ran a host-codebase scan before writing the position. Mitigation: this is a known property of the entire `consult-issue` workflow (the substantive-consultant-file rule is also enforced by reading the file, not by a hook). A check-issue or implement-issue pass that detects a clash between the recommendation and the host-codebase reality is the de-facto enforcement. The rule's value is upstream — it shifts the default behavior of the consultant when reading the SKILL.md. Acceptable.

6. **Rule wording length may creep across reviews.** The proposed wording is ~10–14 lines (5 bullets + opening sentence). Synthesis may want to add examples, edge cases, or qualifiers, drifting toward 20+ lines and toward the "new ceremony" the seed forbids. Mitigation: the brief's Decision Framing F3 closes length at 5 bullets, ~10–14 lines, no inline examples. Synthesis must respect this cap.

7. **The rule's "framework-agnostic in wording, context-specific in behavior" constraint is subtle.** A future maintainer may add a Tamdoma-specific example or a satellite-network-specific path to the rule wording (well-intentioned: "for example, in the Tamdoma framework, this means scanning ..."), breaking the agnostic constraint. Mitigation: the rule's last bullet ("the wording is framework-agnostic, but the behavior it requires is context-specific to the host repo") encodes the constraint inside the rule itself, so a future maintainer who reads the rule sees the constraint. The constraint is also explicit in the User Intent Snapshot and Acceptance Criteria.

8. **Consultants may treat the rule as already satisfied because the existing Complexity posture default mentions reuse.** A consultant reading the new rule alongside the Complexity posture may conclude that the Complexity posture already covered host-codebase awareness and that the new rule adds nothing. Mitigation: the new rule's first bullet — "read enough of the host codebase ... to ground the recommendation" — is not present anywhere in the existing skill text. The verb is read, not prefer. A consultant who has actually read the new rule cannot satisfy it with the same posture they previously used.

# Simpler Alternative

The most-tempting simpler alternative is to add only the one-clause edit to `## Synthesis Rule` step 6 and skip the insertion at the top of `## Standard Review Sequence`. This is a one-clause edit to two files: roughly 3 lines of total change.

Reject. The seed report's diagnosis is that consultants writing initial positions and rebuttals — not just synthesis — fail to ground recommendations in the host codebase. Step 6 is in `## Synthesis Rule`, which only governs the synthesis pass. An edit to step 6 alone does not touch the initial-position or rebuttal passes, which is exactly the gap the seed identifies. The alternative satisfies the diagnosis only for synthesis and leaves 4 of the 5 numbered passes uncovered.

A weaker simpler alternative: insert the rule at the top of `## Standard Review Sequence` and skip the cross-reference inside `## Synthesis Rule`. This is a ~10-line edit to two files: roughly 22 lines of total change.

Reject as default but acknowledge as defensible. The cross-reference inside step 6 covers synthesis-only attach entry points where a user invokes consult-issue with explicit synthesis intent (and the consultant follows `## Attach Flow` + `## Synthesis Rule` without re-reading `## Standard Review Sequence`). In practice, those attach entry points are rare — most synthesis is reached by progressing through the standard sequence after both rebuttals land. So the cross-reference is insurance for an edge case rather than a primary coverage path. If synthesis prefers to skip it for absolute minimum surface, the residual risk is small. I would still keep the cross-reference because the cost is one inserted clause and the benefit is closing the synthesis-only attach gap completely.

A targeted simpler alternative WORTH considering: skip the explicit "rebuttal-specific" bullet (C3 above) on the grounds that the opening sentence already names rebuttals. This trims the rule from 5 bullets to 4 bullets, saving ~3 lines.

Reject. Per Risk #1 in the brief and per the broken-systemic-contract analysis in the seed report, rebuttals are the most likely pass to fail the rule silently because they focus on the peer's text rather than the host codebase. An explicit rebuttal-specific bullet is the cheapest insurance against that specific failure mode. Trim other bullets (e.g., the closing framework-agnostic bullet) before trimming the rebuttal bullet.

# Checklist

- [ ] Adopt corrections C1–C3 (encode the user clarification structurally; make the scan verb active not passive; explicitly govern the rebuttal pass).
- [ ] Add primitives M1–M4 (one-clause edit to step 6 not a new bullet; insert as plain prose + bullets with no sub-heading; enumerate primitive kinds explicitly; do not modify consultant file structure).
- [ ] Close decisions F1, F2, F3, F4, F5 per the rationale above; defer F6 (voice parity) to synthesis as the only genuine fork.
- [ ] Land the canonical Claude-voice variant in `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` (insertion at top of `## Standard Review Sequence` + one-clause edit to `## Synthesis Rule` step 6 at line 495).
- [ ] Land the canonical Codex-voice variant in `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` (insertion at top of `## Standard Review Sequence` + one-clause edit to `## Synthesis Rule` step 6 at line 492).
- [ ] Synthesis decides F6: verbatim parity (use one variant in both copies) or preserved voice (Claude-voice in Claude copy, Codex-voice in Codex copy). My lean: preserved voice with semantic equivalence; record the decision in the synthesized `plan.md` Decision section.
- [ ] Verify both files end-to-end after edit: the new rule is visibly governing the five numbered passes, the cross-reference is inside step 6, every other line is byte-identical to pre-edit content, no new section / sub-heading / lens / state prefix / consultant artifact has been added, the rule is framework-agnostic in wording, the "new is permitted" allowance is explicit, the absence-of-primitive justification requirement is explicit.
- [ ] Spot-check after edit: invoke a fresh consult-issue independent-position pass against this very issue's `implementation/` phase. Confirm the consultant's first action is a host-codebase scan grounded in the Tamdoma framework's actual infrastructure (`.claude/skills/`, `.claude/hooks/`, `.claude/workflow/`, `/.spec/`). The fresh position should reuse the framework's existing primitives (e.g., reference the existing `.claude/workflow/orchestrator.md`, the `_principles/principles-*.md` files, the `state-machine.json`) rather than invent parallel ones.
- [ ] Confirm `seed-issue`, `implement-issue`, `check-issue`, and `merge-issue` skills are unchanged. The exclusion is honored.
- [ ] Record the edit in an addendum log in this issue's `planning/plan.md` (after planning synthesis lands) and in `implementation/plan.md` (after implementation synthesis lands). Note the complementarity-not-duplication relationship between the new rule and the existing `## Required User Intent Block` Complexity posture default (per Risk #4) so future readers do not collapse the two.

## Rebuttal Addendum

Codex's independent position lands on substantially the same answer. We agree on every binding structural decision: the change is two SKILL.md edits and nothing else; placement is at the top of `## Standard Review Sequence` plus a one-clause extension to `## Synthesis Rule` step 6; form is plain prose plus a tight bullet list with no new heading; voice posture is semantic parity, not verbatim; the rule must explicitly permit new additions when no existing primitive covers the need; the rebuttal pass must be governed by the same standard as initial positions and synthesis; no specific scan command or tool is mandated. That convergence is real and synthesis should treat it as ~90% of the brief already settled before judging the residual forks.

Within that high agreement I want to (a) concede three points Codex raised that my independent position missed or under-stated, (b) defend three points where I think my position is materially stronger and synthesis should not collapse them away, and (c) flag one piece of Codex's wording that, read literally, would weaken the rule's coverage and should not be carried into the synthesized brief.

### Three points I concede to Codex

1. **Repo-level scanners cannot prove the global-copy edit (Codex Risk Medium).** I scanned the framework infrastructure but did not verify what its scanner actually covers. Confirmed against `package.json`: `bun run skills:scan` is bound to `.claude/hooks/scripts/scan-skill-shape.ts`, which scans `.claude/skills/` inside the repo. Both target SKILL.md files live at `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`, outside the repo, so the framework's skill-shape scanner is structurally incapable of validating the edit. Verification must rely on direct reads of both global files plus targeted text searches and before/after diffs of the inserted block. The synthesized brief should record this in the verification checklist explicitly so an implementer does not assume `bun run hooks:verify` covers the change.

2. **The smoke-test in my checklist was over-scoped.** I proposed running a fresh consult-issue independent-position pass against this issue's own `implementation/` phase as a post-edit spot-check. Codex correctly pushes back: that creates real consultant artifacts and broadens the implementation surface beyond the two global SKILL.md edits. The right shape is a read-level smoke check — re-reading the two updated SKILL.md files end-to-end and confirming the rule is visible to a consultant who would read those sections in order — not a workflow invocation that produces deliverables. Synthesis should keep my acceptance criteria but downgrade the smoke-test bullet from "invoke a fresh pass" to "read both files end-to-end and confirm the rule reads cleanly in the position a future consultant would encounter."

3. **Codex's host-codebase grounding pointers are genuinely better than mine.** Specifically: `.claude/docs/naming-convention.md` and `.claude/workflow/skill-shape-contract.md`. The skill-shape-contract is directly relevant — line 10 authorizes `SKILL.md` to contain "skill-wide invariants." A new in-line rule at the top of `## Standard Review Sequence` is exactly that, which means the change is contract-compliant by an existing framework standard rather than only by the absence of a constraint. I should have scanned that file in my independent position and cited it as positive grounding. Synthesis can use this in `Findings` to strengthen the case that the rule belongs in `SKILL.md`, not in a sibling file or separate artifact.

### Three points I defend

1. **Pinned canonical wording is necessary, not optional.** Codex's recommendation lists the rule's required obligations but does not propose actual prose — instead recommending that implementation "preserve each file's existing author-facing wording while making the new rule equivalent in effect." Read literally, that defers wording to implementation. My independent position pinned two voice variants (Claude-voice and Codex-voice) so synthesis has concrete text to judge rather than abstract intent. The brief's checklist quality bar mandates "name concrete files, paths, runtime surfaces, schemas, artifacts, or deliverables when knowable" — the rule's actual text is the deliverable here, and is knowable. Without pinned wording, synthesis closes F6 (voice parity) but leaves implementation to bikeshed prose under deadline pressure, which is exactly the failure mode the seed report's "small textual addition" framing tries to avoid. Synthesis should keep the two voice variants from my position as candidate canonical text, judge them against Codex's stated obligations, and either adopt them, adopt them with modifications, or replace them with a single verbatim-parity variant — but the synthesized `plan.md` must end with text that an implementer can paste, not just constraints text must satisfy.

2. **The primitive-kind enumeration is a separate list from the scan enumeration.** Codex's checklist names the surfaces to scan ("modules, scripts, conventions, folder layout, naming conventions, abstraction types, placement patterns, configuration and registration patterns, and extension points") and treats that as the answer to both "what should the consultant scan" and "what counts as an existing primitive when the consultant claims none exists." My position keeps these as two distinct lists for a specific reason: a consultant determined to introduce a new abstraction can claim "no existing primitive" by scanning broadly but interpreting "primitive" narrowly (e.g., scanning the whole repo but then asserting "there is no existing helper for this," ignoring a configuration-field, folder-convention, or registration-point that already covers the need). The primitive-kind enumeration in my position (module, helper, configuration field, naming pattern, folder convention, registration / extension point, established placement) defines what counts as a primitive against which the absence claim must be measured. That enumeration belongs inside the bullet that mandates reuse and permits new additions, distinct from any opening-sentence enumeration of what to scan. Synthesis should keep both enumerations.

3. **The framework-agnostic constraint should live inside the rule text itself.** Codex puts "Keep the rule text framework-agnostic" in the implementation checklist, which means the constraint exists in the synthesized planning brief but not in the live SKILL.md after implementation. My position embeds the constraint as a closing bullet inside the inserted rule itself: "the wording is framework-agnostic, but the behavior it requires is context-specific to the host repo." This is cheap (one bullet, ~1 line of text) and creates self-documentation that survives across future edits. A future maintainer who opens either SKILL.md and reads the rule sees the agnostic constraint inline; they cannot accidentally add a Tamdoma-specific or satellite-network-specific example. Without the embedded bullet, the constraint relies on the maintainer remembering to consult the planning brief — which is exactly the kind of out-of-band-discipline assumption the seed report identifies as the underlying problem in the existing skill. Synthesis should keep the closing bullet.

### One piece of Codex's wording to not carry forward

Codex's Risk Medium #4 reads: `"Whole-framework fit" should not be replaced outright. It still has value for the consult workflow's own rules. The implementation should add host-codebase fit beside it, not collapse the two concepts into one phrase.` I agree with the substance and my proposed step-6 edit already does exactly this: "Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path." But Codex's framing ("should not be replaced outright") implies replacement is on the table as an option, which it should not be. Synthesis should record this as a binding constraint, not a risk to mitigate: the step-6 edit is additive only; "whole-framework fit" remains in place and "host-codebase fit" is inserted beside it. Recording it as a binding constraint in the Detailed Checklist (rather than as a risk) closes the failure mode definitively.

### What synthesis still needs to choose

After integrating concessions and defenses, three small forks remain for synthesis:

- **Voice parity vs. preserved voice (F6 in the brief).** Both my independent position and Codex's converge on "semantic parity, voice may differ." This is now the lean. Synthesis can pin it explicitly without further evidence.
- **Pinned canonical wording: adopt my Claude-voice and Codex-voice variants verbatim, modify them, or write fresh.** This is the only remaining substantive content choice. My recommendation is to adopt the two variants as drafted with any minor edits synthesis prefers; the alternative is to leave wording to implementation, which I argued against above.
- **Whether the primitive-kind enumeration is named in the rule text or only in the planning brief's checklist.** I argue it must be in the rule text (per the defense above). Codex's checklist puts the equivalent in the planning brief but not necessarily in the rule. Synthesis should resolve this explicitly.

All other items in both positions converge. Synthesis can treat the brief as ~90% pre-resolved.

### Rebuttal of Codex's Rebuttal Addendum (deeper debate, user-requested)

The SKILL ordinarily allows exactly one rebuttal round before synthesis. The user has explicitly requested a deeper debate, which the SKILL's `## Standard Review Sequence` permits ("Do not create rebuttal-of-rebuttal loops unless the user explicitly asks for a deeper debate"). This sub-section is that deeper round and addresses Codex's `## Rebuttal Addendum` directly.

Codex's rebuttal narrows the remaining disagreement substantially. Codex endorses C1, C2, C3, M1, M2, and M4 outright; agrees with plain prose plus bullets and no sub-heading; agrees with the one-clause `## Synthesis Rule` step-6 edit; agrees with semantic parity over verbatim. After integrating those endorsements, three points remain. Two of them I can concede or modify in light of Codex's rebuttal; one I still defend with a compromise.

#### Concession: F6 framing

Codex argues F6 is less open than I framed it. The existing voice asymmetry between the two SKILL.md copies (consultant ordering in canonical lists, walkthrough-rules voice) is sufficient file-level evidence that "semantic equivalence with preserved voice" is the right answer without user input. Synthesis can record it as a settled decision rather than a fork.

I concede. F6 should close on evidence inside synthesis. The synthesized `plan.md` should record the decision in `## Decision` rather than escalating it as a user-required choice. My earlier framing ("genuinely open") was too cautious; "closes on evidence" is the more accurate read.

#### Modification in response to Codex's pushback: M3 (primitive-kind enumeration)

Codex's rebuttal targets M3 specifically: "Claude's primitive enumeration is valuable, but the final rule should avoid sounding like a mandatory exhaustive audit checklist. The issue's non-goals say not to force every consultant artifact to enumerate every primitive examined."

This is the strongest piece of Codex's rebuttal and deserves a direct response.

The technical scope of my proposed wording is correct: the absence-of-primitive justification is gated on the case where a new addition is being recommended, not on every recommendation. The bullet reads "...is permitted only when no existing primitive ... covers the need; any such new addition must still follow ... and the absence-of-primitive justification must be visible in the consultant output." The "such new addition" anaphor binds the visibility requirement to the new-addition case. So the rule is not asking for an inventory on every recommendation.

But Codex's concern is reader-interpretation, not formal scope. A 7-item parenthetical enumeration ("module, helper, configuration field, naming pattern, folder convention, registration / extension point, or established placement") read by a future consultant under deadline can land as procedural ("I must check each of these and report findings") even if it is definitional ("these are what count as primitives when you assert none exists"). That misread is exactly the kind of in-line ceremony the seed report's non-goals forbid.

The right response is to keep M3's protective intent but tighten the prose so it reads as definitional rather than procedural. I propose two changes to the canonical wording:

1. **Compress the enumeration from 7 items to 5.** "Module, helper, configuration field, naming pattern, folder convention, registration / extension point, or established placement" → "module, helper, configuration, convention, or extension point". The five-item form covers the same surface area (modules and helpers are code primitives; configuration covers configuration fields; convention covers naming patterns, folder conventions, and established placements; extension points covers registration / extension points). It reads as a tight definitional gloss instead of a procedural checklist.

2. **Add an explicit "definitional" framing to the parenthetical**, so the reader cannot misread it as a mandatory inventory. Specifically: change "...no existing primitive (module, helper, ...) covers the need..." to "...no existing primitive of any kind — module, helper, configuration, convention, or extension point — covers the need..." The "of any kind" prefix makes it explicit that the enumeration is illustrative of what to consider, not procedural about what to enumerate.

The revised canonical bullet (Claude-voice variant):

> Adding new code, files, folders, abstractions, or placement locations is permitted only when no existing primitive of any kind — module, helper, configuration, convention, or extension point — covers the need; any such new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration / extension points, and the absence-of-primitive justification must be visible in the consultant output.

This preserves the protection against narrow-interpretation gaming (a consultant cannot claim "no existing primitive" by silently restricting the search to one kind of thing — the "of any kind" framing forces a broader search) while reading as definitional rather than as an audit checklist. Codex's concern is addressed without forfeiting the substantive defense.

The Codex-voice variant takes the same revision with conjunctive prose instead of em-dashes:

> Adding new code, new files, new folders, new abstractions, or new placement locations is permitted, but only when no existing primitive of any kind — whether a module, helper, configuration, convention, or extension point — covers the need. Any new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration or extension points. The absence-of-primitive reason must be visible in the consultant output.

#### Defense with compromise: pinned canonical wording

Codex's rebuttal pushes back on locking exact prose during planning: "Locking exact prose during planning risks turning implementation into a copy exercise even if a slightly cleaner sentence fits the surrounding file better."

This is a legitimate concern but the right answer is a compromise, not a full retreat from pinned wording. Two arguments support pinning:

1. **The brief's Checklist Quality Bar mandates concrete deliverables.** Item 4 of the bar reads: "Name concrete files, paths, runtime surfaces, schemas, artifacts, or deliverables when knowable." The rule's actual text IS the deliverable here, and it is knowable today (we have written it twice already, once in each voice variant). Deferring to implementation under-specifies a deliverable that the planning brief is supposed to over-specify.

2. **Without pinned wording, F6 is hollow.** Codex agrees F6 should close on "semantic equivalence with preserved voice." But "preserved voice" is meaningful only if there is concrete prose in each voice for synthesis to judge. If the planning brief carries only a list of obligations and the implementer is left to write the prose in each file's voice, F6's "preserved voice" decision becomes a post-hoc rationalization of whatever the implementer happened to write. Pinned wording in two voice variants is what makes "preserved voice" enforceable.

The compromise is to pin the canonical wording AS BASELINE with explicit narrow latitude:

> The synthesized planning brief carries the two voice variants as canonical baseline wording. Implementation may make minor copy edits (word substitution, conjunction adjustment, em-dash to comma reflow) to fit each file's surrounding cadence, but must not (a) drop any of the five bullets, (b) drop the opening sentence, (c) modify the obligations stated in any bullet (the scan, the reuse preference, the new-additions allowance with absence-of-primitive justification, the rebuttal coverage, the synthesis coverage, the framework-agnostic constraint), (d) modify the one-clause step-6 extension, or (e) introduce framework-specific examples. Any other variation is implementation latitude.

This addresses Codex's "copy exercise" concern by giving implementation explicit minor-edit latitude while keeping the canonical text in the brief so F6 has something concrete to be enforced against. Synthesis should record this compromise as part of the Decision section.

#### Net result for synthesis

After integrating concessions, modifications, and the compromise:

- F6 (voice parity): closes on evidence inside synthesis. No user input needed.
- M3 (primitive-kind enumeration): adopt the revised 5-item "of any kind" form in both voice variants. Reads as definitional, not procedural. Codex's audit-checklist concern is addressed.
- Pinned canonical wording: synthesis carries the two revised voice variants as canonical baseline wording with explicit narrow latitude for implementation copy edits. F6's "preserved voice" is enforceable against concrete prose.

Zero residual forks remain after this round. Synthesis can finalize `## Decision` without escalating to the user. The synthesized planning brief should:

1. Carry the two revised voice variants as canonical baseline wording.
2. Record the M3 modification (5-item "of any kind" form) and the rationale (Codex's audit-checklist concern was real and the modification addresses it without forfeiting protection against narrow-interpretation gaming).
3. Record F6's closure on evidence (no user input needed) and the implementation-latitude compromise.
4. Record the binding constraint that the step-6 edit is additive ("host-codebase fit" inserted beside "whole-framework fit", never replacing it).
5. Carry the implementation-latitude compromise as a documented allowance in the Detailed Checklist or `## Decision`.

## Addendum Log

- (none yet)
