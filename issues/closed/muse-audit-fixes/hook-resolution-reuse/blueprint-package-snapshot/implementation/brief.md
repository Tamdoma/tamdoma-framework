# Implementation brief: blueprint-package-snapshot

## 1. Goal

`resolveBlueprint` in `.claude/hooks/infrastructure/blueprint-resolution.ts` computes the workspace package list and manifests once per call and passes that snapshot into `resolveBlueprintInPackage` and `buildResolvedBlueprint`, so a bare-name resolution performs one readdir and one manifest read per package instead of up to 2+P scans. Plan decisions D1–D6.

## 2. Acceptance criteria

1. Under a three-fixture-package fs-spy test, one `resolveBlueprint` call performs exactly one `readdirSync` on the packages directory and at most one `readFileSync` per `manifest.yaml` path, including the read `buildResolvedBlueprint` performs today.
2. The invalid-reference early return performs no directory scan (asserted).
3. Active/global precedence, reserved names, ambiguous cross-package rejection and candidate order unchanged: `blueprint-resolution.test.ts`, `blueprint-pack-refs.test.ts`, `blueprint-call-refs.test.ts`, `blueprint-checkpoint-cadence.test.ts`, `validate-handoff-schema.test.ts` pass unedited except the new counting cases.
4. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write; `.claude/hooks/checksums.json` matches the touched files' bytes.

## 3. Read-first

- `.claude/hooks/infrastructure/blueprint-resolution.ts` — the only source file touched.
- `.claude/hooks/tests/blueprint-resolution.test.ts` — owner file; new cases go inside the `workspace-pathing-migration` describe, which already has `writeWorkspaceManifest`, `writeWorkspaceBlueprint`, `writeRootState`, `resetWorkspaceCache` in scope.
- `.claude/hooks/infrastructure/paths.ts` — `resolveInWorkspacePackage`, `activeWorkspace`, `resetWorkspaceCache`; no changes.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

`blueprint-resolution.ts`:

- Add private `snapshotWorkspacePackages(): Map<string, WorkspaceManifest>` — today's `listWorkspacePackages` body (one `readdirSync` on the workspaces root, one `readWorkspaceManifest` per directory entry, same active-first/global-last sort) returning insertion-ordered name→manifest.
- `listWorkspacePackages()` becomes `Array.from(snapshotWorkspacePackages().keys())`.
- `resolveBlueprint` builds the snapshot once immediately after `parseBlueprintReference` succeeds and passes it to `resolveBlueprintInPackage(name, packageName, snapshot)` at all call sites (qualified, reserved `_template`, active workspace, global, cross-package scan). Invalid references still return before any fs work.
- `resolveBlueprintInPackage` replaces `listWorkspacePackages().includes(packageName)` with `snapshot.get(packageName)` (missing manifest → null) and forwards the manifest to `buildResolvedBlueprint(packageName, name, resolvedPath, manifest)`, which drops its `readWorkspaceManifest` call. `!packageName` and reserved-name guards unchanged.
- `listAvailableBlueprints` builds the snapshot once and calls `listBlueprintFiles(packageName, manifest)`; `listBlueprintFiles` forwards the manifest to `buildResolvedBlueprint`. `getBlueprintCreationConflict` untouched.

`blueprint-resolution.test.ts`, inside `workspace-pathing-migration`:

- Counting case: `writeWorkspaceManifest` for `snap-a`, `snap-b`, `snap-c` (named scope, `artifact_root` `<name>/`), `writeWorkspaceBlueprint('snap-only', undefined, 'snap-b')`, `writeRootState` with `workspace: website`, `resetWorkspaceCache()`. `spyOn(fs, 'readdirSync')` and `spyOn(fs, 'readFileSync')` (verified working under Bun), call `resolveBlueprint('snap-only')`, assert result `workspace_package === 'snap-b'`, exactly one `readdirSync` call whose first argument is the workspaces root (`path.join(tempRoot, '.claude', 'workspaces')`), and at most one `readFileSync` per `manifest.yaml` path. Restore spies in `finally`.
- Invalid-reference case: under the same spies, `resolveBlueprint('a/b/c')` returns null with zero `readdirSync` calls on the workspaces root.

## 5. Do-not, reasons and exceptions

- No new export and no change to `resolveBlueprint`'s signature — the design locks the public surface. Exception: none.
- No caching across calls and no manifest parsing changes — design exclusions. Exception: none.
- Do not edit the four dependent suites or any other file — criterion 3 requires them unedited. Exception: none.
- Do not write anything under `issues/` in the worktree and do not commit — B owns artifacts and the commit. Exception: none.
- Do not hand-edit `checksums.json` — it is generated. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: the only sanctioned edits are `blueprint-resolution.ts`, the two new test cases, and generated `checksums.json`; anything else is a mismatch return, not a scope change.

## 6. Ordered steps

1. Add the two test cases first; run `bun test ./.claude/hooks/tests/blueprint-resolution.test.ts` and capture the counting case failing red against the current O(P²) code (criteria 1–2).
2. Refactor `blueprint-resolution.ts` per section 4; rerun the same file green (criteria 1–3).
3. Run `bun test ./.claude/hooks/tests/blueprint-pack-refs.test.ts ./.claude/hooks/tests/blueprint-call-refs.test.ts ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` (criterion 3).
4. Run the section-7 command (criterion 4).
5. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the last write (criterion 5). Leave the worktree uncommitted.

Advisory size: 2 files, under 16 turns.

## 7. Commands

```text
export AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c && bun run hooks:parity && bun run contracts:verify
```

The `./` prefix on `bun test` paths is required — a bare path is a name filter that runs zero tests green.

## 8. Done-when, evidence and report

All five criteria hold with pasted command output: red then green for the counting case, green dependent suites, green parity/contracts, checksums regenerated. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
