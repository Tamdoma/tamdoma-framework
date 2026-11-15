# sibling-owner final check, slot D (2026-11-14)

Paths are under `/home/ivan/Work/infra/tamdoma/framework/.claude`. No [C] correction breaks a mechanism or contradicts a lock (D2 "yes", signposts 3a, 4a). Three places leave an implementer guessing.

## Defects

- F1, item 3 against item 4: "SKILL.md is not edited" contradicts the new frontmatter input. The declared inputs live in `skills/write-review-copy/SKILL.md:18-38`, so item 4 edits that file. Fix the wording: the Step 4 body (`SKILL.md:116-126`) is not edited, and the frontmatter gains `unit_ids`.
- F2, item 4: "route `website` only" has no stated form. The only scoped-input syntax I found is `variants` with `when: subroutines: [...]` and a `required` list (`skills/write-content/SKILL.md:60-66`). The shape does not say whether `unit_ids` is a plain optional input whose description names the website route, or a variant on `lanes/website`. The script already refuses `--units` on other lanes (`skills/write-review-copy/scripts/check-review-edit.ts:226-228`), so a plain optional input needs no second guard. Say which.
- F3, item 1: "an empty dispatch set skips the review" does not say what the rest of the walk does. `batch-lane.ts rewrite` and `sync --units` both refuse an empty id list (`skills/_shared/scripts/batch-lane.ts:343`, called from `:356` and `:903`), and `check-review-edit.ts` exits 2 on an empty `--units` value (`check-review-edit.ts:221-225`). So the review skip is consistent with the scripts, but `workflow/orchestrator/parallel.md:103-107` has no sentence today for a retire-only walk. Name which steps the skip covers (writer rewrite, writer sync and review together), or the implementer writes a review-only skip beside two steps that would refuse.

## Checked, no defect

- Item 2 [C], reviewer's choice of reading: `SKILL.md` Step 6 runs `check` without `--units` (`SKILL.md:135`), while the lane passes `--units` at record. This still passes, because `compareLane` iterates the pages in the before record only (`check-review-edit.ts:189`).
- Item 3 [C], lane sentence taking precedence over Step 4: the lane is loaded after Step 4's rule is read and names the structure and sources per lane (`SKILL.md:106-108`), so a lane sentence can narrow `SKILL.md:121`.
- Item 4 [C], lowest-batch write-batch handoff of this round: matches both recorded website reviews (`hooks/tests/fixtures/client-voice-spine/local/recording/06-s6-review/handoff.json:13`, `.../ecommerce/good/03-review/handoff.json:13`).
- Recording pins: no test file or fixture `meta.json`, `scripts.json` or README names `write-review-copy/SKILL.md` or the website lane path (grep, 2026-11-14), so F1's frontmatter edit trips no file-hash pin that I can find. Whether frontmatter reaches the model through `inject-context.ts` is not observed.
