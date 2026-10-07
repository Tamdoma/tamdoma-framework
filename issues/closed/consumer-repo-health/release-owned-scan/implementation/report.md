# Implementation report: release-owned-scan

Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062` → head `33d502234` on branch `release-owned-scan` (3 wave commits).

## Changed files and reasons

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (commit `13c935353`, worker U1): owned-set block extracted verbatim into exported pure `ownedPaths`; `planUpdate` calls it with its `PlanInput` fields; `gitTry` gained an optional `cwd`; tree-record parsing extracted into `parseTreeRecords` (same submodule wording, `readTree` still `failBoth`s); new `ReleaseIdentityMissing` and `loadReleaseTrees(root)` returning `{installed, head, excluded: Set(SHARED_ROOT_PATHS)}` with named throws and no `process.exit`.
- `.claude/hooks/infrastructure/default-browser-policy.ts` (commit `afe573538`, worker U2; A removed one unused import post-pick): required `identity: 'source' | 'consumer'`, `migrationFindings` on the result, `detectScanIdentity(root)` (marker exists OR `git remote get-url tamdomasource` → consumer, else source), post-collection partition of `allViolations` by `ownedPaths` with empty `incoming`, `summary` gains findings count. Detection, allowlist, negation-context, MCP rules untouched.
- `.claude/hooks/tests/default-browser-policy.test.ts` (commit `33d502234`, worker U3, `Test-Change` trailer): all fixture call sites pass `{identity:'source'}`; the two live-repo tests use `detectScanIdentity`; new tmpdir git consumer fixtures prove the three done-criterion-1 cases and the criterion-2 named error; relay literal is join-built so the test file itself stays clean under the live scan.
- `.claude/docs/browser-default.md` (same commit): one sentence — consumer checkouts block only on release-owned files, other hits are migration findings.

No other files changed. `browser-policy.ts` untouched per D5.

## Commands run (pasted results)

- `bun run hooks:typecheck` → clean (also proves the static import of the updater script resolves under `tsconfig.hooks.json`).
- `bun run hooks:parity` → `17 pass, 0 fail` (run after each pick).
- `bun run contracts:verify` → `contracts: ok` (pre-existing `outputs_written` warnings on unrelated test-audit-backlink-portfolio files).
- `bun run skills:typecheck` → clean, 1.9s.
- `bun run hooks:selftest` → `2208 pass, 0 fail` across 146 files, wall 2m01s. Includes the new consumer-fixture tests and the live-repo scan (`0 violations across 3111 files scanned, 0 migration findings`).
- `bun run test:factory-update` → `all 46 fixture files passed`, log `/tmp/akrogon-1000/release-owned-scan-5dd4fb60f25c/factory-update-tests/2026-10-07T11-12-36.749Z.log` (the leaf's slow run; ran to completion, no in-branch fixes needed).
- Criterion-5 grep: `grep -n "ls-tree\|ls-files" .claude/hooks/infrastructure/default-browser-policy.ts` → no matches (all git tree reads live in `loadReleaseTrees`; `planUpdate` stays pure).

## Done-criteria → evidence

1. Consumer fixture: unchanged + changed markerless relay docs → `migrationFindings` with path and connector replacement; release-owned `shipped.md` relay file → blocking `violations`. Test `consumer scan routes consumer-only relay docs to migration findings and keeps shipped-file hits blocking` (pass).
2. Missing and garbage marker under `{identity:'consumer'}` → `ReleaseIdentityMissing` (pass).
3. Updater plans unchanged — extraction was verbatim; `retirement`, `markerless-*`, `untouched`, `ownership-files` and all 46 fixture files pass under `test:factory-update`.
4. `detectScanIdentity(process.cwd())` → `'source'` on this repo (no marker, no `tamdomasource` remote); live-repo scan tests pass; `hooks:selftest` exits 0.
5. One exported `ownedPaths` serves `planUpdate` and the consumer scan; no second ownership computation in `.claude/hooks/` (grep clean).

## Known limitations

- A consumer checkout with neither a marker nor a `tamdomasource` remote resolves to `'source'` (fail-closed full scan) — preserved open limitation per plan; live delivery to Doctor Lanna happens through the normal update path, out of scope per handoff.
- `detectScanIdentity`'s remote check trusts the remote name, not its URL.

## Unverified criteria

None.
