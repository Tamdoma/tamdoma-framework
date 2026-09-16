# Review A: fixture-isolation

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` (AKROGON_BASE)
- Reviewed head: `26f7cf5809af5b491109688857671acfb3cc67d4` on `fixture-isolation`
- Diff: 2 files, +75/-10. `debate: no` — no positions/rebuttal expected. No AREA.md in diff.

## Verification evidence

- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 281 pass, 0 fail (rerun at head).
- `bun run hooks:parity` — 13 pass, exit 0 (rerun).
- `bun run contracts:verify` — `contracts: ok`, exit 0; warnings on `test-audit-backlink-portfolio` outputs_written are pre-existing and unrelated (rerun).
- `git status --porcelain` post-run — clean; no `.spec/` or `website/` residue in the worktree.

## Done-criteria check

1. **Sites touch only temp-root paths** — `runParkDispatchCell` writes via `resolveRepoPathField(candidatePath)` (:3180), which routes `.spec/...` under `TAMDOMA_TEST_SPEC_ROOT` set by `createTempProjectRoot` in the describe's `beforeAll` (:3706). `cleanupParkedHandoffArtifacts` uses `rootSpecDir()` (:3202), same seam. `withExistingProjectDir` (:3216) mkdir/rmSync under `tempRoot`. No `repoRoot()` remains in either function (grep-verified). `freshness-predicates.ts` `resolveRepoRelativePath` now routes first-segment `.spec` through `resolveRepoPathField`, mirroring `deliverable-verification.ts`; production-neutral when `TAMDOMA_TEST_SPEC_ROOT` is unset (`resolveInRepo('.spec')` = prior result). `predicateParkedHandoffRole` (:303) reads through it, so the cell's write and the predicate's read share the sandbox root.
2. **Negative test** — `destructive sites leave live-root decoys byte-identical` (:4785) plants three decoys at `repoRoot()` (same-name handoff `park-blueprint-omitted-none-armed_gate.json`, unrelated sibling, `website/decoy.txt`), runs the real cell + `withExistingProjectDir` + a caught failing assertion + `cleanupParkedHandoffArtifacts()`, then asserts byte-identity. Live-root placement is correct per the plan's fork note: under `tempRoot` the same-name decoy is overwritten by the cell's legitimate write and the test could not fail. `finally` removes decoy files with `rmSync force` and only `rmdirSync`s dirs it created (tracked pre-mkdir), tolerating `ENOENT`/`ENOTEMPTY` — matches the implementation note.
3. **Affected cases pass, none removed** — 281 pass at head; site-2 test assertions byte-identical inside the `withExistingProjectDir` wrapper; report records zero baseline failures.
4. **parity + contracts exit 0** — confirmed by rerun.

## Findings

None.

- Hermeticity classifier: decoy `path.join(repoRoot(), '.spec'` matches the sanctioned construction proof for this file; `path.join(repoRoot(), 'website')` matches no flagged pattern — `hooks-selftest-hermeticity.test.ts` unaffected.
- Cross-test interference: `spec-sandbox-paths.test.ts` asserts absence of `workspaces/<ws>/orchestrator/state.md` under live `.spec`; decoys create `orchestrator/handoffs/` files only — no collision. Bun runs test files sequentially.
- `tempRoot` shadowing in the later `validate-handoff-schema-invariants` describe (:5344) is a separate `const`; `withExistingProjectDir` is only called inside `handoff-schema-subroutine-contracts` where the module-level `tempRoot` is set.
- Documented limitation (decoy residue if killed mid-run) is bounded to empty dirs + three known files; acceptable, matches plan's open limitation.

## Verdict

`ready`

---

## Re-check after check.fix (round 1)

- Prior reviewed head: `26f7cf5809af5b491109688857671acfb3cc67d4`
- Repair head: `347eb3c6d` — `fail-safe decoy planting in live-root negative test`
- Scope: repair diff only (test file, +10/-6).

### Repair assessment

Decoy planting moved inside `try` with `flag: 'wx'` and a `plantedFiles` list; `finally` removes only files actually planted. A pre-existing live file at a decoy path now fails planting with `EEXIST` instead of being silently overwritten and deleted — the data-loss hole is closed. `createdDirs` still records only dirs absent pre-mkdir, so `rmdirSync` cleanup is unchanged and correct on partial planting.

### Earlier findings

None to confirm; prior verdict was `ready`.

### New defects from repair

None.

### Evidence

- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 281 pass, 0 fail at `347eb3c6d`.
- `git status --porcelain` — clean, no `.spec/` or `website/` residue.

### Verdict

`ready`

---

## Merge evidence

- Rebase: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` → `origin/main` `ab9d5f2bd9c226c550b4b07b36758326562ef2c3`, clean, no conflicts. Rebased head: `1f6f24744`.
- `bun run hooks:parity` — 13 pass, exit 0.
- `bun run contracts:verify` — `contracts: ok`, exit 0 (pre-existing `test-audit-backlink-portfolio` warnings).
- `test_changed` (`AKROGON_BASE=ab9d5f2bd` + parity + contracts) — exit 0.
- `bun run hooks:selftest` — 1440 pass, 0 fail across 99 files.
- `git status --porcelain` post-run — clean.
