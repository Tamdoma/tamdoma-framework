# Review A: browser-tests

- Base: 28912c0b5667bacf608c9508f457f84ac468c775
- Reviewed head: 8ed2f71388743b8013852cd5f457dde972fcbbc1
- Diff: 9 files, +75/-147. Six owner files created via git renames of the largest inputs, two single-case inputs folded in, all 8 folded names deleted, `checksums.json` regenerated. No `AREA.md` in the diff; no non-test files touched.

## Verification evidence

- Folded names absent: all 8 (`browser-policy-classifier`, `path-security-golden`, `browser-recipe-schema`, `recipe-pack-id-collision`, `browser-override-schema`, `override-ref-integrity`, `browser-run-manifest-schema`, `browser-pack-schema`) confirmed gone from `.claude/hooks/tests/`.
- Owner files present with `test()` counts: `browser-policy` 6, `path-security` 8, `recipe-validator` 11, `override-validator` 8, `run-manifest-validator` 7, `pack-registry` 62, `default-browser-policy` 7, `browser-default-chain` 3, `browser-core-install` 5.
- `pack-registry` count: base `browser-pack-schema.test.ts` contains 62 `test()` sites; the plan's "63" was a grep hit on `SECRET_ENV_NAME_PATTERN.test(` (a regex call, line 376). Leaf log documents this. No case lost.
- Folded imports merged correctly: `recipe-validator.test.ts` imports `checkRecipePackIdCollision` + `PackInfo` and carries `makePack`; `override-validator.test.ts` imports `checkOverrideRefIntegrity` + `PackInfo` and carries the fixture pack literal. `path-security.test.ts` converted the top-level `require` to a static import per D4.
- Forbidden patterns: no `process.exit`, `process.chdir`, `harness/` import, or `spawn` in the six touched files; no `console.log` remains (banners dropped per D4).
- `bun run hooks:selftest`: 1469 pass / 0 fail, 110 files.
- `bun run hooks:parity`: 35 pass / 0 fail.
- `bun run contracts:verify`: ok (pre-existing warnings only, unrelated files).
- `bun run hooks:verify`: exit 0 on regenerated `checksums.json`.
- Leaf log carries the verbatim input→owner mapping table with before/after counts (criterion 6).

## Findings

None.

- Plan/brief text says 63 pack cases; reality is 62. Documented in the leaf log; plan-text miscount is not an implementation defect.
- Merge-time obligations (D3 sibling fold, D7 checksum regen after rebase) are correctly deferred to the merge phase.
- Open limitation (round-trip fixture pack residue on abort) preserved verbatim per plan.

## Verdict

ready

## Merge evidence (slot A)

- Rebase onto `origin/main` (28912c0b): no-op, branch already on tip. No sibling owner files on main — D3 fold not triggered. AKROGON_BASE unchanged.
- `bun run hooks:parity`: 35 pass / 0 fail.
- `bun run contracts:verify`: ok (pre-existing warnings only).
- `test` / `test_changed` (parity + contracts): green.
- `bun run hooks:selftest`: 1469 pass / 0 fail, 110 files.
- B verdict: nits (N1/N2 verbatim-fold duplicate coverage, N3 plan open limitation). No reusable lesson.
