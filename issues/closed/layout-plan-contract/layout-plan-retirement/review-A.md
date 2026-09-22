# Review A: layout-plan-retirement

Base: `e75bc9a61` (AKROGON_BASE). Reviewed head: `796300ae7`. Worktree clean; `.temp/` evidence logs are gitignored.

Debate: off (`debate: no`), so no positions/rebuttals exist, as expected.

## Verification evidence

- Criterion 1 grep (`layout_plan|layout-plan|section_sequence|design-pick-from-pool|section-catalogs` over `.claude package.json docs`): exactly the 4 allowed `write-draft-landing-copy` `section_sequence` lines. Repo-wide sweep outside criterion scope: only `.temp/` worker logs (gitignored).
- Deletions: `.claude/skills/design-pick-from-pool/` and `.claude/shared/section-catalogs/` absent; `git rm` diff shows 67 + 5 files, nothing else deleted.
- Writer surface: SKILL.md required block removed (8 keys remain, order preserved); 6 subroutine manifests each drop the same 3-line block; preflight step 2 drops `, layout`; schema drops key from `required` + `properties` only, `kind` enum untouched; `per-site-dispatch.ts` drops type field + serialize arg, :41-44 untouched; 5 fixture lines removed from `content-weaver-contract.test.ts`.
- Audit: SKILL.md row now `dist`; `check-lighthouse.md` input line removed.
- Reference files: `validate-handoff-schema.test.ts` removals match D7 exactly (8 + 2 + picker row + comment 168 to 167 + 2 key drops); `canonical-json-parity.test.ts` peer import replaced by 11 inline goldens, halt test unchanged; `context-loading-coverage.md` row removed; `cross-leaf-enum-inventory.json` picker entry removed.
- Counts: live recount loop returns 81; `docs/reference-index.md` updated 79 to 81. `.claude/skills/AREA.md` has no count and no picker row, unedited.
- New test (`writer-handoff-no-layout-key.test.ts`): asserts valid-without-key, ignored-with-key (errors deep-equal, no retired-key mention), and the exact 8-key required list via `resolveEffectiveInputManifest`. Fixture state bytes mirror `writeActiveWorkspaceState`; try/finally restores. 7 fixtures present. `RETIRED_KEY` join keeps criterion-1 grep clean while testing the real runtime key.
- Exclusions held: `satellite-network-config.schema.json` picker fields (`picker_seed`, `pool_exhaustion_strategy`, `layout_variance_*`) intact at :742-770; `kit/quickref.md` zero layout hits; `docs/` and `package.json` clean.
- Checksums: regenerated; `validate-handoff-schema.test.ts` hash updated. Second changed entry (`write-lane-reachability.test.ts`) verified as stale-entry correction: file unchanged in this diff, new hash equals live sha256.
- Preflight walkthrough: report holds per-step output for all 7 steps on the new fixtures; `per-site-dispatch.ts:41-44` not claimed as evidence.
- Checks rerun by this seat: `bun run hooks:parity` 17 pass 0 fail; `bun run contracts:verify` ok (7 pre-existing `test-audit-backlink-portfolio` warnings, unrelated); `bun test ./.claude/skills/write-satellite-content/test/` 2 pass 0 fail; `bun run test:audit-satellite-network` 69 PASS 0 FAIL; `bun run skills:scan` compliant=81 failures=0; `bun run skills:typecheck` exit 0.
- AREA.md files in diff: none changed; per plan, `.claude/skills/AREA.md` verified count-free and picker-free (no edit required). No doc page names these skills; reference-index count verified live.

## Findings

- N1 (Nit): report calls the `write-lane-reachability.test.ts` checksum change "reorder-noise"; it is a stale-entry correction (base `checksums.json` predated that file's last edit). Cosmetic report inaccuracy only; the regenerated file is correct.
- N2 (Nit): SKILL.md description also dropped the Oxford comma before "and" beyond the planned `layout, ` removal. Harmless grammar.

No Fix findings. All four done-criteria verified against the diff and live tree.

## Verdict

`nits`

## Merge pass (slot A)

- Rebase target: `origin/main` = `92c08936e` (content-weave-ban-inputs merged first per D16). Prior reviewed head: `796300ae7`. Resolved head: `f9a8221bf`. No conflicts; `git range-diff e75bc9a61..796300ae7 origin/main..HEAD` = `1: 796300ae7 = 1: f9a8221bf` (patch identical).
- Post-rebase `AKROGON_BASE`: `92c08936e48657d5876b21bd13b4aef49ac3ebe9`.
- Checks on rebased head: `bun run hooks:parity` 17 pass 0 fail; `bun run contracts:verify` ok (pre-existing test-audit-backlink-portfolio warnings); `bun run hooks:selftest` 1543 pass 0 fail. `test`/`test_changed` resolve to the same parity+contracts commands, run with `AKROGON_BASE` exported.
- Push: `git push origin HEAD:main` fast-forward `92c08936e..f9a8221bf`.
- No reusable Nit; no learnings entry written.
