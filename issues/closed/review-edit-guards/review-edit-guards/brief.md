# Brief: review-edit-guards

## What

Add one section module under `.claude/skills/_shared/libraries/`. It owns the section split, using the marker pattern from `_shared/constants/section-markers.json`, and the body rule: a section has a body when something remains after its marker beyond heading lines, `---` lines and HTML comments. `test-verify/scripts/check-writing-pages.ts` `structureIssues` uses it for its `section is blank` finding. `write-review-copy/scripts/check-review-edit.ts` website lane uses it on the after state and reports `REVIEW_EDIT_FINDING section_blank <page> <id>`.

The website lane's `record` also stores a hash of each file the review reads as a source: the unit specs named by the target `manifest.yaml` `spec_path` rows, every file under `.spec/shared/business/`, and the workspace `meta-mapping.md`. `check` reports each changed, added or removed one as `REVIEW_EDIT_FINDING input_changed <path>` and exits 1. No skill prose changes.

## Why

A website review emptied a section to its heading and changed the SEO plan's H1 cells through Bash. `check-review-edit.ts` passed both. The blank section would show two phases later as `blank-shown` at finalize, and `check-writing-pages.ts` also passes a heading-only section (Tamdoma/tamdoma-framework#808). A write gate sees only Write and Edit, and the Buffalo review worker made 82 Bash calls and no Write or Edit. A hash taken before and after the review catches a write by any tool.

## Done-criteria

1. A website writer page with a section holding only its heading (with or without `---` lines and HTML comments) fails `check-writing-pages.ts` with `<id>: section is blank` and fails `check-review-edit.ts check website` with `section_blank <page> <id>`. The same page with body text in that section passes both. Both checkers pass a heading-only section today.
2. A unit spec named by a target `manifest.yaml` `spec_path` row, a file under `.spec/shared/business/`, or `meta-mapping.md` that is changed between `record` and `check` by a shell command fails `check website` with `input_changed <path>`. With every one unchanged, the check passes.
3. `record` given a `spec_path` that does not resolve exits non-zero naming it. `check` given a before record with no input hash map exits non-zero naming the missing map.
4. Every committed replay that feeds a recorded website review to the real `check` or `compareLane` reproduces its recorded outcome on the leaf's head. Each before record comes from the real `record` over a temp project built from the recording's own trees, with no hand-typed hash and no re-recorded model output.
