# Leaf review: small-contract-fixes (slot C)

## resolver-declared-workspace
- **`design.md:38` (execution-order bug in `createDraftHandoff`):** `createDraftHandoff` runs at `handoff-resolver.ts:1159`, before `resolveRouteEntries` (`:1161`), `resolveReceivingManifest` (`:1170`), and overlay/active-variant resolution (`:1190`). The declared-`workspace` write must run *after* route and active-variant resolution, not inside `createDraftHandoff`.
- **`design.md:38` (misses overlay conflict on non-declaring skills):** Gating post-draft `assertWorkspaceBindingAgrees` (`handoff-resolver.ts:1213`) on `"receiver declares workspace"` lets a conflicting `inputs.workspace` from `--overlay` pass unrefused on a non-declaring skill, contradicting Taken `1a` (`WORKSPACE_BINDING_CONFLICT` whenever a value is present in existing handoff, overlay, or phase inputs). Check agreement whenever `hasValue(draftHandoff.inputs?.workspace)` or the predicate wrote it.
- **`design.md:46` vs `:37-41` (unowned skill edit):** `:46` tells the plan to declare `workspace` in any skill found by grep reading it from prose, but `Owned surfaces` excludes skill `SKILL.md`/subroutine files. Either include such skills conditionally in `Owned surfaces` or specify stop-and-report if grep finds one.

## spider-derived-crawl-status
- **`brief.md:13-18` (binding `--list` / `--skip-crawl` decision has no criterion):** Taken `2a` (`forks/crawl-outcome.md:30`) and `brief.md:5` require the same failed-status rule for `--list` and `--skip-crawl`, yet Criteria 1–6 cover neither; fold a failing `--list` and `--skip-crawl` case into Criterion 1 or 2.
- **`design.md:42,45` (missed consumer of `whole-skill-crawl.md` C2):** `integrations/tests/seo-spider-subroutines.test.ts:215-235` asserts `whole-skill-crawl.md` contains `manifest.json` before `bun run integration pagespeed collect`; name it as a consumer (and keep `manifest.json` referenced in C2) so C2's edit does not break `test:integrations`.
