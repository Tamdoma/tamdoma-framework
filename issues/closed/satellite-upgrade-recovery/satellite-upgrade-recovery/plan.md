# Plan: satellite-upgrade-recovery

Debate off (`debate: "no"`): direct synthesis from brief and locked design (Q1 1a, Q3 3a).

## Decisions

- **D1 — step-1 upgrade-listed built target plans `to_version` unconditionally.** In `ensureNetworkAssignments` step 1, a built target listed in `upgrade.site_ids` gets `plan.plannedVersion = to_version` whatever `file.renderer_version` holds; the "matches neither upgrade target nor build record version" halt is deleted. `buildRecordVersion` loses its last target-branch caller and stays for the non-target branch, which is byte-unchanged. Step-2 module/profile validation, step-2b theme-mode check, source parsing and the built-non-upgrade mismatch halt all stay.
- **D2 — ledger entry on pre-loop halts.** Wrap the `planFavicons` call in `renderSites`; extend the existing prepass `try`. A non-deferred error from either appends exactly one failed `network-build` `phase_log` entry, then the original error is rethrown untouched. A `VariantAssignmentHalt` with code `RENDERER_VERSION_UNAVAILABLE` from the prepass still defers to the per-site loop: no entry, no rethrow. `dev_source` appends nothing but still rethrows.
- **D3 — failed entry shape.** `site_id` = `error instanceof RenderNetworkHalt ? error.siteId : null` (covers planFavicons' site-carrying halts; `VariantAssignmentHalt` carries no site → `null`, resolving the design's open question). `error` = `"<code>: <message>"` where code is the error's `.code` property else `"UNKNOWN"` — the brief requires the entry to carry the halt's code and message. `input_hash` = the end-of-run entry's expression `sha256Hex(JSON.stringify({ sites: targets, version: RENDERER_VERSION }))`. `status: "failed"`, `output_hash: ""`, `deliverables: []`, timestamps `options.frozen_time_iso ?? new Date().toISOString()`. Ledger write failures propagate (design).
- **D4 — one private helper.** `recordPrepassFailure` in `render-sites.ts` builds and appends the entry so both call sites share the end-of-run shape; call sites guard on `!devSource`.
- **D5 — test lanes.** Runner gains `--upgrade-recovery` (green: record `0.5.0` + file@MID for seed/review/fixture sites, upgrade to CURRENT, render + repeat) and `--upgrade-recovery-halts` (halt legs). MID = `injectRendererVersion` copy of CURRENT resealed `"1.99.0"` — module table and `profiles.json` pool identical to C, so a profiled file parses at B and is judged against C's pool at step 2. Record version `0.5.0` is a planted string (never read on the target branch after D1; on the unlisted leg it is the resolved version).
- **D6 — broken expectations updated.** Four `favicon-e2e.test.ts` tests assert full-tree byte-identity around halts inside `planFavicons`; the new deliberate ledger write changes exactly `ledger.json`. Compare trees minus the ledger path (new helper) and rename the stale test title that claims the ledger is unchanged. `fav-mismatch` and `fav-break` keep full-tree assertions: their halts are `RenderNetworkHalt` thrown inside the per-site loop and still propagate unrecorded.
- **D7 — serial units.** U1 (`variant-assignment.ts`) then U2 (`render-sites.ts`): the shared e2e lane's green legs need U1 landed before U2's assertions pass, so U2 depends on U1. One unit per wave → serial-solo: A implements both.

## Read-first

- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — step-1 target branch, `buildRecordVersion`, step-2 profile/module validation, step-5 writes
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `planFavicons` call, prepass `try`/deferral, end-of-run `appendPhaseLog` shape, per-site loop `RenderNetworkHalt` rethrow
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` — `planFavicons` halt sites (`FAVICON_MARKS_EXHAUSTED`, `FAVICON_REASSIGN_NOT_TARGET`, `FAVICON_RECORD_MISMATCH`, `INPUT_MISSING`)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `PhaseLogEntry`, `appendPhaseLog`
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` — consumer reads latest failed entry's `error` per site
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — lanes `runTwoVersionUpgrade`, `runModuleDrop`, `runSpreadUpgrade`; helpers `injectRendererVersion`, `writeAssignmentFile`, `writeBuildRecord`, `archiveUnrenderedHeldSites`, `callRenderSafe`, `writeToolEvidence`, `treeSnapshot`
- `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` — `runPrepass`, `seedTargetAt`, `writeBuildRecord`, `validSlots`, `POOL`
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` — `runChild`, `ledgerOf`, `siteDir`, `CURRENT_RENDERER`
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` — four tree-equality assertions updated under D6
- `learnings/history/2026-09-29-occupancy-scan-before-version-migration.md` — plannedVersion grouping is the fix that made post-migration occupancy work; D1 preserves it
- leaf `brief.md`, `design.md`

## Needed interfaces

None new. `PhaseLogEntry`, `appendPhaseLog`, `RenderNetworkHalt`, `VariantAssignmentHalt`, `injectRendererVersion` reused as-is.

## File/criterion checklist

### Wave 1 — U1: upgrade-listed step-1 recovery

Owns: `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts`

- Step 1 target branch: built + upgrade-listed → `plan.plannedVersion = to_version` unconditionally; delete the matches-neither halt and the now-dead `recordVersion` read in that branch.
- Update the step-1 doc paragraph: "built upgrade-listed -> the file migrates to `to_version` from whatever `renderer_version` it holds".

### Wave 2 — U2: pre-loop halt ledger entry (depends on U1)

Owns: `.claude/skills/dev-render-satellite/scripts/render-sites.ts`

- `recordPrepassFailure` helper (D3 shape) plus `!devSource` guard.
- Wrap `planFavicons` call: catch → append (non-devSource) → rethrow.
- Prepass catch: non-`VariantAssignmentHalt`, or `VariantAssignmentHalt` with code other than `RENDERER_VERSION_UNAVAILABLE`, appends (non-devSource) then rethrows; deferred RVU path unchanged.

### Tests (written at plan, committed before product code)

Owns (plan pass): `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts`, `run-render-sites.test.ts`, `render-fixture-run.ts`, `favicon-e2e.test.ts`

- T1 unit `variant-assignment.test.ts`: per-source (seed/review/fixture) built target, record `1.7.0`, file `1.8.4`, upgrade→CURRENT migrates keeping source+slots; rerun writes nothing.
- T2 unit `variant-assignment.test.ts`: record `1.6.3`, file `1.9.0` with `hero-band` (present at 1.9.0, absent at 1.7.0), upgrade→`1.7.0` halts `VARIANT_ASSIGNMENT_INVALID` naming site+module before any write (sibling target file absent).
- T3 unit `variant-assignment.test.ts`: built target not upgrade-listed with file≠resolved still halts `VARIANT_ASSIGNMENT_INVALID` while a sibling site upgrades (green pre-change; guards the locked branch).
- T4 e2e lane `--upgrade-recovery` + test in `run-render-sites.test.ts` (criterion 1): three sites, sources seed/review/fixture, record `0.5.0`, file@MID with profile kept; render at CURRENT; repeat run leaves file bytes identical.
- T5 e2e lane `--upgrade-recovery-halts` + test in `run-render-sites.test.ts` (criteria 2+3): legs module-drop, profile-unknown, unlisted-mismatch (each: original code raised, exactly one failed network-build entry with `code: message`, zero site-render entries, no record/assignment write); planFavicons (`FAVICON_REASSIGN_NOT_TARGET`, `site_id` carried); dev_source prepass halt (zero ledger delta); deferred RVU (zero ledger delta). The `VARIANT_PROFILE_UNKNOWN` clause is proven here, not in a unit: every shipped pre-1.10.2 renderer has no `profiles.json`, so a profiled file at a real older version already halts `VARIANT_PROFILE_UNKNOWN` at parse against B's own empty pool — only the injected MID gives B a pool and makes the halt come from C's check.
- T6 `favicon-e2e.test.ts`: four tree-equality tests compare trees minus the ledger path (D6).

### Docs

`.claude/skills/dev-render-satellite/SKILL.md` already states "Failures write failed ledger entries"; no agent or human doc is affected.

## Verification

| Criterion | Observation | Boundary | Before→After | Failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 migrate A/B/C per source, render at C, repeat writes nothing | `variant-assignment.json` version/source/slots/profile, `build-record.json` version, dist exists, file bytes across repeat | e2e `renderSites` on seeded fixture (lane T4); unit prepass (T1) | file@1.8.4+record@1.7.0 halts → migrates to CURRENT and renders | stranded #374 sites still halt or lose slots/source/profile | `bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts -t "migrates to the target version"` ; `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "upgrade recovery"` | minutes | edits to `variant-assignment.ts`, `render-sites.ts`, lane or fixture helpers |
| 2 drop/unknown-profile halt before writes; unlisted mismatch preserved | halt code, assignment file bytes, sibling file absence | unit prepass (T2,T3) + e2e legs | matches-neither halt masks the real step-2 code → real code raised, nothing written | migration proceeds past an invalid record and renders it | `bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts -t "upgrade target table\|outside the upgrade list"` ; `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "prepass and planFavicons"` | minutes | same surfaces |
| 3 one failed network-build entry on planFavicons/prepass halt; dev_source and RVU-deferral write none | ledger `phase_log` delta: count, phase, status, `site_id`, `error` carrying code+message; raised error code | e2e `renderSites` halts lane (T5) | halt raised with zero ledger entries → exactly one failed entry, original code rethrown | STATUS shows stale halt / silent failure; double entries; deferred halts getting phantom failures | `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "prepass and planFavicons"` ; `bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t "halts"` | minutes | edits to `render-sites.ts`, `favicon-assign.ts`, ledger shape |

No live, outside or model call is under test; every criterion is proven by `bun:test` on hand-built fixture networks (design interpretation). Rerun trigger is code change only; no recording or consumer replay applies.

## Notes for review

- The brief's "halts before any assignment write" is preserved by the existing plan-then-write structure; tests assert sibling files unwritten.
- `photo-gate.ts` inherits the new target-branch migration through the same prepass; its own failure path is untouched (design exclusion).
- `buildRecordVersion` retains its non-target caller; deleting the helper would touch the locked non-target branch.
- Standing dissent noted (B: change non-target branch to group at file version): non-target branch stays unchanged per locked scope.

## Red evidence

- `check va-unit-recovery: 1 …/check-va-unit-recovery-1792741535300-1795304.log` — T1 fails thrown `VariantAssignmentHalt` "renderer_version 1.8.4 matches neither upgrade target 1.10.2 nor build record version 1.7.0 for site s-seed" (the deleted halt); T2 fails: expected message to contain "hero-band", got the matches-neither message. T3 (unlisted-guard) passes on base by design — it guards an unchanged branch.
- `check e2e-upgrade-recovery: 1 …/check-e2e-upgrade-recovery-1792741542863-1804804.log` — green lane `first.ok` false with code `VARIANT_ASSIGNMENT_INVALID` (same matches-neither halt at e2e boundary); halts lane fails `planFavicons ledger delta` expected 1 got 0 (no ledger entry written today).
- `check favicon-tree-ledger: 0 …/check-favicon-tree-ledger-1792741567278-1827035.log` — the four updated favicon tests pass on base (expectation fix only; the excluded ledger file is byte-identical on both sides of today's no-write halts).
