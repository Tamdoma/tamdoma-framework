# Forks Rebuttal — one-home-per-fact (Slot C)

Disagreements, concessions, and evidence against `forks-merged.md` (framework `main` `9c9a9f63d7`).

1. **Diff 1 — F1 end state now, not deferred (against A).**
   - Signpost 1a locks *"stored downstream copies (unit-spec fact copies, H1 copies) are deleted."* Deferring removal leaves `carry-wireframe-briefs.ts` `carrySpec` writing `inputs.seo.h1` and writer pages emitting `# <H1>` indefinitely (on Buffalo, `2dd69f69` logged 122 of 133 specs holding stale `seo.h1`).
   - Consequence: either signpost 1a stays unmet, or deleting them later triggers a *second* paid re-record of `client-voice-spine`. Ship free `meta-lookup.json` + derivation H1 first, then fold removing `inputs.seo.h1`, writer `# H1`, `lanes/website.md` step 11, and `check-writing-pages.ts` `structureIssues` (`hero section has no # H1`) into the single N2 writer leaf alongside F3.

2. **Diff 2 — F2 requires a gate change; A's "no gate change" is impossible (against A; refining B).**
   - In `.claude/hooks/validation/validate-handoff-schema.ts` (around `classifyDeclaredBusinessPath`), every `outputs.business_paths` entry passes through `.claude/hooks/validation/business-write-gate.ts` `classifyDeclaredBusinessPath(rawPath, produces, skillName)`. Arbitrary files under `.spec/shared/business/` are admitted *only* when `skillName === BUSINESS_RECORD_LANE_SKILL` (`admin-add-business-records`); any other skill requires exact string equality against `produces[].output_path_pattern`, which cannot enumerate per-location or per-product files.
   - Meanwhile `.claude/hooks/infrastructure/hook-state-tracking.ts` `buildDeclaredOutputAuthority` sets `createOnly = handoff.skill === BUSINESS_RECORD_LANE_SKILL`, routing every path to `create_only_business_paths`, where `decideRecordLaneWrite` rejects `Edit` and existing files.
   - Consequence: A's no-gate-change option blocks every amend dispatch at schema validation or `decideRecordLaneWrite`. Against B's single branch without a distinct window list: `decideRecordLaneWrite` must still distinguish create-declared vs amend-declared paths (separate `amend_business_paths` or a per-window amend flag with single-use claim) so a default create-only dispatch cannot overwrite an existing record via `Edit`.

3. **Diff 3 — F3 must delete spec copies (against A); concede one paid leaf (to B).**
   - Against A (leave copies, re-spec before write): violates signpost 1a and reproduces #819—`extract-unit-specs.md` `Rewrite Mode` and `parallel.md` "Selected-page rewrite" re-spec only `rewrite_unit_ids`, leaving untouched specs stale (129 on Buffalo), while re-speccing all units on every amend runs a model prep pass.
   - Verified B's LC note: `.claude/skills/_shared/scripts/unit-outcomes.ts` `inputPathsOf` hashes only `spec_path` and `context_paths`, never `source_paths`, while `batch-lane.ts` populates `source_paths` and `.claude/hooks/pretool/pretool-read.ts` `businessReadDecision` admits `read_business_paths` from `source_paths`. Moving shared business records into `source_paths` keeps untouched units' outcomes valid when one record changes. (Also drop `inputs.seo.title`/`description` from unit specs in the same leaf: Buffalo's `lockport.yaml` leaked `"Rated 5.0 on Google"` via `inputs.seo.description`.)
   - Concede to B on leaf split: editing `extract-unit-specs.md`, `write-batch/SKILL.md`, and unit subroutines changes model-facing inputs to `client-voice-spine`, breaking recorded replay under `standing-design.md` if split as a free leaf. Keep F3 (+ F1 end state) as one N2 leaf.

4. **Diff 4 — F5 scope must hash workspace deliverables + context + business, not git and not inputs-only (concede `.gitignore` to B; against B's narrow set).**
   - Concede to B on git: Buffalo's `.gitignore` ignores `.spec/`, so a `git status` diff in `check-review-edit.ts` misses `.spec/workspaces/.../meta-mapping.md` and `.spec/shared/business/**` completely.
   - Against B's narrow inputs-only set (specs, `meta-mapping.md`, business): it misses edits to sibling workspace deliverables (wireframes, IA, compositions, `schema-recommendations.md`). Adopt A's directory hash expanded to workspace `deliverables/` outside `target`, workspace `context/`, and `.spec/shared/business/` (derivable from `target` with no `write-review-copy/SKILL.md` input change, works in non-git fixtures).

5. **Diff 5 — F6 must be one shared predicate, not before/after only (against B).**
   - `test-verify/scripts/check-writing-pages.ts` `structureIssues` (`sectionBody(page, id).trim() === ''`) passes a heading-only section written by `write-batch`, and B's before/after-only rule in `check-review-edit.ts` leaves that hole open and splits section-body rules across two files (against signpost 3a).
   - B's LC concern (legitimate heading-only sections) is refuted on Buffalo (`0` of `1,963` sections across `133` pages). Extract one shared non-heading-body predicate imported by both `check-review-edit.ts` and `check-writing-pages.ts` (matching `extract-template-family.ts` body filtering).

6. **Diff 6 — Review leaf has no functional dependency on `page-data-derivation` (concede to A, flag lock tension).**
   - `review-edit-scope-and-nonempty` (#808) adds out-of-folder hashing, the shared non-heading-body check, and `lanes/website.md` H1/meta-mapping rules—none consume `page-data-derivation`'s schema module or check mode. Ordering it after `page-data-derivation` is file overlap on `check-review-edit.ts` only, which stalls a free, self-contained #808 fix behind `page-data-by-script`'s N2/N3 waits.
   - Note: `page-data-by-script/CHART.md` `## Off route` wrote "ordered after this chart's derivation leaf"; treat that as rebase order only (not `blocked-by`) unless A holds it as a binding carry.
