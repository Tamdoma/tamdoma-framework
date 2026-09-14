# Plan: blueprint-package-snapshot

Debate off (`debate: "no"`); synthesized directly from brief and design. Verified live: `resolveBlueprintInPackage` calls `listWorkspacePackages()` on every invocation, and `buildResolvedBlueprint` re-reads the manifest via `readWorkspaceManifest`, so one bare-name resolution costs up to 2+P directory scans and 2P manifest parses.

## Decisions

- D1: Add a private `snapshotWorkspacePackages(): Map<string, WorkspaceManifest>` in `blueprint-resolution.ts`. It is today's `listWorkspacePackages` body — one `readdirSync` on the workspaces root, one `readWorkspaceManifest` per directory entry, same active-first/global-last sort — returning insertion-ordered name→manifest pairs. `listWorkspacePackages()` becomes `Array.from(snapshotWorkspacePackages().keys())`; its remaining callers (`listAvailableBlueprints` via the snapshot, `getBlueprintCreationConflict`) keep the same ordering.
- D2: `resolveBlueprint` builds the snapshot once, immediately after `parseBlueprintReference` succeeds, and passes it into `resolveBlueprintInPackage(name, packageName, snapshot)` on all four call sites (qualified, reserved `_template`, active workspace, global, cross-package scan). Invalid references still return before any fs work.
- D3: `resolveBlueprintInPackage` replaces `listWorkspacePackages().includes(packageName)` with `const manifest = snapshot.get(packageName); if (!manifest) return null;` and forwards `manifest` to `buildResolvedBlueprint(packageName, name, resolvedPath, manifest)`, which drops its internal `readWorkspaceManifest` call. The `!packageName` and reserved-name guards are unchanged.
- D4: `listAvailableBlueprints` builds the snapshot once and calls `listBlueprintFiles(packageName, manifest)` per entry; `listBlueprintFiles` forwards the manifest to `buildResolvedBlueprint`, removing the second manifest read per blueprint file. `getBlueprintCreationConflict` is untouched — it performs no manifest reads today.
- D5: Two new cases inside the `workspace-pathing-migration` describe of `blueprint-resolution.test.ts` (helpers `writeWorkspaceManifest`, `writeWorkspaceBlueprint`, `writeRootState`, `resetWorkspaceCache` already in scope):
  - Counting case: three fixture packages (`snap-a`, `snap-b`, `snap-c`, named scope), blueprint only in `snap-b`, active workspace `website`. `spyOn(fs, 'readdirSync')` and `spyOn(fs, 'readFileSync')` (verified working under Bun), call `resolveBlueprint('snap-only')`, assert the result resolves to `snap-b/snap-only`, exactly one `readdirSync` call whose first argument is the workspaces root, and at most one `readFileSync` call per `manifest.yaml` path. Spies restored in `finally`.
  - Invalid-reference case: under the same spies, `resolveBlueprint('a/b/c')` returns null with zero `readdirSync` calls on the workspaces root.
- D6: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after any rebase; `checksums.json` is generated from committed bytes, never hand-edited.

## Read-first

- `.claude/hooks/infrastructure/blueprint-resolution.ts` — the only source file touched; `resolveBlueprint`, `resolveBlueprintInPackage`, `buildResolvedBlueprint`, `listWorkspacePackages`, `listBlueprintFiles`.
- `.claude/hooks/tests/blueprint-resolution.test.ts` — owner file; `workspace-pathing-migration` describe hosts the new cases.
- `.claude/hooks/infrastructure/paths.ts` — `resolveInWorkspacePackage`, `activeWorkspace`, `resetWorkspaceCache` (cached workspace lookup; no changes needed).
- `.claude/hooks/tests/harness/temp-project-root.ts` and `harness/state-fixtures.ts` — fixture helpers already imported by the owner test.
- `learnings/LESSONS.md` — checksum-last-write and `bun test ./` prefix lessons.

## Interfaces

- `resolveBlueprint(name: string): ResolvedBlueprint | null` — export and signature unchanged; no new export.
- Private: `snapshotWorkspacePackages(): Map<string, WorkspaceManifest>`; `resolveBlueprintInPackage(name: string, packageName: string, snapshot: Map<string, WorkspaceManifest>)`; `buildResolvedBlueprint(packageName: string, name: string, resolvedPath: string, manifest: WorkspaceManifest)`; `listBlueprintFiles(packageName: string, manifest: WorkspaceManifest)`.

## Ordered checklist

1. Refactor `blueprint-resolution.ts` per D1–D4; no export or behavior change.
2. Add the two counting cases to `blueprint-resolution.test.ts` per D5.
3. Run the owner file and the four dependent suites.
4. `bun run hooks:parity && bun run contracts:verify`.
5. `bun .claude/hooks/scripts/generate-checksums.ts` as the last write, then commit.

## Acceptance criteria

1. Under the three-fixture-package spy test, one `resolveBlueprint` call performs exactly one packages-directory `readdirSync` and at most one `readFileSync` per manifest path, including the read `buildResolvedBlueprint` performs today.
2. The invalid-reference early return performs no directory scan (asserted).
3. Active/global precedence, reserved names, ambiguous cross-package rejection and candidate order unchanged: `blueprint-resolution.test.ts`, `blueprint-pack-refs.test.ts`, `blueprint-call-refs.test.ts`, `blueprint-checkpoint-cadence.test.ts` and `validate-handoff-schema.test.ts` pass unedited except the new counting cases.
4. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
5. `checksums.json` regenerated as the last write and matches the committed bytes of every touched file.

## Verification

```text
bun test ./.claude/hooks/tests/blueprint-resolution.test.ts
bun test ./.claude/hooks/tests/blueprint-pack-refs.test.ts ./.claude/hooks/tests/blueprint-call-refs.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts
bun run hooks:parity && bun run contracts:verify
bun .claude/hooks/scripts/generate-checksums.ts
```

The `./` prefix is required — a bare path is a name filter that runs zero tests green. The sandbox preload comes from `bunfig.toml` automatically.

## Open limitation

The snapshot is per-call only; no caching across calls (design exclusion). Repeated `resolveBlueprint` calls within one hook run still rescan the packages directory each time — accepted scope.

## Dependencies

None.
