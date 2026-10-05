# brief-6: rewrite prep-doc fit steps to stage candidate assignments (F1 docs side)

## 1. Goal

check.fix repair of review-B.md F1's doc half. Plan refs: D5 (fit runs over the candidate before assignments are final; refusals write nothing), criterion 2/5 (regroup same-type units to fit; single-unit oversize refuses naming the unit). The scripts side lands separately; this brief changes documentation text only.

The defect being repaired: prep docs currently say "Write to `<...>/_batch-assignments.yaml`" and then run `batch-lane.ts fit` on that canonical file, with regroup rewriting the canonical file. On a terminal refusal the canonical assignments are left written (or replaced) with unchecked batches. B's review requires: stage candidates, run fit/regroup on the staged file, publish the canonical `_batch-assignments.yaml` only when every batch passes, preserve any previously published file on refusal.

## 2. Numbered acceptance criteria

1. Every fit step added by this leaf now instructs: write/stage candidate assignments at a sibling candidate path `<base>.candidate.yaml` (e.g. `_batch-assignments.candidate.yaml` next to `_batch-assignments.yaml`; mirror the manifest's location rules for the assignments file the step already named), run `fit` against the candidate, regroup by rewriting the candidate only, and on a clean fit move/rename the candidate to the canonical `_batch-assignments.yaml`. On `unit-over-limit`, `handoff-over-limit`, `line-over-page`, or any other refusal: remove the candidate file and leave an existing `_batch-assignments.yaml` untouched; report to the operator.
2. No doc still instructs writing the canonical assignments file before the fit check, and no doc instructs rewriting the canonical file during regroup. The "IMMUTABLE" notes and Return checklist items are updated to the new order (assignments immutable once the fit check passes and the file is published).
3. Each doc's fit step keeps the refusal-line vocabulary verbatim (`reason=context-over-limit batch=<id>` → split and re-run fit; `unit-over-limit unit=<id>`/`handoff-over-limit`/`line-over-page` → report to operator) and keeps the `--objective --log-dir --phase --id-prefix --round` note and `--batch-type` usage where it exists today.
4. `extract-unit-specs.md` (write-content) stages `_batch-assignments.candidate.yaml`; `init-manifest.md` (write-content) runs `fit` on the candidate after writing `manifest.yaml`, publishes on success, removes the candidate on refusal. The two docs agree on the candidate filename.

## 3. Read-first list

- Review: `/home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/batch-size-fit/review-B.md` (F1 text).
- Convention to mirror: `git show 387ac7600` — B's F4 fix to `.claude/skills/_template/subroutines/_example-prep.md` (temporary inputs, publish only after acceptance). For these docs the manifest is legitimately written first (fit requires it); only the assignments file becomes a candidate. B's wording style ("publish … only after every batch passes") is the register.
- Files to edit (all relative to the worktree root):
  - `.claude/skills/arch-create-wireframe/subroutines/prep/compute-template-batches.md` (Step 3.5)
  - `.claude/skills/design-create-components/subroutines/prep/compute-batch-assignments.md` (Step 6.5 + the outputs-table/frontmatter lines that describe `_batch-assignments.yaml` and the earlier step that writes it)
  - `.claude/skills/design-create-compositions/subroutines/prep/page-planner.md` ("Check Batch Fit" section)
  - `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` (Step 13.5 + the step that writes `_batch-assignments.yaml`)
  - `.claude/skills/test-audit-deliverable/subroutines/prep/compute-check-batches.md` (Step 4.5)
  - `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md` (Step 3.5; keeps `--batch-type` per-type instructions — candidate file is regrouped per type, one candidate file total)
  - `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (Step 4.6 + the step that writes `_batch-assignments.yaml`)
  - `.claude/skills/dev-build-astro/subroutines/prep/compute-content-batch-assignments.md` (same pattern)
  - `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (the note + checklist entry added by this leaf)
  - `.claude/skills/write-content/subroutines/prep/init-manifest.md` (Step 4.5 + checklist entry)
- `ponytail.md`: `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Edit each file's added fit step plus its "write `_batch-assignments.yaml`" step and IMMUTABLE notes/checklists so the documented flow is: write candidate file → fit loop over the candidate → rename candidate to canonical on success → remove candidate and report on refusal. Keep every unchanged sentence byte-identical. No code, no test files, no checksums.json (it covers `.claude/hooks` only). This unit owns exactly the ten files above; nothing else may change.

## 5. Do-not, reasons and exceptions

- Do not edit `.claude/skills/_template/subroutines/_example-prep.md` (B repaired it), `parallel.md`, `AREA.md`, `rendered-review-prep.md`, or `prep.md` — out of this unit's scope and already correct.
- Do not touch any `.ts`, `.yaml`, or test file — scripts land in another unit.
- Do not change refusal reason spellings or flag names — they are the emitted contract.
- Do not add new doc sections beyond rewriting the listed steps — minimal diff.
- Return a mismatch with evidence instead of expanding scope; exception is a revised brief from A.

Restated: template/parallel/AREA/pointer docs and all code are off-limits; refusal vocabulary and flags are frozen; edits stay inside the listed steps.

## 6. Ordered steps

1. Read review-B.md F1, `git show 387ac7600`, and the ten files. (criteria 1-4)
2. Rewrite each doc's assignments-write step to name the candidate path, each fit step to run `fit` on the candidate and rewrite only the candidate during regroup, and the success branch to publish by moving the candidate to the canonical name. Rewrite refusal branches to remove the candidate, preserve any existing `_batch-assignments.yaml`, and report. Update IMMUTABLE notes, Return text and checklist items to match. (criteria 1-4)
3. `grep -rn "batch_assignments.yaml\`" .claude/skills/{arch-create-wireframe,design-create-components,design-create-compositions,design-create-mockup,test-audit-deliverable,test-audit-technical-seo,dev-build-astro,write-content}/subroutines/` — confirm no remaining step writes the canonical file ahead of its fit step. (criterion 2)
4. Commit with message `docs(batch-size-fit): stage candidate assignments before fit in prep subroutines`.

Size: 10 files, ~40 turns.

## 7. Commands

No test command applies to doc-only edits; verify with the grep in step 3 and `git diff --stat`.

## 8. Done-when, evidence and report

All four criteria hold; the ten files are the only changes; one commit exists with the specified message. Report the commit id and a per-file one-line change list.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
