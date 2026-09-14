# Review A: blueprint-package-snapshot

- Base: `e29d584ffbb395ad83ed6921bfbd87a60024363c`
- Reviewed head: `225522d7a` (`blueprint-package-snapshot: per-call package snapshot in resolveBlueprint`)
- Debate artifacts: none (`debate: "no"` — expected)

## Verification evidence

- `bun test ./.claude/hooks/tests/blueprint-resolution.test.ts` → 9 pass, 0 fail; both new cases pass.
- `bun test --isolate` on the four dependent suites → 292 pass, 0 fail.
- The plan's non-isolated 4-file command fails (11 fail, ENOENT in `operator-invariants.ts` `loadSchema`); reproduced identically on base `e29d584f` — pre-existing cross-file contamination, not a regression. Report disclosed this.
- `AKROGON_BASE=e29d584f… bun run hooks:parity` → 13 pass, 0 fail.
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio`).
- `sha256sum` of both touched files matches `checksums.json` entries; `checksums.json` generated, not hand-edited.
- AREA.md check: no AREA.md files in the diff.
- Live surface: `resolveBlueprint`/`readBlueprint`/`listAvailableBlueprints` signatures unchanged; external callers (`phase-actor.ts`, `posttool-core.ts`, `validate-handoff-schema.ts`) use only `readBlueprint`. `getBlueprintCreationConflict` untouched, still calls `listWorkspacePackages()` which derives key order from the snapshot — same active-first/global-last sort.
- Diff read against base: `snapshotWorkspacePackages` preserves the old filter/sort semantics (normalize name, drop empty, drop unreadable manifests, active-first/global-last/localeCompare). `resolveBlueprintInPackage` `snapshot.get` membership is equivalent to `listWorkspacePackages().includes` since both exclude manifest-less dirs. `buildResolvedBlueprint` manifest-null branch is unreachable now but the snapshot already guarantees presence — equivalent. Snapshot built after `parseBlueprintReference` — invalid refs return before fs work, asserted by the new test.
- New tests assert real fs behavior via `spyOn(fs, …)`; the unit under test is not mocked. Counting case asserts exactly one root `readdirSync` and ≤1 `readFileSync` per manifest path; invalid-ref case asserts zero root scans.

## Findings

### Fix

None.

### Nits

- N1 — `buildResolvedBlueprint` keeps an unused `packageName` param per the brief's prescribed signature; report notes it. Cosmetic.
- N2 — `checksums.json` diff shows the two touched entries moved to the end of `files` (generator emits readdir order, not sorted). Cosmetic; content verified correct.
- N3 — Plan's verification command for dependent suites lacks `--isolate` and cannot pass on base or head. Plan defect, not implementation defect; suites verified green per-file isolated.

## Verdict

`ready` — all five acceptance criteria verified with live evidence; no Fix-level defects.

## Merge evidence (slot A)

- Rebase onto `origin/main` `5b3e0df22`: conflict in generated `checksums.json` only; resolved by taking upstream and regenerating (`bun .claude/hooks/scripts/generate-checksums.ts`, 202 checksums). Post-rebase checks on `e303fd842`: `hooks:parity` 13/13, `contracts:verify` ok (pre-existing warnings), `hooks:selftest` 1341/1341.
- First push rejected non-fast-forward (upstream `extension-schema-reuse` `62a3773f3` landed). Second rebase: same generated-file conflict, same resolution. Checks re-run on `4d503b678` with `AKROGON_BASE=62a3773f3`: `hooks:parity` 13/13, `contracts:verify` ok, `hooks:selftest` 1346/1346. sha256 of both touched files matches `checksums.json`.
- Push: `62a3773f3..4d503b678 HEAD -> main` fast-forward.
