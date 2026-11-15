# Rebuttal: sibling-owner (slot C)

## Q2

No disagreement on the pick. One evidence disagreement: "completion-check reads the extraction manifest only" is not shown by `.claude/skills/dev-build-astro/subroutines/finalize/completion-check.md:44`, which only says read the manifest at `manifest_path`. Which manifest the finalize handoff passes is the unobserved part, so K4 stays a handoff blocker, not settled evidence. Same for B's probe: a removed temp dir is an unrecorded probe until K1 is recorded.

## Q3

- Disagree with D's "untouched pages are reference for every batch of their type" if it means re-reading the untouched set per batch. That multiplies reads like the removed payload did. The existing rule reads pages in batches of 8 and carries distinctive passages forward (`.claude/skills/write-review-copy/SKILL.md:118`), so each untouched page is read once. That also matches the merged cost line "read once per rewrite", which the per-batch form contradicts.
- Disagree with asking the operator for a refusal guarding untouched pages. A new refusal is a new block and a new part. The operator already approved `check --units` stopping the run (`issues/chart/rewrite-sibling-check/forks/sibling-owner.md:34`). Lane read-only text plus the leaf proof hashing untouched pages covers the pitfall without a new ask: the checker recording only selected pages is already proven (`.claude/hooks/tests/check-review-edit-selection.test.ts:73`, `.claude/hooks/tests/check-review-edit-selection.test.ts:83`).

## Q4

Disagree with O4a lane-only, and the merged O4b line overstates my pick. The exception list belongs in `lanes/website.md`, but Step 4's repeat rule is absolute (`.claude/skills/write-review-copy/SKILL.md:121`), so a lane-only exception leaves two conflicting rules with no stated precedence. Smallest correct form is B's: one generic deferral clause in Step 4 ("except passages the lane requires on that page") plus the website list in the lane. D's recording cost is real but applies to any Step 4 edit, including this one clause; it argues for counting recordings under K6, not for leaving the conflict in the text the reviewer reads first.

## Q5

- Disagree with O5b (prep handoff as carrier). The #617 walk itself was a full prep followed by hand-picked `--units` (`issues/chart/rewrite-sibling-check/INTAKE.md:39`, `issues/chart/rewrite-sibling-check/INTAKE.md:40`), so that path is the reported case, not an optional one. No prep handoff carries that selection; the rewrite item rule treats the `--units` ids as the selection (`.claude/skills/_shared/scripts/batch-size-fit.ts:165`). O5a is the only carrier that works for both prep shapes.
- Disagree with D's prep handoff as `previous_phase_handoff_path` for the same reason plus shape: the batch handoff carries `manifest_path` and `deliverable_dir` (`.claude/skills/_shared/scripts/batch-size-fit.ts:80`, `.claude/skills/_shared/scripts/batch-size-fit.ts:87`), and both recorded review handoffs already point at a write-batch handoff (`.claude/hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json:13`).
