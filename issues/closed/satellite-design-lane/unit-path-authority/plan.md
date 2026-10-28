# unit-path-authority — execution plan (slot A)

## Sources / read-first

- `brief.md`, `design.md` (Q1 + correction; Q2–Q6 excluded), `readiness.yaml` (empty).
- Grounding index: `docs/reference-index.md` → `.claude/skills/AREA.md` (batch-lane/unit-outcomes line), `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `.claude/guides/testing.md`, `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`.
- `learnings/LESSONS.md`: L14/15 (outcome-store idempotency — records never cure themselves), L34 (bare blueprint names resolve only in the active workspace — `workspace: seo` sentinel is required), L54 (`bun test ./<path>` needs the `./` prefix).
- Live code (verified this pass): `.claude/skills/_shared/scripts/unit-outcomes.ts` (full file), `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, `.claude/skills/_shared/scripts/batch-lane.ts` + `batch-size-fit.ts` (`createBatchItems`/`batchItems`), `.claude/workflow/scripts/advance-phase.ts` (`decide`, `checkManifestRule`, `coverageMissingUnits`, `unitsProvenComplete`), `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`withProgression`, `advanceFromChecked`), `.claude/hooks/infrastructure/phase-actor.ts` (`parseEffectivePhases`, `parseWorkspaceStateSnapshot`), `.claude/hooks/infrastructure/blueprint-resolution.ts`, `.claude/hooks/infrastructure/git-config.ts` + `step-commit.ts`, `.claude/skills/_shared/libraries/repo-paths/index.ts`, `.claude/workspaces/seo/satellite-network/{lib/network-paths.ts,lib/update-cycle.ts,scripts/satellite-ledger.ts}`, schemas (`satellite-network-config`, `ledger`), `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, `.claude/skills/design-satellite-homepage/verification-gates.json`.
- Test surfaces read: `unit-outcomes.test.ts`, `batch-lane-fixtures.test.ts`, `phase-advance-decisions.test.ts`, `unit-outcome-spine.test.ts`, `output-dir-identity.test.ts`, harnesses (`scratch-repo.ts`, `temp-project-root.ts`).

## Mechanism (verified)

- `unitPathOf(unit, manifest, manifestDir)` reads `unit.path` off the merged `{...manifestUnit, ...item}`. design-prep items spell `path` repo-relative (`seo/satellite-network/<net>/...`), so `key.startsWith('/')` output_dir (`/seo/satellite-network/<net>`) rebases it again → `/seo/.../<net>/seo/.../<net>/...` — the doubled path of #429, observed live in this pass as `missing: ["/seo/satellite-network/upa-old-2026-01/seo/satellite-network/upa-old-2026-01/site-1/05-design-system/site-design/manifest.json"]` → `disposition 'unresolved'`.
- `inputRevisionFor` hashes `{unit_id, inputs: [{path, sha256}]}`. Record-side inputs come from `inputPathsOf(merged unit)` (item wins → repo-relative spec, real bytes). Recheck-side inputs come from `inputPathsOf(manifestUnit)` (outdir-relative `00-network/...` → `resolveDeclaredPath` joins repoRoot → ENOENT → null). Different `path` strings + different bytes → different `input_revision` → `revisions_current: false` → `current: false` → `unfinishedUnits` → `advance-phase` refuses `units-incomplete` (#439).
- `record.current = requestLive && (disposition !== 'complete' || revisions_current)`. `requestLive` = manifest file still fingerprints to the stored request id; a `spec_path` respell inside `units[]` changes `requestIdFor` → the old request goes dead → `current: false`, `unfinishedUnits` lists the unit, nothing re-marks it (criterion 4 falls out of request identity, no migration needed).
- `unfinishedUnits(manifestDir, manifest)` iterates *manifest units* under `requestIdFor(manifest)`; `unitStatus` scans all requests for a complete+current record.
- `checkManifestRule` requires an admitted blueprint-phase record whose `inputs.manifest_path` resolves to the `--manifest` arg (`resolveRepoPathField`), all coverage units complete+current, and no unexcused unfinished/failed records.
- batch-lane `create` emits `item.path = outdirRel + '/' + unit.path` (`'/'`-leading repo path) and `spec_path` verbatim from the manifest row — both resolve correctly today through `resolveDeclaredPath`/`resolveRepoPathField`.

## Decisions

- **D1 — Manifest unit is the only identity source.** `unitPathOf` becomes `resolvePath(resolveOutputDir(manifestDir, manifest.output_dir), manifestUnit.path)` — no absoluteness check, no item parameter. `evaluateUnits` drops the merged `unit`; `unitPathOf`, `inputPathsOf`, `kindFor`, `familyEvidence` all read `manifestUnit` (the `undefined` paths already exist for itemless units).
- **D2 — design-prep spells `spec_path` repo-relative.** Both `renderManifest` call sites emit `netRel + '/00-network/homepage-design-specs/<name>.yaml'` — the same string `siteHandoff`/`planHandoff` already write into `work.items[].spec_path` and `inputs.spec_path` (one shared expression per unit kind keeps them equal; `path` stays output_dir-relative, column-0, untouched).
- **D3 — No migration, no cure for old records.** A respelled manifest is a new request id; the old record's request goes dead (`liveRequestIds`), `current`/`revisions_current` read false, `unfinishedUnits` lists the unit. Proven by planting an old-spelling record then respelling the manifest — the standing-design escape hatch (records written before the fix stay stale) is exercised, not bypassed.
- **D4 — Producers out of scope.** `verify-network` (repo-relative), `verify-rendered-review` (outdir-relative `08-review/variety-findings.json`), `prepare-briefs`/`gate-repairs` (`/`-leading repo), batch-lane manifests (absolute/`/`-leading): all resolve under `resolveDeclaredPath` today and keep doing so — the evaluator hashes declared strings + bytes, so spelling differences only matter when record-side and recheck-side diverge, which D1 removes by construction. `context_paths` absent from design-prep units (already repo-relative where emitted).
- **D5 — One test file, real CLIs.** `.claude/hooks/tests/unit-path-authority.test.ts` runs `design-prep.ts`, `batch-lane.ts create`, and `advance-phase.ts` as subprocesses on `createScratchRepo` (symlinked `.claude`, `git init`, `CLAUDE_PROJECT_DIR`), with `evaluateAttempt`/`readOutcomes`/`unfinishedUnits`/`unitStatus`/`requestIdFor` in-process under `setRepoRootOverride`. Committed red-first: `fb3c571e0`.

## Interfaces needed (all exist)

- `unit-outcomes.ts`: `evaluateAttempt(handoffPath, logPath) → UnitOutcome[]`; `readOutcomes(manifestDir) → OutcomeStore` (`requests[id].units[uid].{disposition,current,revisions_current}`); `unfinishedUnits(manifestDir, manifest) → Set<string>`; `unitStatus(manifestDir, {unit_id}) → 'complete'|'pending'`; `requestIdFor(manifest)`; `resolveOutputDir(envelopeDir, outputDir)`.
- `repo-paths`: `setRepoRootOverride`, `resetRepoRootCache`; `TAMDOMA_TEST_SPEC_ROOT` deleted in-file (akrogon's wrapper exports it).
- Fixture config: `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/control/satellite-network-config.json` (schema-current, 1 site; patch `network_id`).
- Ledger: `<specNet>/ledger.json` `{}` suffices — `readNetworkLedger` never validates on read; `affectedSites` returns all config sites when `update_cycles` absent.
- `advance-phase` e2e needs: `state.md` (`mode: blueprint`, `blueprint: satellite-network-v2`, `phase: network-homepage-design`, `current_phase_index: 9`, `phase_entered_at`), `.spec/orchestrator/state.md` (`workspace: seo`), `.spec/orchestrator/git-config.yaml` (`git_automation.enabled: false` — default is `true`, missing file commits into the scratch repo), one admitted `skill_dispatches` record with `opened_at > phase_entered_at`.

## File/criterion checklist (waves)

| Wave | Unit | Owned paths | Depends on |
|---|---|---|---|
| 1 | U1 resolver | `.claude/skills/_shared/scripts/unit-outcomes.ts` (`unitPathOf`, `evaluateUnits`, `revisionsMatch` call sites) | — |
| 1 | U2 producer | `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (two `renderManifest` call sites; shared `specRel` expression) | — |
| — | tests | `.claude/hooks/tests/unit-path-authority.test.ts` (committed `fb3c571e0`, red-first) | landed at planning |

Serial order within wave 1 is free (disjoint files); two units, one wave. Docs: `.claude/skills/AREA.md` unit-outcomes line stays accurate (evaluator description unchanged); `design-satellite-homepage/SKILL.md` names routes/fields, no spelling promises — **no doc affected**.

### Unit 1 — `unit-outcomes.ts`

- `unitPathOf(manifestUnit, manifest, manifestDir)`: `const declared = manifestUnit?.path; typeof !== 'string' || '' → null; return resolvePath(resolveOutputDir(manifestDir, manifest.output_dir), declared)`. Delete the merged-unit parameter path and the `resolvePath(normalized) === normalized` absoluteness return.
- `evaluateUnits`: delete `const unit = { ...manifestUnit, ...item }`; `kindFor(skill, manifestUnit)`, `unitPathOf(manifestUnit, manifest, manifestDir)`, `inputPathsOf(manifestUnit)`, `familyEvidence(manifestUnit, …)`.
- `revisionsMatch`, `requestIdFor`, `resolveDeclaredPath`, `recordOutcomes`: unchanged.
- Constraints: `manifestUnit === undefined` → `unitPathOf` null, `inputPathsOf` `[]`, `kindFor` 'ordinary' (all already tolerated). No fallback anywhere. Item `path`/`spec_path` are never read for identity after this — `domainCheck`/evidence keep `outputs` from the log only.

### Unit 2 — `design-prep.ts`

- `siteSpecRel = (siteId) => netRel + '/00-network/homepage-design-specs/' + siteId + '.yaml'`; `networkPlanSpecRel = netRel + '/00-network/homepage-design-specs/network-plan.yaml'`.
- `renderManifest` sites call: `spec_path: siteSpecRel(unit.siteId)`; network-plan call: `spec_path: networkPlanSpecRel`. Reuse the same expressions inside `siteHandoff`/`planHandoff` item + `inputs.spec_path` so manifest and item cannot drift (design: one construction).
- `path` strings, `output_dir`, handoff builders, `writeSpec`, `pruneHandoffs`, `consume`: untouched.

## Criterion → observation map

**C1** — real `design-prep` on fixture network, done unit → `complete`+`current`, `advance-phase --manifest` passes.
- Before/after: pre-fix manifest `spec_path` is `00-network/...` (item repo-relative) → record unresolved/never current → `advance-phase` refuses; post-fix one spelling → `complete`+`current` → stdout `network-homepage-design -> network-build`, `state.md` `phase: network-build`.
- Failure caught: dispatches recording `unresolved` forever; phase unclosable (#429/#439 production state).
- Proof: test `design-prep + evaluator + advance-phase` in `unit-path-authority.test.ts`; `bun test ./.claude/hooks/tests/unit-path-authority.test.ts` — seconds; rerun when unit-outcomes/design-prep/advance-phase resolution logic changes.
- Red shown: `check upa-tests-pre` — `expect(unit.spec_path).toBe(repo-rel)` got `00-network/homepage-design-specs/site-1.yaml` (log `…-1199223.log`).

**C2** — spec edit after recording → not current; restore → current.
- Before/after: `record.current`/`unitStatus` true→false→true keyed on real spec bytes (input hash binds `inputPathsOf(manifestUnit)`).
- Failure caught: currency bound to a key that never names the spec (old code hashed the same file twice through different spellings — coincidence, not binding).
- Proof: same test, inline steps; also the batch-lane test's tamper tail.
- Condition red: `check upa-red-forced-current` — temp edit `record.current = requestLive` → T2 tamper assert `expected pending, received complete` (log `…-1182257.log`). T1's own tamper step is unreachable pre-fix (needs the C1 fix for a current record); the identical `revisionsMatch`/`current` code path is shown red in T2.

**C3** — batch-lane manifest records/re-checks `complete`+`current` exactly as before.
- Observation: `batch-lane.ts create` on a manifest with `output_dir: out`, absolute `spec_path`, `source_paths: []`; item emitted `path: '/.temp/.../out/pages/u1.md'`, `spec_path` verbatim; evaluator `complete`+`current`; spec tamper → `pending`.
- Failure caught: resolution change silently voiding the shipping lane's records.
- Proof: test `batch-lane create manifest …`; same command — green pre-fix (guard), `upa-red-forced-current` shows its condition red (same log).

**C4** — old-spelling record: not current, listed by `unfinishedUnits`, no cure without dispatch.
- Observation: record under `requestIdFor(old-manifest)` → respell manifest → `record.current === false`, `unfinishedUnits` has the unit, `unitStatus` `pending`, second `readOutcomes` identical.
- Failure caught: silent self-cure or migration masking the request-identity change.
- Proof: test `old-spelling record …` — green pre-fix by construction (old records are always dead under a new request id); condition red `check upa-red-stale-live` — temp edits `requestIdFor` equality → always-live plus `current = requestLive` → `expect(deadRecord.current).toBe(false)` got `true` (log `…-1198683.log`).

**C5** — no absoluteness heuristic, no item overlay.
- Observation: poisoned `item.path`/`item.spec_path` (nonexistent decoys) with manifest naming real paths → `complete`+`current`, no `decoy` keys in `artifact_revision`; source check: `unitPathOf` body contains no `resolvePath(` and no `item` reference; file contains no `...manifestUnit, ...item`.
- Failure caught: any code path deciding path base by string shape, or item fields re-entering identity.
- Proof: tests `manifest unit wins over a poisoned item` + `unitPathOf carries no absoluteness heuristic`; red `check upa-tests-pre` — decoy surfaced as `missing: ["/seo/.../no/such/decoy-output.json"]` → `unresolved`, and `resolvePath(` found in `unitPathOf`.

## Condition tracing (per design rule)

- C1 conditions: (a) unit resolves → D1/D2 decision, T1 red pre-fix; (b) record current → same; (c) `advance-phase` passes → needs (a)+(b)+admitted record — traced: `checkManifestRule` reads `unitStatus`/`unfinishedUnits` over the same store the evaluator wrote, no second path.
- C2: tamper must void, restore must restore — reachable break: `record.current` computed unconditionally (V1, shown); keyed-on-wrong-file can't occur post-D1 since one spelling feeds both sides (traced: `inputPathsOf(manifestUnit)` is the only input source on both record and recheck paths).
- C3: lane unchanged — reachable break: resolution change altering batch-lane's declared spellings' resolution; T2 covers `complete`/`current`/tamper; V1 shows the currency arm.
- C4: stays stale — reachable break: any code re-marking dead requests live or unconditional `current` (V1+V2, shown); `unfinishedUnits` listing follows `requestIdFor` (traced: dead request id is never re-added).
- C5: heuristic gone — reachable break: absolute-path short-circuit or item identity read (T4 poison + T5 source, both red pre-fix).

## Verification (slot-owned)

1. `bun run hooks:typecheck`
2. `akrogon run-check --name upa-tests -- bun test ./.claude/hooks/tests/unit-path-authority.test.ts` → 5/5
3. Regressions: `bun test ./.claude/hooks/tests/unit-outcomes.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts ./.claude/hooks/tests/unit-outcome-consumers.test.ts ./.claude/hooks/tests/output-dir-identity.test.ts ./.claude/hooks/tests/batch-lane-fixtures.test.ts ./.claude/hooks/tests/phase-advance-decisions.test.ts ./.claude/hooks/tests/satellite-review-spine.test.ts ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts`
4. Baselines on disk: `implementation/check-baseline-batch-lane-1793131199641-785813.log` (18/18), `check-upa-tests-pre-1793132907756-1199223.log` (2 pass / 3 fail red), `check-upa-red-forced-current-1793132852860-1182257.log`, `check-upa-red-stale-live-1793132904756-1198683.log`.

## Open issues / limits

- Criterion-1 tail (advance-phase e2e) is unreachable on the pre-fix tree — its red is the upstream `spec_path`/unresolved assert; full close is proven post-fix only.
- `network-plan` stage-1 unit shares the respell (same call-site fix); the e2e seeds directions directly so it exercises the site stage — the respell covers both rows by construction.
- `TAMDOMA_TEST_SPEC_ROOT` is exported by the akrogon run wrapper; the test deletes it in-file so `.spec` binds the scratch repo.
- Stated limit stands: pre-fix consumer networks stay stuck; re-run `check-site-design.ts` per package and re-enter at `network-build`, or name sites for redesign (design Q1 correction).
