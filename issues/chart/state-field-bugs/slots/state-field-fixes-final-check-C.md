# Final-shape check (Slot C): state-field-fixes, round 1

Four traps / conflicts in the `[corrected]` shape:

1. **Q2 (`finalize-single-writer`) — Repair handoffs have `manifestUnit === undefined` in `unit-outcomes.ts`:**
   `repair` in `.claude/skills/_shared/scripts/batch-lane.ts` writes `inputs.manifest_path` as `repairs.json`, whose envelope (`mapFindings` in `.claude/skills/_shared/scripts/gate-repairs.ts`) carries `repairs: []` and no `units: []`. In `evaluateUnits` (`.claude/skills/_shared/scripts/unit-outcomes.ts`), `manifestUnitIndex` indexes `manifest.units` only, so `manifestUnit` is `undefined` on every `write-satellite-batch` repair attempt—and `chromeBucket`/`displayBucket` in `.claude/skills/write-satellite-content/scripts/verify-network.ts` also stamp `evidence_path` on `chrome`/`display` findings. Reading `manifestUnit` alone misses `evidence_path`/page paths on `paragraphs`/`links`/`review` repairs and misclassifies `chrome`/`display` repairs unless `manifestUnitIndex` / `evaluateUnits` also reads `manifest.repairs` or `work.items[]` (`repair.kind`, `unit_type`, `path`, `evidence_path`).

2. **Q2 (`finalize-single-writer`) — 15 unseeded fixtures in `finalize-network.test.ts`:**
   `writeContentManifest` in `.claude/skills/write-satellite-content/test/finalize-network.test.ts` (15 call sites; `grep -c writeContentManifest`) writes `_content-manifest.yaml` with `status: pending` and never seeds `unit-outcomes.json`. Refusing in `main` (`finalize-network.ts`) on `unfinishedUnits` breaks all 15 existing tests unless `writeContentManifest` (or a test helper) seeds matching `unit-outcomes.json` records.

3. **Q5 (`absolute-handoff-path`) — "Existing realpath containment" rejects `rootSpecDir()` overrides:**
   In `resolveRepoPath` (`.claude/hooks/infrastructure/handoff.ts`), the existing realpath check compares `resolved` only against `fs.realpathSync(repoRoot())`. Under `TAMDOMA_TEST_SPEC_ROOT` (`.claude/hooks/tests/spec-sandbox-paths.test.ts`), `rootSpecDir()` is in `/tmp` outside `repoRoot()`, so the `spec-root override` test returns `null` unless realpath containment checks against both `realpathSync(repoRoot())` and `realpathSync(rootSpecDir())`.

4. **Q5 (`absolute-handoff-path`) — `sibling-root prefix` falls into leading-`/` repo join:**
   In `resolveRepoPath` (`handoff.ts`), `/tmp/repo2/.spec/...` (sibling of `repoRoot() = /tmp/repo`) fails the directory-boundary check and falls through to `p.startsWith('/')` (`path.join(repoRoot(), ...)`), returning `'/tmp/repo/tmp/repo2/...'` rather than `null`. If `resolveRepoPath` itself is asserted `null` on sibling-root paths, existing OS-absolute paths outside both roots must return `null` before the leading-`/` join.
