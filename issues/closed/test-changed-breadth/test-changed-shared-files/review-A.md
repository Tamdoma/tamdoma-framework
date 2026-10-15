# check.review — slot A — test-changed-shared-files

Base: `92b9f313162b73f26b369313bebe09d8449ab2c9` · Reviewed head: `0a2058f33`

Diff inspected: 7 files, +11113/−54 (9559 lines are the generated `test-changed-paths.json`). All of `test-changed-reads.ts` (1073 lines), the `run-test-changed.ts` delta, the test additions, `package.json`, `test-changed-ownership.json`, `verify-aliases.test.ts`.

## AREA.md / docs

No `AREA.md` in the diff. The selector docstring in `run-test-changed.ts` was updated to name all five accounting rules; `test-changed-reads.ts` carries a docstring describing its own semantics. No other doc page describes this selector. No documented behavior left stale.

## Verification evidence

- `bun test ./.claude/workflow/scripts/run-test-changed.test.ts`: 22 pass / 0 fail (run at `0a2058f33` after the last test change).
- `bun run test:changed-reads` on the real repo: `ok`.
- `framework:verify:cheap` composition carries `test:changed-reads` (package.json line + `cheap` run output).
- Checks: `cheap` 0, `selftest` 0 (3732 pass), `test_changed` 0.
- Empirical probe (see F1): patched copy of `test-changed-reads.ts` under `$TMPDIR` recomputing read sets with `pbound` treated as `repoAll` yields 44 repoAll leaves vs the committed 27 `always` — 17 leaves under-covered by the shipped map.

## Findings

### F1 (Fix) — `pbound` read results are silently dropped; 17 leaves under-covered

Source: `record()` in `test-changed-reads.ts` has branches for `path`, `ppath`, `punder`, `under`, `root`, `unknown` — no `pbound` branch. A read argument resolving to `pbound` (root-bound expression with a dynamic segment, e.g. `existsSync(path.join(root, name))`, `readdirSync(join(root, x))`) is dropped entirely: no file, no dir, no `repoAll`, not even the file's resolved-dirs fallback. `scanSpawnArgs` has the same hole, and `bindDeferred` maps `pbound` to `UNKNOWN` (file-dirs fallback), which is still narrower than its honest domain.

Realistic source: 17 current leaf scripts resolve `pbound` reads today — probe names: `test:cast-satellite-status-report`, `test:cf-domain-purchase:fixtures`, `test:cf-pages-deploy`, `test:drip-cadence`, `test:entity-identity`, `test:integrations`, `test:meta-content-coverage`, `test:playback-probe`, `test:provider-discovery`, `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:satellite-anatomy`, `test:satellite-network-decommission`, `test:satellite-network-paths`, `test:satellite-network-plan`, `test:satellite-shutdown-proof`, `test:satellite-tokens`, `test:sb-bootstrap-image-slots`, `test:sb-motion-astro`, `test:sb-motion-pitch`, `test:variant-parity`, `test:variant-review` (widening count 44 includes leaves already `always`).

Consequence today: the committed map omits these dynamic reads, so a diff touching only a path those leaves actually read under `join(root, dynamic)` — when that path is covered by another map key or a skip entry — selects without them. That is the under-selection class this leaf exists to remove, produced by the new machinery itself.

Criterion hit: criterion 2 ("an unresolvable path read must count under a resolvable root") — the read counts under no root; and design D2, which requires unresolvable reads to widen, never shrink. `join(root, dynamic)` has resolvable part = repo root, so honest widening is `repoAll` (probe confirms the check would then demand `always` on these 17 leaves, which is the consistent repair: `pbound → repoAll` in `record()`, pass `pbound` through in `bindDeferred`, add to `scanSpawnArgs`, regenerate the map, mark the leaves `always`, re-verify criterion 6's replay bound).

### N1 (Nit) — `combineRes` dead ternary `common === '' → UNKNOWN : UNKNOWN`

Line ~888: `if (common === '') return unknownish ? UNKNOWN : UNKNOWN;` — both arms identical. Cosmetic; the value is correct either way. Deferred: no consequence today. Promote if a future edit needs the branch to distinguish arms.

### N2 (Nit) — pre-existing test name now misleading

`'uncommitted and untracked changes ...'` / `'_shared, package.json, or bun.lock change selects every leaf script'` still pass because `bun.lock` is not a map key and fixture package.json edits select all — but the name describes pre-leaf semantics. Deferred: the assertions remain true for the wrong-ish reason only for `bun.lock` (a fixture leaf could later read it). Promote if a fixture leaf gains a bun.lock read.

## Checks on live surface

- `selectionForChanges` rule order verified against D3: skip → map → folders → package.json → checksums-alone; unmatched path sets `unaccounted → selectAll`; `always` owners union when selection non-empty.
- `checksums.json` handling: file absent in HEAD (removed by `70cb76dfc`), so co-change cannot occur in a real diff today; the rule is brief-required and stays exercised by the fixture. Not a finding.
- `accountedPaths` covers the paths file itself — selector config edits don't self-select-all; the reference check in `cheap` bounds wrong map edits.
- No `merge_checks`-only scripts touched by the diff; `test:changed-reads` runs under `cheap` in `checks`.
- `Test-Change` trailers: 3 commits carry them; slot B judges them against `src/test-files.ts`.

## Verdict

`fix` — F1 is a concrete under-selection defect with 17 real leaves affected today, violating criterion 2's widen-only rule.
