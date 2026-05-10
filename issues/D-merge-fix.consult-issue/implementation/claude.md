# Position

The planning synthesis locked an extraordinarily complete execution contract: two SKILL.md files, two precise edits per file (one in-line text replacement to `## Synthesis Rule` step 6, one block insertion at the top of `## Standard Review Sequence`), canonical wording pinned in two voice variants, and read-level verification only. Implementation here is mechanical paste, not redesign. My independent implementation position therefore concentrates on the operational layer the planning brief left to implementation: the exact Edit-tool string-replacement pairs, ordering, the implementation-latitude judgment (I recommend zero latitude — paste the canonical wording verbatim), pre/post-edit byte-diff capture, and the failure modes a careless implementer can still introduce despite the locked planning brief.

Host-codebase scan grounds the position. I read both target files end-to-end at the relevant section ranges and confirmed: `## Standard Review Sequence` lives at line 129 (Claude copy) / line 127 (Codex copy); the heading is followed by exactly one blank line, then `1. Initial Codex pass`; `## Synthesis Rule` step 6 is at line 495 (Claude) / line 492 (Codex) and the byte-exact text on both lines is `6. Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path.`. Voice asymmetry between the two copies is real and is preserved by the planning brief: Claude copy uses "noob-friendly" (line 499) and "expanded explain-style format" (line 501) while Codex copy uses "beginner-friendly" (line 496) and "plain choice format" (line 498); the canonical lists order consultants differently across the two copies (claude before codex in Claude copy line 154; codex before claude in Codex copy line 154 and create flow line 187–192). The Codex-voice variant in the planning brief was written specifically to match the Codex copy's plainer / more verbose register; using the Claude-voice variant in the Codex copy would visibly disrupt that register. Implementation latitude exists in the planning brief, but I recommend not using it.

Baseline line counts (captured before any edit): Claude copy 556 lines, Codex copy 554 lines. Expected post-edit: Claude 564 (556 + 8 net new lines), Codex 562 (554 + 8 net new lines). The step-6 edit adds zero lines (in-line replacement). The block insertion adds 8 net lines (5 bullets + 1 opening sentence + 2 blank-line separators around the inserted block, replacing the existing single blank line between heading and first numbered pass).

The change is small, reversible, fully covered by direct file reads as verification, and structurally authorized by `.claude/workflow/skill-shape-contract.md` line 10 (which explicitly names "skill-wide invariants" as legitimate `SKILL.md` content). Risk is low and concentrated in mechanical-paste mistakes (wrong location, accidental code-fence wrapping, accidental `whole-framework fit` replacement instead of additive insertion, failure to apply both files), not in semantic disagreement.

# Recommended Direction

## Edit-tool string-replacement strategy

Use the `Edit` tool, not `Write`, for both files. The `Write` tool overwrites the entire file and would require re-reading the full ~556-line content into the editor; `Edit` operates on a localized `old_string`/`new_string` pair and preserves the rest of the file byte-for-byte. The implementer must verify each `old_string` is unique in the file before applying the edit, otherwise the Edit tool errors out and forces a wider context window.

### R1. Claude copy step-6 edit

Apply this edit first because it is the simplest single-line replacement and confirms the file is writable / not held by another process before attempting the multi-line insertion.

- **File**: `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`
- **Old string** (verbatim, line 495):
  ```
  6. Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path.
  ```
- **New string** (verbatim):
  ```
  6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.
  ```
- **Uniqueness**: confirmed unique in the file by my read of lines 488–503 (this is the only `Evaluate both paths against` line in the Claude copy).

### R2. Codex copy step-6 edit

Apply second. Same `old_string` byte-for-byte as R1; same uniqueness guarantee.

- **File**: `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`
- **Old string** (verbatim, line 492):
  ```
  6. Evaluate both paths against the phase brief, the whole-framework fit, and all six internal review lenses before recommending a path.
  ```
- **New string** (verbatim, identical to R1's new string):
  ```
  6. Evaluate both paths against the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses before recommending a path.
  ```

### R3. Claude copy block insertion

Apply third. The `old_string` includes the heading line, the existing blank line, AND the first numbered pass line — this anchors the insertion location uniquely (the heading alone could collide with future text; the heading + blank + `1. Initial Codex pass` triple is unique in the file).

- **File**: `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`
- **Old string** (verbatim, lines 129–131):
  ```
  ## Standard Review Sequence

  1. Initial Codex pass
  ```
- **New string** (verbatim — the canonical Claude-voice variant from `planning/plan.md` Deliverables item 1):
  ```
  ## Standard Review Sequence

  Before any pass below — initial independent position, rebuttal addendum, or synthesis — read enough of the host codebase (its modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents/scripts/code live, configuration and registration patterns, and extension points) to ground the recommendation in how that codebase actually works.

  - Reuse or reshape what the host codebase already provides instead of introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations.
  - Adding new code, files, folders, abstractions, or placement locations is permitted only when no existing primitive of any kind — module, helper, configuration, convention, or extension point — covers the need; any such new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration / extension points, and the absence-of-primitive justification must be visible in the consultant output.
  - When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase.
  - When synthesizing, weigh both consultant positions through host-codebase fit alongside the six internal review lenses; do not promote a recommendation that quietly clashes with the host codebase's existing infrastructure.
  - This rule applies uniformly to whatever codebase the skill is currently running inside; the wording is framework-agnostic, but the behavior it requires is context-specific to the host repo.

  1. Initial Codex pass
  ```
- **Uniqueness**: the triple (heading + blank + `1. Initial Codex pass`) is unique in the file because `1. Initial Codex pass` appears exactly once (the same numbered list is referenced as `Initial Codex pass` elsewhere but never reproduced verbatim with the leading numeral and the heading above).

### R4. Codex copy block insertion

Apply fourth. Use the canonical Codex-voice variant from `planning/plan.md` Deliverables item 2.

- **File**: `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`
- **Old string** (verbatim, lines 127–129):
  ```
  ## Standard Review Sequence

  1. Initial Codex pass
  ```
- **New string** (verbatim — the canonical Codex-voice variant):
  ```
  ## Standard Review Sequence

  Before any pass below — initial independent position, rebuttal addendum, or synthesis — first read enough of the host codebase to understand how it actually works. That includes the modules, scripts, conventions, folder layout, naming conventions, existing abstraction types, established patterns for where documents, scripts, and code live, configuration and registration patterns, and extension points. The recommendation that comes out of the pass must be grounded in that scan.

  - Prefer reusing or reshaping what the host codebase already provides over introducing parallel paths, parallel naming conventions, parallel abstraction types, or parallel placement locations.
  - Adding new code, new files, new folders, new abstractions, or new placement locations is permitted, but only when no existing primitive of any kind — whether a module, helper, configuration, convention, or extension point — covers the need. Any new addition must still follow the host codebase's existing naming conventions, layout patterns, abstraction types, and registration or extension points. The absence-of-primitive reason must be visible in the consultant output.
  - When writing a rebuttal addendum, measure the peer's recommendation against the same host-codebase reality. Do not argue against the peer using an abstract ideal or patterns from a different codebase; the rebuttal must be grounded in the same scan that grounds the independent position.
  - When synthesizing, weigh both consultant positions through host-codebase fit alongside the six internal review lenses. Do not promote a recommendation that quietly clashes with the host codebase's existing infrastructure.
  - The rule's wording is framework-agnostic so the same text applies to whatever codebase this skill is invoked inside; the behavior it mandates is context-specific to whichever codebase that is.

  1. Initial Codex pass
  ```

## Implementation latitude: use zero latitude

The planning brief explicitly permits minor copy edits (word substitution, conjunction adjustment, em-dash to comma reflow) "to fit each file's surrounding cadence." My recommendation is to use zero of that latitude. Reasons:

1. **The two voice variants were written specifically for each copy.** The Claude-voice variant uses semicolon-joined clauses and parenthetical enumerations matching the Claude copy's existing register (e.g., `## Disagreement Walkthrough Standard` lines 426–486 use the same parenthetical-and-semicolon style). The Codex-voice variant uses period-separated sentences and conjunctive prose ("That includes ...", "Any new addition must ...") matching the Codex copy's plainer, more verbose register (lines 425–477). Either variant pasted verbatim already fits its target file's cadence.
2. **Latitude introduces drift risk for zero benefit.** Each minor edit is a chance to accidentally drop a word, change an obligation's force, or break the framework-agnostic constraint. Without a specific local cadence problem to solve, exercising latitude is pure risk.
3. **F6's "preserved voice" decision is enforceable only if both variants land verbatim.** The planning brief closed F6 (voice parity) on the evidence that the canonical wording in each variant matches its target file's voice. Edits to either variant during implementation would re-open F6 against a changed canonical text and weaken the synthesized decision.

If the implementer encounters a specific cadence problem when pasting (e.g., the surrounding markdown rendering produces unexpected line wrapping), the right move is to flag it in the implementation review addendum and escalate to synthesis, not to silently edit.

## Implementation order

Apply edits in this exact order:

1. **Pre-edit baseline capture**: confirm `wc -l` reports 556 lines for the Claude copy and 554 lines for the Codex copy (current values as of position-writing). Record them in the implementation review addendum so post-edit drift can be detected.
2. **R1**: Claude copy step-6 edit (single-line replacement; tests writability).
3. **R2**: Codex copy step-6 edit (single-line replacement; tests writability of the second file).
4. **R3**: Claude copy block insertion (8 net new lines).
5. **R4**: Codex copy block insertion (8 net new lines).
6. **Post-edit line count**: confirm `wc -l` reports 564 lines for Claude copy and 562 lines for Codex copy.
7. **Post-edit read verification**: re-read both files end-to-end (or at least lines 125–145 and 488–510 in Claude copy; lines 123–143 and 485–507 in Codex copy) and confirm the inserted block is visible at the top of `## Standard Review Sequence`, the additive `host-codebase fit, ` clause appears inside step 6, every other line is byte-identical to its pre-edit content (cross-check via memory of the pre-edit reads or via git diff if these files are under git).
8. **Targeted text searches**: `Grep` for `host-codebase` in each file. Expect ≥ 6 matches per file (the opening sentence's `host codebase`, the reuse bullet's `host codebase`, the new-additions bullet's `host codebase`, the rebuttal bullet's `host-codebase reality`, the synthesis bullet's `host-codebase fit` and `host codebase's existing infrastructure`, the closing bullet's `host repo` / `host codebase`, plus the step-6 `host-codebase fit`). Exact count varies slightly between voice variants but the floor is 6.

## Apply edits in the global locations only

Both target SKILL.md files live outside this repo at `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`. There is no main-checkout-vs-worktree concern for these files (the active worktree rule applies to issue artifacts under `issues/`, not to global skill files). The implementer must apply edits directly to the global paths. The repo's `bun run skills:scan` script binds to `.claude/hooks/scripts/scan-skill-shape.ts`, which scans only repo-relative `.claude/skills/`; it cannot reach the global copies. Verification is direct file reads, not scanner output.

## No fresh consult-issue invocation as smoke test

The planning brief explicitly downgraded the smoke test from "fresh consult-issue invocation against this issue's `implementation/` phase" to "read-level verification only." Honor that downgrade. Invoking a fresh pass would create unrelated workflow artifacts and conflict with the no-recursion expectation of the issue itself (the issue exists to fix the skill; running the un-fixed skill against the in-flight fix-the-skill issue would be circular and would produce noise). Read-level verification is sufficient.

# Risks

1. **The implementer skips one of the four edits.** A common failure mode in dual-file edits is to apply both edits to one file and forget the other (especially when working in Claude Code, where the workflow naturally surfaces the Claude copy first). Mitigation: the post-edit line-count verification (step 6 of the order above) will catch a missing block insertion (line count would be off by 8). A missing step-6 edit is harder to catch by line count (zero-line delta), so additionally `Grep` for `the host-codebase fit, ` in each file's `## Synthesis Rule` step 6 — one match per file is required.

2. **The implementer wraps the rule block in a markdown code-fence.** When pasting from a planning brief that displays the canonical wording inside ` ```markdown ` fences, the implementer can accidentally include the fence delimiters in the `new_string`. Mitigation: the Edit-tool `new_string` in R3 / R4 above does NOT include any code-fence delimiters. The displayed code fences in `planning/plan.md` Deliverables items 1 and 2 are purely for rendering inside that brief; the actual content lives between the fences. Post-edit read verification will catch a stray ` ```markdown ` line at the top of `## Standard Review Sequence` if the implementer makes this mistake.

3. **The implementer replaces `whole-framework fit` instead of inserting `host-codebase fit, ` beside it.** The synthesized decision is binding: the step-6 edit is additive only. The risk shows up if the implementer reads the deliverable as "edit step 6" without re-reading the additive-only constraint. Mitigation: my R1 / R2 above pin the `new_string` verbatim, including `the whole-framework fit, ` immediately after the new clause. Post-edit read verification confirms both `the host-codebase fit, ` AND `the whole-framework fit, ` appear in the same step-6 line in each file.

4. **The implementer accidentally introduces a `###` sub-heading inside the inserted block.** A well-meaning implementer may try to label the new rule with a heading like `### Host-codebase scan and stay-inside` for navigability. The synthesized decision forbids this (M2 in the planning brief). Mitigation: my R3 / R4 `new_string` pins the structure as plain prose + bullets with no `###` line. Post-edit read verification confirms no `###` appears between line 129 and line 139 (Claude copy) or 127 and 137 (Codex copy).

5. **The implementer applies the wrong voice variant to the wrong file.** Pasting the Claude-voice variant into the Codex copy would produce a semantically equivalent but voice-inconsistent block, weakening F6's "preserved voice" decision. Mitigation: the R3 vs R4 split above pins each variant to its target file by absolute path. The implementer must confirm the target file path matches before applying.

6. **The implementer uses implementation latitude when zero latitude is needed.** If the implementer makes minor copy edits to either variant (per the planning brief's permission), they introduce drift from the canonical wording for zero benefit. Mitigation: this position recommends zero latitude, with the escalation path (flag + escalate to synthesis, do not silently edit) for any cadence problem encountered in practice. If the implementer disagrees, they should record the specific cadence problem and the proposed minor edit in the implementation review addendum so synthesis can audit.

7. **In-flight edits to either SKILL.md between this position and synthesis cause line-number drift.** If a future maintainer edits either file (independent of this issue) before implementation lands, the line numbers cited in this position (495 / 492 for step 6; 129 / 127 for `## Standard Review Sequence`) may shift. Mitigation: the Edit tool operates on `old_string` content match, not line numbers, so the actual edit will still apply correctly as long as the `old_string` is still unique. The implementer should still re-read both files end-to-end immediately before applying R1–R4 to confirm no other edits have changed the surrounding content.

8. **Post-edit line counts off-by-one due to trailing-newline handling.** Different line-count tools (PowerShell `Get-Content | Measure-Object -Line`, bash `wc -l`, the `Read` tool's reported line count) handle trailing newlines slightly differently. The planning brief reported "557 lines" / "555 lines" for the two copies; my baseline `wc -l` reports 556 / 554. The 1-line discrepancy is probably trailing-newline accounting and is not material. Mitigation: the post-edit verification should use the same tool used for the pre-edit baseline (`wc -l` recommended) so the delta is consistent. Expect Claude copy 564 / Codex copy 562 from `wc -l`; the absolute number matters less than the +8 delta.

9. **The change is not under git, so a `git diff` post-edit review is unavailable.** Both target files live in user-home folders, which are not git repositories by default. The implementer cannot capture a `git diff` of the change as evidence. Mitigation: the implementer should capture the relevant section ranges before the edit (e.g., copy lines 125–145 and 488–510 of the Claude copy into the implementation review addendum verbatim) so a side-by-side comparison is possible after the edit. Alternatively, the implementer can copy each file to a temporary location before the edit and `diff` against the original after the edit.

10. **The implementer over-verifies and runs `bun run skills:scan`, sees no errors, and incorrectly concludes the change is verified.** The framework's skill-shape scanner only scans repo-relative `.claude/skills/`; it cannot reach the global copies. A clean scanner report does not validate the global edits. Mitigation: the planning brief already records this in `## Inputs Reviewed` (the line about `package.json` `skills:scan` script binding to `.claude/hooks/scripts/scan-skill-shape.ts` and scanning `.claude/skills/` inside the repo only). The implementer must rely on direct file reads, not scanner output.

# Simpler Alternative

The simplest alternative within the locked planning decision is to use the `Edit` tool with `replace_all: true` for the step-6 edit, since the `old_string` is byte-identical across both files — a single Edit-tool invocation could in principle target both. Reject. The Edit tool operates on a single file; `replace_all: true` replaces all occurrences within one file, not across files. Each of the two files needs a separate Edit invocation regardless. The "alternative" doesn't exist as a real shortcut.

A different simpler-shape alternative: combine R1 + R3 into a single Edit-tool call by writing an `old_string` that spans from `## Standard Review Sequence` all the way through `## Synthesis Rule` step 6 (~365 lines of context), and a corresponding `new_string` with both edits applied. Reject. This makes the `old_string` brittle (any single-character drift anywhere in the 365-line span would fail the match), wastes context window, and provides no safety benefit over four small edits applied in sequence. Four small edits each with a tightly-scoped `old_string` is the right shape.

A more substantive simpler alternative: skip implementation-latitude entirely and require verbatim canonical wording, treating any minor edit as a planning-synthesis revision (re-open and re-synthesize with the new wording). Reject as too rigid. The planning brief explicitly permits narrow minor-edit latitude for cadence fit; closing it entirely would over-constrain implementation for low benefit. My recommendation is "use zero latitude unless a specific cadence problem requires it" — the latitude exists as an escape valve, not as a default.

A genuinely tempting but dangerous simpler alternative: apply only R1 and R2 (the step-6 edits) and skip R3 and R4 (the block insertions), on the theory that step 6 already covers synthesis and the rest of the workflow can pick up host-codebase awareness by inference. Reject. The seed report's diagnosis is that consultants writing initial positions and rebuttals — not just synthesis — fail to ground recommendations in the host codebase. Step 6 is in `## Synthesis Rule`, which only governs the synthesis pass. Skipping the block insertion leaves four of the five numbered passes uncovered. The planning brief already rejected this alternative; re-litigating it during implementation would be out of scope.

# Checklist

### Pre-edit baseline

- [ ] Re-read `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` lines 125–145 and 488–510. Confirm byte-for-byte match against this position's R3 `old_string` and R1 `old_string`.
- [ ] Re-read `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` lines 123–143 and 485–507. Confirm byte-for-byte match against this position's R4 `old_string` and R2 `old_string`.
- [ ] Capture pre-edit line counts via `wc -l` for both files (expected: 556 / 554). Record in the implementation review addendum.
- [ ] Capture pre-edit byte snapshot of the two affected section ranges (lines 125–145 + 488–510 in Claude copy; lines 123–143 + 485–507 in Codex copy) into the implementation review addendum so a side-by-side post-edit comparison is possible without git.

### Apply edits — Claude copy

- [ ] Apply R1: step-6 edit on Claude copy. Verify Edit-tool returns success and `old_string` matched uniquely.
- [ ] Apply R3: block insertion on Claude copy. Verify Edit-tool returns success and `old_string` matched uniquely.

### Apply edits — Codex copy

- [ ] Apply R2: step-6 edit on Codex copy.
- [ ] Apply R4: block insertion on Codex copy.

### Post-edit verification

- [ ] Capture post-edit line counts. Expect 564 lines (Claude copy) and 562 lines (Codex copy). Both deltas must be exactly +8 from the pre-edit baseline.
- [ ] Re-read Claude copy lines 125–145. Confirm: the inserted block (opening sentence + 5 bullets) appears between the heading and `1. Initial Codex pass`; no `###` sub-heading; no code-fence delimiters; the canonical Claude-voice text matches verbatim.
- [ ] Re-read Claude copy lines 495–510 (post-edit, the step-6 line shifts to ~503 due to the insertion above). Confirm: `the host-codebase fit, ` appears between `the phase brief, ` and `the whole-framework fit, `; `the whole-framework fit, ` is preserved.
- [ ] Re-read Codex copy lines 123–143. Same checks as Claude copy lines 125–145, against the canonical Codex-voice variant.
- [ ] Re-read Codex copy step 6 (post-edit at ~line 500). Same checks as Claude copy step 6.
- [ ] `Grep` for `host-codebase` (with hyphen) in each file. Confirm at least 6 matches per file.
- [ ] `Grep` for `host codebase` (with space) in each file. Confirm at least 4 matches per file.
- [ ] `Grep` for `whole-framework fit` in each file. Confirm exactly 1 match per file (preserved in step 6).
- [ ] `Grep` for `^### ` inside the new rule block ranges (Claude copy lines 129–140; Codex copy lines 127–138). Confirm zero matches in those ranges.

### Negative-space checks

- [ ] Confirm `seed-issue`, `implement-issue`, `check-issue`, `merge-issue`, and any other skill files at `C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\` are unchanged. Compare directory listing or file-modification timestamps to a pre-edit snapshot. Only the two `consult-issue\SKILL.md` files should have changed.
- [ ] Confirm no other section in either `consult-issue\SKILL.md` was modified. The Edit-tool's localized replacement guarantees this for the four edits above, but a final end-to-end re-read confirms it visually.
- [ ] Do NOT run a fresh consult-issue invocation against this issue's `implementation/` phase as a smoke test (read-level verification only, per planning brief).
- [ ] Do NOT run `bun run skills:scan` as verification (the scanner cannot reach the global copies; a clean report would be a false positive).

### Documentation

- [ ] Append an entry to this issue's `implementation/plan.md` `## Addendum Log` after the edits land, recording: which four edits were applied, the pre/post line counts, the verification results (text-search hit counts, negative-space confirmations), and any implementation latitude exercised (if any — recommended: none).
- [ ] Do NOT touch the planning brief's `## Addendum Log`. The implementation phase has its own addendum log.

## Rebuttal Addendum

Codex's independent implementation position converges with mine on every binding decision and adds one substantive catch I missed. We agree on: two SKILL.md edits and nothing else; both rule blocks placed at the top of `## Standard Review Sequence` as plain prose plus five bullets with no sub-heading; the additive step-6 edit that preserves `whole-framework fit`; the canonical wording from `planning/plan.md` as baseline with only narrow copy-edit latitude; no smoke-invocation against this issue; repo-local scanners cannot validate the global-copy edits; direct-read verification only; voice asymmetry preserved between the two copies. That convergence is real and synthesis should treat it as the floor.

Within the agreement, I want to (a) concede one point Codex caught that my independent position missed, (b) defend three points where my position adds operational specificity Codex's omits, and (c) reconcile one ordering preference where Codex's checklist implies a different sequence than my position recommends.

### Concession: implementation/plan.md is still placeholder, and Codex caught it

Codex's Risk #1 is the most important point in either position: `implementation/plan.md` currently reads "Pending planning synthesis approval" throughout (lines 5–46 are scaffold text), while the synthesized execution contract lives in `planning/plan.md`. My independent position implicitly treated `implementation/plan.md` as the active contract and cited the canonical wording / deliverables / line numbers as if they came from the implementation brief. They do not — they come from the planning brief.

This is a real gap and Codex is right to flag it. The implication is that the implementation synthesis pass must, as its first action, rewrite `implementation/plan.md` from `planning/plan.md`'s synthesized content — carrying forward the User Intent Snapshot (renamed to Inherited Intent Snapshot), the Scope, Non-Goals, Deliverables (the canonical Claude-voice and Codex-voice rule blocks plus the step-6 edit specification), the Findings, the Detailed Checklist (renamed to Ordered Execution Structure), the Acceptance Criteria, and the Done Means. Without that rewrite step, an implementer reading `implementation/plan.md` directly would see only placeholders and would have to navigate sideways to `planning/plan.md` to find the actual contract. That is fragile.

Synthesis should integrate this concession by adding a pre-execution step at the top of the Ordered Execution Structure: rewrite `implementation/plan.md` from `planning/plan.md` before any SKILL.md edits land. The rewrite is mechanical (translate planning sections to implementation-phase section names per `## Required User Intent Block` and `## Create Flow`); no new content is invented. After the rewrite, the four edits (R1–R4 from my position) execute against the now-current `implementation/plan.md`.

### Defense 1: my Edit-tool string-replacement pairs (R1–R4) are operationally necessary, not redundant detail

Codex's recommendation says "the safest implementation is a targeted patch against the two known sections in each global file" but does not specify the actual patches. My position pins four exact `old_string`/`new_string` pairs (R1–R4) with verbatim text and uniqueness guarantees per file. This level of operational specificity is necessary, not optional, because:

1. **The Edit tool requires `old_string` uniqueness within the file.** A "targeted patch" framed abstractly leaves the implementer to construct each `old_string` and verify uniqueness ad-hoc. My R1 / R2 use the byte-exact step-6 line, which I confirmed unique by my read of lines 488–503 (Claude copy) and 485–507 (Codex copy). My R3 / R4 anchor the insertion via the heading + blank + first-numbered-pass triple, which is unique for the same reason. Without pinned pairs, the implementer reconstructs them; reconstruction risks subtle drift (an extra trailing space, a curly-quote substitution).

2. **The line counts (pre 556 / 554, post 564 / 562, delta +8 each) provide a numeric verification anchor that Codex's position lacks.** A line-count delta is the cheapest way to detect a missing edit — if the Codex copy's line count is +0 instead of +8 after the workflow, the block insertion was skipped. Codex's checklist relies on visual confirmation that the inserted block is present, which is correct but slower and can miss edge cases (an empty insertion, a fence-wrapped insertion that visually looks present but doesn't satisfy the bullets).

3. **The Grep verification queries (≥6 matches for `host-codebase`, exactly 1 for `whole-framework fit`) provide objective evidence the post-edit state is correct.** Codex's "use targeted search to confirm" mandate is right but unspecified. My queries close the loop by giving the implementer exact expected hit counts.

Synthesis should keep my R1–R4 pairs verbatim as the canonical patch specification and integrate them into the implementation/plan.md Ordered Execution Structure after the rewrite step.

### Defense 2: zero implementation latitude is the right default, narrow latitude is the escape valve

Codex's wording says: "narrow copy-edit latitude. No obligation, bullet, opening sentence, primitive allowance, rebuttal coverage, synthesis coverage, framework-agnostic closing, or absence-of-primitive justification can be dropped." This is correct on the constraints but treats narrow latitude as the default posture. My position recommends zero latitude as the default with the escalation path (flag and escalate to synthesis if a specific cadence problem requires an edit).

The difference matters because "narrow latitude as default" and "zero latitude with escape valve" produce different implementer behavior:

- **Narrow latitude as default**: the implementer reads the canonical text, asks "does this exact wording fit the surrounding cadence," and is invited to make minor edits if they perceive any imperfect fit. The bar for editing is low; implementer judgment is the gate.
- **Zero latitude with escape valve**: the implementer reads the canonical text, pastes it verbatim, and only flags / escalates if a specific cadence problem (broken rendering, line-wrap glitch, surrounding-section conflict) is observed. The bar for editing is high; objective evidence is the gate.

The second posture is safer for two reasons. First, the canonical wording in `planning/plan.md` was written specifically to fit each copy's existing voice — the Claude-voice variant uses semicolon-joined parenthetical clauses matching the Claude copy's existing register (`## Disagreement Walkthrough Standard` lines 426–486 have the same shape); the Codex-voice variant uses period-separated conjunctive prose matching the Codex copy's plainer register (lines 425–477). Either variant pasted verbatim already fits. Second, every minor edit is a chance to introduce semantic drift — the planning brief already enumerates eight obligations that must not be dropped, but a careless minor edit could weaken obligation force without dropping it (e.g., changing "must be visible" to "should be visible" while reading the change as cosmetic).

Synthesis should pin zero latitude as the default posture and treat narrow latitude as the explicit escalation path with documented evidence requirement, not as the standing permission.

### Defense 3: step-6 edits before block insertions, not the other way around

Codex's checklist implies the block insertions land before the step-6 edit (insertion items appear at lines 49–50 of `codex.md`; the step-6 edit appears at line 60). My position recommends the opposite: step-6 edits first (R1, R2), then block insertions (R3, R4).

The case for my order: the step-6 edit is a single-line replacement; the block insertion is a multi-line insertion. If the file is held by another process, has unexpected content drift, or is read-only, the failure mode is easier to detect on the simpler edit. Applying the simplest edit first acts as a writability probe before committing the more complex multi-line change. If R1 succeeds, we know R3 will be applied to a writable, current file; if R1 fails, we abort before any block insertion, leaving both files in their pre-edit state.

The case for Codex's order: insertions land first because they are larger and have more semantic weight; step-6 edits are cleanup. If the implementer's attention drifts after the larger edit, the cleanup might be skipped, leaving a partial-edit state.

Both arguments are operationally valid. The difference does not affect the post-edit state — after all four edits land, the result is identical regardless of order. I lean my order (writability probe first) but synthesis can pick either; what matters is that the order is pinned in `implementation/plan.md`'s Ordered Execution Structure rather than left to runtime decision.

### One small addition Codex flagged that's worth integrating

Codex's checklist line 42: "Rewrite `implementation/plan.md` from the synthesized planning brief before execution, because it is currently placeholder text." This belongs in the synthesized implementation/plan.md as a binding execution step, not just a checklist item. Once `implementation/plan.md` is rewritten, the checklist item self-resolves; until then, the rewrite is the prerequisite for every other implementation step. Synthesis should put the rewrite as Step 1 of the Ordered Execution Structure.

### What synthesis still needs to choose

After integrating concessions and defenses, two small operational forks remain:

- **Edit ordering: step-6 edits first (R1, R2 → R3, R4) versus block insertions first (R3, R4 → R1, R2).** Both reach the same end state. My lean: step-6 first as writability probe. Synthesis can pick either.
- **Implementation latitude posture: zero latitude as default with escape valve, versus narrow latitude as default with constraint enumeration.** My lean: zero as default. Codex's framing is "narrow latitude" with explicit drop-prevention list. Both produce the same set of allowed states; the difference is the implementer's bar for exercising latitude.

All other items converge. Synthesis can finalize `## Decision` after rewriting `implementation/plan.md` from `planning/plan.md` and integrating the four pinned edits, the line-count anchors, the Grep verification queries, the negative-space checks, and the chosen ordering and latitude posture.

## Addendum Log

- 2026-05-09: Wrote initial independent implementation position grounded in direct reads of both target SKILL.md global files. Pinned the four exact Edit-tool string-replacement pairs (R1–R4), the pre/post line-count anchors (556→564 Claude, 554→562 Codex), the implementation order (step-6 edits first as writability probe), the zero-latitude default with escape valve, and the targeted Grep verification queries. Identified ten mechanical-paste failure modes with mitigations and three negative-space checks (other skills unchanged, no `bun run skills:scan` reliance, no fresh consult-issue smoke invocation). Did not read `implementation/codex.md`.
- 2026-05-10: Rebuttal addendum written after reading Codex's independent implementation position only. Conceded Codex's catch that `implementation/plan.md` is still placeholder text and the implementation synthesis must rewrite it from `planning/plan.md` as Step 1 before any SKILL.md edits. Defended the operational specificity of R1–R4, the zero-latitude default, and the writability-probe ordering. Did not read Codex's rebuttal addendum.
