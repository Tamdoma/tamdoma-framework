# Plan: rework-entry-phases

Synthesis (slot A, debate off). Rework at `network-human-gate` rides the existing blueprint-entry mechanism: `entry_phases` on `satellite-network-v2`, `enter-blueprint.ts --at <phase>` clearing the pending gate, no new command, no gate back-edge, no new refusal in `enterBlueprintChecked` (design Q1). A stopped gate needs operator `RESUME` first (`userprompt-controls.ts` handles the word and clears the stopped gate); entry itself already clears `awaiting_user`/`reviewing`/`changes_requested` gates (`enterBlueprintChecked` removes `checkpoint_gate` and the `pending_checkpoint` line).

## Decisions

- **D1. Entry list** (design Q2): `entry_phases: [content-review, network-photo-gate, network-build, review-prep]` in that order. `content-review` for body/copy defects, `network-photo-gate` for placements or renderer-driven re-photographing, `network-build` for render defects, `review-prep` for audit/readiness evidence.
- **D2. Blueprint text.** Frontmatter `entry_phases` gains the three phases; the `## Entry` prose is rewritten to state the flag form (`--at <phase>`), the declared list, and the `network_id` binding requirement. `/admin-select-blueprint` already forwards `--at` and `--bind` (`SKILL.md` step 8), no skill change needed.
- **D3. content-review predecessor handoff** (avoidance i): no code. The review handoff's `previous_phase_handoff_path` names the last content-writing writer handoff on disk under `<controlRoot>/content-handoffs/round-<n>/content-<network_id>-r<n>-b<k>.json` (recorded shape: `content-summit-notes-2026-q4-r1-b1.json`), whose `inputs.manifest_path`/`batch_assignments_path`/`output_path` resolve the same network root. Route `satellite`, `network_id` the bound value, `writer_brief_path` + `writer_brief_section` as in the recorded review handoff. No synthesized inputs, no checkpoint records — the lane never sees that a dispatch was skipped.
- **D4. Photo `keep` is a self-contained reply.** `runPhotoGate` reads each target site's existing `06-images/photos.json`; missing or unparseable counts as no placements (same outcome as `skip`: empty doc). Existing entries go through the same `buildPhotosDoc` path as `done` — schema validation, slug/body lookup, `validatePhotoEntries` against current catalogs and file bytes — so a stale entry halts `PHOTO_ENTRY_INVALID`/`PHOTO_TARGET_UNRESOLVED`, and `_content_hashes` re-record from current page bodies. `keep` + `--placements` is a usage error (exit 2); the `done`-only guard against omitting a placed site does not apply. The `photo-request.md` message gains the `keep` reply line.
- **D5. No framework entry changes.** `resolveBlueprintEntryIndex` and `enterBlueprintChecked` already do everything criterion 1 needs (clear gate, `phase_entered_at`, fresh workspace phase). Verified by reading `phase-actor.ts:386-399` and `hook-state-checkpoint.ts:763+`.
- **D6. Runbook over new machinery.** Rework documentation lives in the runbook (`## Rework` after `## State Machine`), not in skills or scripts. It names the select-blueprint `--at` path, the four phases by defect class, the RESUME-then-entry order for a stopped gate, and the existing `renderer_upgrade_path` input (`run-sites.ts --upgrade <json>`, same file form the photo gate accepts) for renderer fixes.
- **D7. Ledger realism in fixtures.** The criterion-3 test seeds `current_state` values consistent with a network at the human gate (`awaiting_approval`/`built`) even though the exercised scripts do not read them, so the fixture does not teach a wrong state shape.

## Read-first paths

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — frontmatter `entry_phases`, `## Entry` prose, phase list.
- `.claude/hooks/infrastructure/phase-actor.ts` — `resolveBlueprintEntryIndex`, `ENTRY_PHASE_NOT_DECLARED`.
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `enterBlueprintChecked`, `setCheckpointGate`, `armManualCheckpointGateForPhase` (manual phases arm on entry).
- `.claude/workflow/scripts/enter-blueprint.ts` — `--bind`/`--at` CLI flags.
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — `runPhotoGate`, `buildPhotosDoc`, reply handling, `CliArgs.reply`.
- `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` + `fixture-ctx.ts` — `runPhotoGate`/`PhotoGateHalt` imports, `restrictAffected`, `bodyHash`, `photosDoc`, `webpVp8Bytes`/`jpegBytes`, `renderSites` from `scripts/render-sites` (`dev_source: true`).
- `.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts` + `v2-resume.test.ts` — hermetic `TAMDOMA_TEST_SPEC_ROOT` harness, `satelliteConfigFixture` (`.claude/hooks/tests/harness/satellite-config-fixture.ts`), `writeActiveWorkspaceState`, spawned `enter-blueprint.ts` env (`CLAUDE_PROJECT_DIR` = repo root).
- `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/{before,before.json}` — planted "to review" network (4-page site-1, `_content-manifest.yaml`, `08-review/`); `satellite-write/seed/control` config+ledger; `satellite-write/recording/handoffs/round-1/content-summit-notes-2026-q4-r1-b1.json` writer handoff; `satellite-write/recording/verify/gate-handoff.json` verify handoff (`{{CONSUMER_ROOT}}` rewrite).
- `.claude/skills/write-satellite-content/scripts/{assemble-page,finalize-network,verify-network}.ts`, `.claude/skills/write-review-copy/scripts/check-review-edit.ts`, `.claude/skills/write-review-copy/subroutines/lanes/satellite.md` — the rerun path the test drives.
- `.claude/hooks/validation/validate-handoff-schema.ts` — exported `validateHandoffSchema(handoff, invokedSkill)`.
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` — `networkArtifactRoot`, `networkConfigPath`, `networkLedgerPath` (artifact root resolves under `CLAUDE_PROJECT_DIR`, config/ledger under spec root).
- `.claude/workspaces/seo/satellite-network/runbook.md` — Rework section site.

## Interfaces

- `runPhotoGate(input: { network_id, site_ids?, reply?: 'done' | 'skip' | 'keep', placements?, renderer_upgrade? })` — `reply` union widens with `'keep'`.
- `buildPhotosDoc(plan, entries, validate)` — reused unchanged for keep; already validates schema + U1 entry/target rules and writes `_content_hashes`.
- `enter-blueprint.ts <blueprint> [--bind k=v ...] [--at <phase>]` — unchanged.
- `resolveBlueprintEntryIndex(blueprint, phases, at?)` — unchanged; asserts declared entries.
- `validateHandoffSchema(handoff, 'write-review-copy')` — proves the D3 handoff shape.
- `check-review-edit.ts record|check satellite <networkRoot> <record.json>` — `recordLane` scans `*/04-content/{bodies,pages}`; invariants are body sentinel count + link targets + page title.

## Units

### U1 — blueprint entries + entry tests

**Owns:** `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (frontmatter `entry_phases`, `## Entry` prose); `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (replace `entry_phases` string equality with behavior); `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` (new).
**Shared test resources:** repo blueprint file is read-only; all state writes land under the temp spec root; `satelliteConfigFixture` config/ledger + artifact dir for `fixture-entry-net`.
**Depends on:** nothing.

Behavioral blueprint test (`test-satellite-network-blueprint.ts`): spawn the real `enter-blueprint.ts` CLI under `TAMDOMA_TEST_SPEC_ROOT` (+ minimal config/ledger/artifact so `--bind network_id` verifies) for each phase parsed live from `entry_phases`; expect exit 0; then one undeclared phase (`content-verify`) expects exit 1 with `ENTRY_PHASE_NOT_DECLARED`. Keep the existing manifest-parse assertions; drop the literal `['review-prep']` equality and assert the parsed list is a non-empty subset of declared phase names (the v2-entry-phases test asserts the exact list).

`v2-entry-phases.test.ts` (hermetic, `v2-resume.test.ts` harness):
1. Live blueprint frontmatter `entry_phases` deep-equals `[content-review, network-photo-gate, network-build, review-prep]`; each spawned `enter --bind network_id=fixture-entry-net --at <phase>` exits 0 and writes `phase: <phase>` + correct `current_phase_index` in workspace state.
2. `--at content-verify` exits 1 `ENTRY_PHASE_NOT_DECLARED`.
3. Seed `phase: network-human-gate` state + `setCheckpointGate({blueprint:'satellite-network-v2', phase:'network-human-gate', phaseIndex:11, skill:'dev-render-satellite'})` (in-process, after `setTestSpecRoot`); run `enter --bind network_id --at network-build`; assert `.hook-state.json` has no `checkpoint_gate` and state.md has no `pending_checkpoint` line. Covers brief criterion 2.

### U2 — photo gate `keep`

**Owns:** `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`; `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md`; `.claude/skills/dev-render-satellite/kit/quickref.md`; `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` (appended cases).
**Shared test resources:** the file's `fixture-network-2026-q1` run root; cases reuse the existing done-with-placements setup and `restrictAffected`.
**Depends on:** nothing.

Implementation: in `runPhotoGate` reply handling, `keep` resolves `entries` per site from `existsSync(photosPath)` ? JSON.parse (catch → `[]`) : `[]`, then the existing `buildPhotosDoc(plan, entries, validate)` — validation and `_content_hashes` writes are the `done` path. CLI: `reply?: 'done' | 'skip' | 'keep'`, usage text, header comment, `requestMessage` reply line, and `--placements` with `--reply keep` → usage error (exit 2). Docs: `phases/photo-gate.md` input description + a step covering keep (re-validates existing entries, rewrites hashes, missing/broken photos.json = empty set); `quickref.md` usage string `done|skip|keep` + one clause.

New cases in `photo-gate.test.ts`:
1. `keep` after `done`+placements on site-2, body edited between: `entries` unchanged, `_content_hashes[slug] === bodyHash('site-2', slug)` (post-edit).
2. Same setup: `renderSites(NETWORK_ID, ['site-2'], {dev_source: true})` throws `PHOTO_PLACEMENT_STALE` after the edit and completes after `keep` (observes the real consumer).
3. `keep` on a site whose placed photo file was deleted halts `PHOTO_ENTRY_INVALID`.
4. `keep` with no `photos.json` writes the same empty doc as `skip`.

### U3 — content-review rerun test + runbook

**Owns:** `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts` (new); `.claude/workspaces/seo/satellite-network/runbook.md` (`## Rework` section, after `## State Machine`).
**Shared test resources:** committed fixtures under `.claude/hooks/tests/fixtures/client-voice-spine/` (read-only); consumer root = `mkdtemp` (git init, `write-satellite-batch/SKILL.md` + `_shared/constants/batch-slot-pool.json` copied like `client-voice-spine.test.ts` `makeRepo`).
**Depends on:** nothing (runbook text is fixed by this plan).

`rework-content-review.test.ts` cases:

1. **Handoff shape** (criterion 3a): copy `satellite-write/seed/control` into `<tmp>/.spec/workspaces/seo/satellite-network/summit-notes-2026-q4/` (ledger states set `awaiting_approval`/`built`) and copy the recorded writer handoff `content-summit-notes-2026-q4-r1-b1.json` into `content-handoffs/round-1/`; build the recorded review handoff object (phase `content-review`, route `satellite`, `previous_phase_handoff_path` = `/.spec/workspaces/seo/satellite-network/summit-notes-2026-q4/content-handoffs/round-1/content-summit-notes-2026-q4-r1-b1.json`, `phase_handoff_path` = a written copy of itself, `writer_brief_path` + `writer_brief_section`, `outputs` as recorded) and assert `validateHandoffSchema(handoff, 'write-review-copy').valid === true` under `TAMDOMA_TEST_SPEC_ROOT=<tmp>/.spec`.
2. **Lane rerun** (criterion 3b): consumer root via the `makeRepo` pattern; place `seed/control` (states flipped per D7) + `seed/business`; copy `review/satellite/before/` over the artifact root; `check-review-edit record satellite <networkRoot> before.json` (use fixture `before.json`); rewrite one sentence in `bodies/home.body.md` preserving sentinel count and link targets; `assemble-page briefs/home.json bodies/home.body.md` → expect exit 1 `anchor_judgment_body_mismatch` and that `pages/home.md` is byte-unchanged (no writes before findings pass); set `evidence/home.json` `anchor_judgments_body_sha256` to the final hash the finding reports; `assemble-page` again → `ASSEMBLY_OK`; `check-review-edit check satellite` → no `page_missing`/`title_changed`/`link_sentinel_changed`/`link_targets_changed` findings; `finalize-network summit-notes-2026-q4` → exit 0 (asserts `weave-manifest.json` regenerates and prep-manifest sync succeeds with no new checkpoint records — assert `manifests/` and `phase-handoffs/` stay absent); `verify-network summit-notes-2026-q4 <gate-handoff>` with `recording/verify/gate-handoff.json` rewritten `{{CONSUMER_ROOT}}`→root → exit 0.

Runbook `## Rework` content (fixed here):
- Rework = blueprint entry while a network waits at `network-human-gate`: `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at <phase>` (or `/admin-select-blueprint satellite-network-v2 --at <phase>`, which binds `network_id`); entry clears the gate and the walk passes `network-human-gate` a second time before publish.
- Defect → entry table: copy/body/claim defects → `content-review`; wrong photos or placements, or bodies changed by a content-review rerun whose hashes are stale → `network-photo-gate` (`--reply keep` re-validates existing placements and re-records `_content_hashes`); render/section defects → `network-build` (renderer bug fix rides `run-sites.ts --upgrade <json>` via the phase's `renderer_upgrade_path` input — `{to_version, site_ids[]}`); audit or readiness-evidence defects → `review-prep`.
- A gate the operator stopped (`D`/`STOP`) needs `RESUME` first: the type-RESUME handler clears the stopped gate, then the entry runs.

## Criterion → proof map

### C1 — blueprint + entry behavior

- **Observation:** `test-satellite-network-blueprint.ts` spawns real `enter-blueprint.ts` per declared entry (exit 0) and for an undeclared phase (exit 1 `ENTRY_PHASE_NOT_DECLARED`); `v2-entry-phases.test.ts` asserts the exact list and per-phase state index.
- **Boundary:** real `enter-blueprint.ts` CLI + live blueprint manifest; state under hermetic spec root.
- **Before → after:** `entry_phases` `[review-prep]` → `[content-review, network-photo-gate, network-build, review-prep]`; entry into content-review/network-photo-gate/network-build refused → accepted.
- **Failure caught:** an entry phase renamed or removed from the phase list, or the frontmatter key dropped, fails the resolve case; an undeclared phase silently resolving fails the refusal case.
- **Command:** `bun run test:satellite-network-blueprint` and `bun test ./.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts`. Size: seconds. Rerun trigger: blueprint frontmatter, phase list, or `phase-actor`/`enter-blueprint` changes.

### C2 — gate clear on entry

- **Observation:** `v2-entry-phases.test.ts` case 3 seeds a live `checkpoint_gate` for `network-human-gate`, runs real `enter --at network-build`, reads `.hook-state.json` + `state.md`.
- **Boundary:** `.hook-state.json`/`state.md` written by the same primitives the walk uses.
- **Before → after:** `checkpoint_gate` + `pending_checkpoint` present → absent, `phase: network-build`.
- **Failure caught:** entry leaving the gate armed would block or mis-gate the whole rework walk.
- **Command:** same file as C1. Size: seconds. Rerun trigger: `enterBlueprintChecked` or checkpoint-sync changes.

### C3 — content-review predecessor handoff + rerun

- **Observation:** `rework-content-review.test.ts` case 1 runs the real `validateHandoffSchema` on the operator-written handoff; case 2 drives real `assemble-page`/`finalize-network`/`verify-network` on the planted built network.
- **Boundary:** schema validator used by pretool dispatch; the exact CLIs the lane runs.
- **Before → after:** before, `assemble` exits 1 `anchor_judgment_body_mismatch` writing nothing; after evidence refresh, `ASSEMBLY_OK`, finalize rewrites `weave-manifest.json`, verify exits 0 — no checkpoint records anywhere.
- **Failure caught:** any lane step hard-coding "finalize ran once" state (manifest records, missing directories, hash drift) fails a named step.
- **Command:** `bun test ./.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts`. Size: minutes (four assembles + finalize + verify). Rerun trigger: assemble/finalize/verify or write-review-copy contract changes; replays committed fixtures only, no recording.
- **Note:** characterization test — expected green before product change (the behavior already exists); it pins criterion 3 against regressions.

### C4 — `keep` reply

- **Observation:** `photo-gate.test.ts` keep cases assert doc state and exercise `renderSites` `dev_source` across the stale→repaired boundary.
- **Boundary:** `runPhotoGate` + `renderSites` (`site-dist.loadPhotos` `PHOTO_PLACEMENT_STALE`) on the fixture run root.
- **Before → after:** edited body leaves `_content_hashes` stale (render halts `PHOTO_PLACEMENT_STALE`); `keep` rewrites hashes (render completes), entries identical.
- **Failure caught:** a keep that copies the doc without re-recording hashes, or drops validation, fails the render or the invalid-entry case.
- **Command:** `bun test ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts`. Size: minutes (fixture build shared with existing cases; keep cases reuse built sites). Rerun trigger: photo-gate or site-dist photo path changes.

### C5 — runbook

- **Observation:** grep checks on `runbook.md`: `## Rework` exists; names `content-review`, `network-photo-gate`, `network-build`, `review-prep`, `RESUME`, `--upgrade`; blueprint `## Entry` text names `--at`.
- **Boundary:** doc text an operator reads at the gate.
- **Before → after:** no Rework section → section present; blueprint prose `[review-prep]` only → declares all four.
- **Failure caught:** an entry phase added without runbook coverage, or stale command text.
- **Command:** `grep -n '^## Rework' .claude/workspaces/seo/satellite-network/runbook.md` plus `grep -n 'RESUME\|--upgrade\|network-photo-gate' …` and `grep -n 'entry_phases\|--at' .claude/workspaces/seo/blueprints/satellite-network-v2.md`. Size: seconds. Rerun trigger: runbook/blueprint edits.

### Leaf verification (existing runners)

- `bun run test:satellite-network` — runs all three satellite-network test files incl. the two new ones.
- `bun run test:render-satellite` — photo-gate suite.
- `bun run test:satellite-network-blueprint` — the behavioral entry test.
- `bun run hooks:typecheck` — `CliArgs.reply`/`PhotoGateInput` widening must typecheck (test cast removed once union widens).

## Doc checklist

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — frontmatter + `## Entry` prose (U1).
- `.claude/workspaces/seo/satellite-network/runbook.md` — new `## Rework` section (U3).
- `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — `reply` input description + keep step (U2).
- `.claude/skills/dev-render-satellite/kit/quickref.md` — usage line `done|skip|keep` (U2).
- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` — header comment + usage text (U2).
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — header comment updated where it names the entry list (U1).
- No other agent or human doc affected. `admin-select-blueprint` already documents `--at`; `admin-satellite-resume` unchanged (RESUME is the operator word, not the resume skill).

## Waves

- **Wave 1 (3 units, disjoint paths, no ordering):** U1, U2, U3.

All units are independent: no shared files, no shared test resources beyond read-only committed fixtures, no prerequisite ordering.

## Planned tests to write before implementation

1. `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` (new) — red: `entry_phases` is `[review-prep]` today.
2. `.claude/workspaces/seo/satellite-network/test/rework-content-review.test.ts` (new) — green characterization (no product change for criterion 3); recorded as such.
3. `.claude/skills/dev-render-satellite/test/photo-gate.test.ts` keep cases (append) — red: `keep` is not a valid reply.
4. `.claude/workflow/scripts/test-satellite-network-blueprint.ts` behavioral entry test (edit in place) — red for the three new entries.

## Red-run log

Tests committed on the leaf branch before product code (85daff729).

- `check v2-entry-phases: 1` — `implementation/check-v2-entry-phases-1792613045055-1074182.log`. Red as intended: exact-list assert fails (`[review-prep]`), gate-clear case fails `ENTRY_PHASE_NOT_DECLARED` for `network-build`. Undeclared refusal and the single declared entry already pass.
- `check photo-gate-keep: 1` — `implementation/check-photo-gate-keep-1792613073668-1076178.log`. Red as intended: `keep` is silently treated as `skip` today, so placements are erased (entries `[]`, hashes `{}`); the stale-render boundary case also fails on the same erasure. The no-photos.json case passes trivially.
- `check rework-content-review: 0` — `implementation/check-rework-content-review-1792613047500-1074308.log`. Green characterization: handoff validates, assemble blocks `anchor_judgment_body_mismatch` with no page write, converges to `ASSEMBLY_OK` after evidence refresh, finalize and verify exit 0.
- `check blueprint-entry-behavior: 0` — `implementation/check-blueprint-entry-behavior-1792613047981-1074497.log`. Green today against the single declared entry; verified behaviorally sensitive by flipping the blueprint list once during the pass (all four resolved).
