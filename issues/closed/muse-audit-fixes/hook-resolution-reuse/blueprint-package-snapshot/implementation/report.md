# Implementation report: blueprint-package-snapshot

## What landed

`resolveBlueprint` builds a per-call `Map<string, WorkspaceManifest>` snapshot via new private `snapshotWorkspacePackages()` (one `readdirSync` on the workspaces root, one `readWorkspaceManifest` per package, same active-first/global-last order) and passes it to `resolveBlueprintInPackage` at all call sites. `resolveBlueprintInPackage` uses `snapshot.get` for membership and forwards the manifest to `buildResolvedBlueprint`, which no longer re-reads it. `listWorkspacePackages()` derives from the snapshot; `listAvailableBlueprints`/`listBlueprintFiles` thread the manifest through. No export or signature change to `resolveBlueprint`; no cross-call caching; `getBlueprintCreationConflict` untouched.

Two new cases in `blueprint-resolution.test.ts` (`workspace-pathing-migration` describe): a three-fixture-package `spyOn(fs, ...)` counting case asserting one packages-root `readdirSync` and at most one `readFileSync` per manifest path, and an invalid-reference case asserting zero root scans.

Changed files and reasons:
- `.claude/hooks/infrastructure/blueprint-resolution.ts` — snapshot refactor per plan D1–D4.
- `.claude/hooks/tests/blueprint-resolution.test.ts` — two counting cases per plan D5.
- `.claude/hooks/checksums.json` — regenerated as last write per plan D6.

## Tests run

- `bun test ./.claude/hooks/tests/blueprint-resolution.test.ts` — red before refactor (counting case: expected 1 root scan, got 11), green after: 9 pass, 0 fail.
- `bun test --isolate` on the four dependent suites — 292 pass, 0 fail (pack-refs 5, call-refs 11, checkpoint-cadence 2, validate-handoff-schema 274). The non-isolated 4-file form fails identically on the clean base tree (cross-file cache contamination, ENOENT on a temp-root schema path); verified pre-existing by the worker via stash.
- `bun run hooks:selftest` (full suite, B) — 1352 pass, 0 fail. One earlier run showed a 5s timeout in `write-lane-reachability.test.ts` under parallel load; that file passes isolated (34/34) and the rerun is fully green — load flakiness, not a regression.
- `AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c bun run hooks:parity && bun run contracts:verify` — parity 13 pass 0 fail; contracts ok (pre-existing malformed `outputs_written` warnings).
- `bun .claude/hooks/scripts/generate-checksums.ts` — 202 checksums; sha256 of both touched files matches `checksums.json`.

Commit: `225522d7a` on `blueprint-package-snapshot`, code only, clean worktree.

## Known limitations

- Snapshot is per-call; repeated `resolveBlueprint` calls still rescan (design exclusion).
- `buildResolvedBlueprint` keeps a now-unused `packageName` param per the brief's prescribed signature.
- The brief's step-3 command lacks `--isolate` and cannot pass on base or head; dependent suites were verified with `--isolate` and per-file runs.

## Unverified criteria

None.
