# Implementation report: fixture-isolation

## Changed files and reasons

- `.claude/hooks/validation/freshness-predicates.ts` — `resolveRepoRelativePath` now routes first-segment `.spec` inputs through `resolveRepoPathField` (mirroring `deliverable-verification.ts:28`), so `predicateParkedHandoffRole` reads parked handoffs under `TAMDOMA_TEST_SPEC_ROOT` instead of the cached real repo root. Non-`.spec` inputs unchanged.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` —
  - `runParkDispatchCell` (:3180): `path.join(repoRoot(), candidatePath)` → `resolveRepoPathField(candidatePath)`; the handoff lands under the suite temp root's `.spec`.
  - `cleanupParkedHandoffArtifacts` (:3201): `path.join(repoRoot(), '.spec')` → `rootSpecDir()`; recursive delete and empty-parent loop unchanged, now scoped to the temp root.
  - New `withExistingProjectDir(action)` helper: `mkdirSync`/`rmSync` of `website/existing-project` under `tempRoot`, `rmSync` in `finally`. Site-2 test calls it around the unchanged assertion loop.
  - New test `destructive sites leave live-root decoys byte-identical`: plants three decoys at `repoRoot()` (same-name handoff, unrelated sibling, `website/decoy.txt`), runs the real cell + site-2 helper + a caught failing assertion + `cleanupParkedHandoffArtifacts()`, asserts byte-identity, removes decoys in `finally` (`rmdirSync` only on dirs it created, tolerating `ENOENT`/`ENOTEMPTY`).

## Commands run

- `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 281 pass, 0 fail (green). Red evidence: with :3180 reverted to `repoRoot()`, 279 pass / 2 fail — the negative test fails and the park-dispatch cell fails ENOENT (write live, read temp), proving the test catches the historical regression.
- `bun run hooks:selftest` (B, full suite) — 1430 pass, 0 fail across 98 files.
- `bun run hooks:parity` — 13 pass, exit 0.
- `bun run contracts:verify` — `contracts: ok`, exit 0 (pre-existing warnings on `test-audit-backlink-portfolio` outputs_written, unrelated).
- `bun run hooks:typecheck` — exit 0 (worker).
- `bun test --isolate ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts` — 6 pass (worker); the `path.join(repoRoot(), '.spec'` sanction already covers the decoy construction.
- `git status --porcelain` post-run — only the two modified files; no `.spec/` or `website/` residue in the worktree.

## Base and head

- Base: `d6e72a03015913ca91dd87ffcc5e7f7af1b064ac` (AKROGON_BASE)
- Head: `26f7cf5809af5b491109688857671acfb3cc67d4` on branch `fixture-isolation`

## Deviations from plan

- `rootSpecDir` is imported from the top-level `paths` import (:33), not the `:2972` require — that require only destructures `repoRoot, rootSpecPath`. Same function, no new import added.

## Known limitations

- The negative test writes decoys under the live worktree root (gitignored `.spec/`, transient `website/`). If killed mid-run (not merely failed), decoys can be left behind; `finally` + `rmdirSync`-only cleanup bounds residue to empty dirs and three known files.
- `ROUTE_FIXTURE_DIR` still writes a fixture skill into live `.claude/skills/` — excluded by the brief (other fixtures out of scope).

## Unverified criteria

None. All four done-criteria verified: sites touch only temp-root-derived paths (1), negative test proves decoys byte-identical through a failing assertion (2), affected cases pass with no case removed and zero baseline failures remain (3), parity + contracts exit 0 (4).

## Repair round 1 (review-B F1)

- Before: `26f7cf5809af5b491109688857671acfb3cc67d4`; after: `347eb3c6d87f9ce4c473c97a23192c784f9ae2ea`.
- Change: negative test decoy planting moved inside `try`, each `writeFileSync` uses `{ flag: 'wx' }`, and `finally` removes only files recorded in `plantedFiles` — a real file at the fixture path now fails `EEXIST` loudly and is never deleted.
- Evidence: green at head 281 pass / 0 fail; red with :3180 reverted 279 pass / 2 fail (negative test fails `EEXIST` on leaked residue, cell fails ENOENT); `hooks:selftest` rerun by B 1430 pass / 0 fail; parity 13 pass; contracts ok.
