# Brief 2: copy review becomes a rewrite step (U2 docs)

Worktree: /home/ivan/.akrogon/worktrees/framework/rewrite-copy-review-u2

## 1. Goal

Selected-page rewrite in `parallel.md` gains the write-review-copy route `website` step on the writer dispatch set, write-review-copy gains an optional `unit_ids` input, its website lane compares selected pages against untouched pages of the same `page_type` and states which cross-page repeats are not defects, and the ecommerce blueprint points to `parallel.md` (plan D4 to D7). These texts are model-facing inputs of a paid recording that follows, so get them right once.

## 2. Acceptance criteria

1. `parallel.md` Selected-page rewrite runs, in order: writer `rewrite` dispatch, writer `sync --units`, write-review-copy route `website` with `unit_ids` = the writer dispatch set, extraction `rewrite` on rows whose `spec_path` is a selected writer page, extraction `sync --units`, finalize, save, build. A retire-only change (empty dispatch set) skips writer rewrite, writer sync and review together.
2. `parallel.md` has one sentence beside the existing whole-sync paragraph ("Plain `create` is not used…"): after the review, writer `complete` is the status text from the pre-review sync, and the writer outcome record is stale for pages the review edited, as after a full-run review.
3. write-review-copy frontmatter has optional input `unit_ids`, `type: array`, description naming route `website` and saying omitted means the whole-dir review.
4. `lanes/website.md` states the comparison set, the cross-page repeat rule, and the kept-page naming rule (section 4).
5. `ecommerce-website.md` principle 14 points to `parallel.md` Selected-page rewrite instead of restating steps.
6. `bun test ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts` passes (they scan write-review-copy files for retired wording), and `bun run skills:scan` passes.

## 3. Read first

- `.claude/workflow/orchestrator/parallel.md` lines 90-110.
- `.claude/skills/write-review-copy/SKILL.md` (frontmatter, Step 3, Step 4 lines ~110-125). Do not edit the Step 4 body.
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` (whole, 33 lines).
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts:198-235` (`--units` already exists, website lane only).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` line ~1535 (principle 14).
- `.claude/skills/arch-create-ia/SKILL.md:50-58` (a `type: array` input precedent).
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list

Owned paths: the four files below. Prereqs: none. Shared test resource: none.

**parallel.md** Selected-page rewrite. Keep steps 1 and 2. Insert a new step 3 and renumber later steps (step "Before step 4" becomes "Before step 5"). Step 3 content:
- Skip when the writer dispatch set is empty. An empty set skips writer rewrite, writer sync and this review together.
- Draft the review per `handoff-drafting.md`: write an overlay JSON file holding `inputs.unit_ids` (the writer dispatch set), `inputs.previous_phase_handoff_path` (the lowest-batch write-batch handoff of this round), `inputs.business_data_path` (`/.spec/shared/business/`), and `outputs.deliverable_dir` (the writer pages dir from that write-batch handoff). Then run `bun .claude/hooks/infrastructure/handoff-resolver.ts draft write-review-copy --mode blueprint --phase content-writing-review --overlay <that file>`. The blueprint phase supplies `writer_brief_path`, the resolver fills `outputs.log_path`, and `phase_handoff_path` is supplied per invoke-contract Step 5 as for any phase dispatch. Add no `manifest_path` (it would make the completion hook evaluate outcomes).
- Dispatch the review. Its `check-review-edit.ts check website … --units` exit is the structure check; a non-zero exit stops the rewrite run.
Keep step 4 (extraction) text including "every selected unit must be `complete` in both manifests". Add the criterion 2 sentence to the whole-sync paragraph. Short plain sentences, matching the file's style.

**write-review-copy/SKILL.md** frontmatter `inputs.optional`: add
```yaml
    - key: unit_ids
      type: array
      description: "Route website only: the unit ids whose pages the review may edit; omitted means the whole pages dir"
```
Nothing else in that file.

**lanes/website.md**:
- Process 1: replace "When the handoff carries a unit selection" with the `unit_ids` input wording (resolve each id through `manifest.yaml` beside the pages dir, batch only those pages, pass `--units` to record and check as today).
- Add a comparison-set rule (one step): when `unit_ids` is set, the comparison set is the selected pages plus the untouched pages of the same frontmatter `page_type`; untouched pages are read-only page text, read however the reviewer chooses (Grep allowed); they are not review targets and do not get the four questions; when a selected page repeats an untouched page, the selected page changes and the untouched page stays; a repeat whose removal would empty a section is rewritten, not just deleted.
- Add this rule, which takes precedence over SKILL.md Step 4's repeat rule on this lane: across pages, these are not repeat defects: a sentence stating that page's own `state: known` purchase fact, the hero CTA line (its wording may change) and the spec's internal link. Approved spans and a legal page's legal source text are never removed as repeats. Repeats within one page, and every other repeat, stay under SKILL.md Step 4 as today.
- Add: an `## Edits` row that removes a cross-page repeat names, in its reason, the page where the passage stays.

**ecommerce-website.md** principle 14: replace "(`rewrite_unit_ids` prep → `batch-lane.ts rewrite` → `sync`)" with a pointer to the Selected-page rewrite procedure in `.claude/workflow/orchestrator/parallel.md`.

## 5. Do-not

- Do not edit SKILL.md Step 4 body or other lanes: they are model-facing inputs of kept recordings for landing, pitch and satellite. Exception: none.
- Do not add a script check for the repeat rule: the rule is reviewer judgment (design signpost 4a). Exception: none.
- Do not touch `batch-size-fit.ts`, `batch-lane.ts`, `write-batch/SKILL.md` or capture scripts: other workers own them.
- Do not edit tests. A failing test is a mismatch returned to A.
- A scope change returns a mismatch with evidence; exception: a revised brief from A.

Reasons restated: kept recordings must stay valid; judgment stays with the reviewer; other paths belong to other workers; tests are A's; scope changes go through A.

## 6. Steps

1. parallel.md (criteria 1, 2).
2. SKILL.md frontmatter (criterion 3).
3. lanes/website.md (criterion 4).
4. ecommerce-website.md (criterion 5).
5. `bun install --frozen-lockfile --backend=copyfile`, then the commands in section 7 (criterion 6).
6. Commit `rewrite-copy-review U2: copy review step in selected-page rewrite, unit_ids input, cross-page repeat rule` (no co-author line).

Advisory size: 4 files, under 16 turns.

## 7. Commands

- `akrogon run-check --name u2-satellite-scans -- bun test ./.claude/skills/write-satellite-content/test/reader-focused-copy.test.ts ./.claude/skills/write-satellite-content/test/direction-instructions.test.ts`
- `akrogon run-check --name u2-skills-scan -- bun run skills:scan`

## 8. Report

Return the commit id, the `check` lines, the final text of the new parallel.md step 3 and of each new lane sentence, and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
