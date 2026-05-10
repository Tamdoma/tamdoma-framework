# Position

The implementation should stay very small: edit exactly the two global `consult-issue` skill files and verify the changed sections by direct read. The live target files currently have no host-codebase-awareness rule under `## Standard Review Sequence`, and `## Synthesis Rule` step 6 in both files still evaluates only the phase brief, the whole-framework fit, and the six lenses. That is the exact gap the synthesized planning brief describes.

The current `implementation/plan.md` is still a placeholder inherited from issue creation, so it is not itself execution-ready. The implementation synthesis should first rewrite that plan from `planning/plan.md`, then carry out the two-file textual edit. The implementation work does not need new scripts, new artifacts, new validation tooling, or changes to any sibling skills.

I did not read `implementation/claude.md` for this pass.

# Recommended Direction

Use `planning/plan.md` as the effective execution contract until `implementation/plan.md` is synthesized. The final implementation plan should preserve the planning decision rather than reopen it:

- Insert the Claude-voice rule block in `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` directly after `## Standard Review Sequence` and before `1. Initial Codex pass`.
- Insert the Codex-voice rule block in `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` directly after `## Standard Review Sequence` and before `1. Initial Codex pass`.
- Keep the inserted rule as plain prose plus five bullets, with no new heading, sub-heading, review lens, artifact, state prefix, gate, or required scan-report output.
- Apply the additive step-6 edit in both files: `the phase brief, the host-codebase fit, the whole-framework fit, and all six internal review lenses`.
- Preserve `whole-framework fit`; the edit is an addition beside it, not a replacement.
- Treat the canonical wording in `planning/plan.md` as baseline text with only narrow copy-edit latitude. No obligation, bullet, opening sentence, primitive allowance, rebuttal coverage, synthesis coverage, framework-agnostic closing, or absence-of-primitive justification can be dropped.

For the actual edit, I would avoid broad markdown rewrites. The safest implementation is a targeted patch against the two known sections in each global file, followed by direct reads and targeted searches. Because the files live outside this repo, repo-local scripts such as `skills:scan` are not meaningful verification for this change.

# Risks

1. The biggest implementation risk is treating the placeholder `implementation/plan.md` as the source of truth. It currently says "Pending planning synthesis approval" throughout, while `planning/plan.md` contains the real synthesized contract. The next synthesis must repair that before execution.

2. The second risk is over-editing the global skill files. Both files contain similar but not identical voice and ordering. A mechanical "make them identical" edit would violate the planning decision to keep semantic parity while preserving local voice.

3. The step-6 edit can be accidentally implemented as a replacement. Losing `whole-framework fit` would violate an explicit binding constraint from the planning synthesis.

4. The new-additions bullet can be made too strict if the edit reads like a ban on new code, folders, or abstractions. The user intent is more precise: new things are allowed when no existing primitive covers the need, and the new thing must follow host conventions with visible absence-of-primitive justification.

5. Verification can look deceptively normal if it relies on repo-local scanners. The targets are `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` and `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`, outside the framework repo. Verification has to inspect those files directly.

# Simpler Alternative

There is no useful simpler implementation than the two textual edits already chosen. A one-location-only edit under `## Standard Review Sequence` would be smaller, but it would not cover synthesis-only attach flows as clearly as the additive `## Synthesis Rule` step-6 cross-reference.

The only simplification worth keeping is process simplification: do not add a smoke consult invocation, do not add scripts, and do not update unrelated skills. Direct reads, targeted searches, and a focused before/after diff of the two changed sections are enough.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning brief before execution, because it is currently placeholder text.
- [ ] Confirm the active target files exist:
  - [ ] `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`
  - [ ] `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`
- [ ] Capture the pre-edit state of the two target sections in each file:
  - [ ] `## Standard Review Sequence`
  - [ ] `## Synthesis Rule`
- [ ] In the Claude global copy, insert the Claude-voice rule block immediately after `## Standard Review Sequence`.
- [ ] In the Codex global copy, insert the Codex-voice rule block immediately after `## Standard Review Sequence`.
- [ ] In both inserted blocks, verify:
  - [ ] The opening sentence requires reading enough of the host codebase.
  - [ ] The reuse-or-reshape preference is present.
  - [ ] New code, files, folders, abstractions, and placement locations are permitted only when no existing primitive covers the need.
  - [ ] Any new addition must follow host naming, layout, abstraction, registration, and extension patterns.
  - [ ] The absence-of-primitive justification must be visible in the consultant output.
  - [ ] Rebuttal addendums are explicitly covered.
  - [ ] Synthesis is explicitly covered.
  - [ ] The closing rule is framework-agnostic in wording and host-repo-specific in behavior.
- [ ] In both files, edit `## Synthesis Rule` step 6 to include `the host-codebase fit,`.
- [ ] Confirm `the whole-framework fit,` remains present in step 6 after the edit.
- [ ] Confirm no new section, sub-heading, review lens, state prefix, file role, artifact, gate, or scan-report requirement was added.
- [ ] Confirm no framework-specific names, repo names, language names, runtime names, or stack examples were added to the inserted rule text.
- [ ] Confirm no `seed-issue`, `implement-issue`, `check-issue`, or `merge-issue` skill files were modified.
- [ ] Directly re-read both edited global files end-to-end.
- [ ] Use targeted search to confirm each file has:
  - [ ] one inserted host-codebase rule under `## Standard Review Sequence`
  - [ ] one additive `host-codebase fit` phrase in `## Synthesis Rule` step 6
  - [ ] `whole-framework fit` still present
- [ ] Review a focused diff or before/after comparison of the two changed sections only.
- [ ] Do not run a fresh consult-issue smoke invocation as verification.

## Rebuttal Addendum

Claude's implementation position is directionally right: the implementation should be a four-edit, two-file textual change with no redesign. I agree with the core shape:

- Use localized edits, not whole-file rewrites.
- Apply the step-6 edit in both global copies.
- Insert the canonical block under `## Standard Review Sequence` in both global copies.
- Keep the Claude and Codex voice variants assigned to their matching files.
- Prefer zero implementation-latitude in practice unless a concrete local cadence problem appears.
- Verify by direct reads and targeted searches, not by repo-local skill scanners or a fresh `consult-issue` smoke invocation.

Where I would narrow Claude's position is in how much of its operational detail should become binding implementation contract. The line-count baseline is useful as a sanity check, but it should not be the primary correctness test. Claude itself notes a trailing-newline discrepancy between previously reported line counts and its `wc -l` counts. That makes exact absolute counts brittle. The synthesis should preserve the stronger invariant instead: the block insertion should produce a consistent +8 line delta per file when measured with the same tool before and after, while correctness is ultimately established by direct section reads and targeted text checks.

I also would not require copying pre-edit section ranges into `implementation/plan.md`'s addendum log before execution. That creates bulky history in the canonical implementation brief and turns a tiny two-file edit into a transcript exercise. The implementation plan should require enough evidence to verify the change: before/after focused diffs or captured command output are fine, but they do not need to be embedded verbatim into the phase plan unless a review failure needs that evidence preserved.

Claude's "use zero latitude" recommendation is a good execution default, not a new planning constraint. The synthesized planning brief already allows narrow copy edits while forbidding obligation drift. I would phrase the implementation synthesis as: paste the canonical blocks verbatim unless the implementer can name a concrete, file-local reason for a minor cadence edit; any such edit must be explicitly called out during verification. That keeps the planning decision intact without silently upgrading a recommendation into an absolute rule.

I agree with Claude that applying the step-6 edits first is a reasonable order because they are simple writability checks. I do not think the exact R1-R4 ordering needs to be mandatory. The mandatory parts are uniqueness of each localized match, correct target file, correct voice variant, additive step-6 wording, no code fences, no sub-heading, and direct verification. Any order that satisfies those invariants is acceptable.

Net synthesis recommendation: adopt Claude's concrete localized-edit recipe as the preferred execution path, but keep the final implementation plan invariant-based rather than line-number-bound. Lock the four edits, zero-default latitude, direct verification, negative-space checks, and no scanner/smoke-test rule. Do not require exact absolute line counts or verbatim addendum-log snapshots as acceptance criteria.

## Addendum Log

- 2026-05-09: Wrote Codex's initial independent implementation position after reading `implementation/plan.md`, sibling `planning/plan.md`, and the two live global `consult-issue` skill files. Did not read `implementation/claude.md`.
- 2026-05-10: Wrote Codex's implementation rebuttal addendum after reading `implementation/plan.md`, sibling `planning/plan.md`, Codex's existing implementation position, and Claude's independent implementation position only. Did not read Claude's rebuttal addendum.
