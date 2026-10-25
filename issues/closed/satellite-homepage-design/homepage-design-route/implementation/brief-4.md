# Sub-brief 4: replay drivers — live, update, cadence

Worktree: `/home/ivan/.akrogon/worktrees/framework/homepage-design-route-u4`
Plan ref: `plan.md` D3, D10, D13, implementation notes N10. Brief done-criterion 1 (driver half).

## 1. Goal

Teach the three replay drivers the new `network-homepage-design` phase: the live replay runs its full lane (prep script → network-plan session → display-copy/photo-gate detours when prep emits them → per-site design handoffs on slots → record → manifest close), the update replay walks it as a zero-work phase (seeded design manifests → prep emits nothing → `enter-blueprint --at network-build`), and cadence capture's `updateReached` gains the phase name.

## 2. Acceptance criteria

1. `bun run hooks:typecheck` passes (the drivers are typechecked).
2. `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts` passes.
3. `bun test ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts` passes.
4. `bun .claude/workflow/scripts/run-satellite-live-replay.ts --plan` exits 0 and lists `network-homepage-design` between `network-photo-gate` and `network-build` with kind `batch`.
5. `tsc --noEmit` over the three edited files via `bun run skills:typecheck` semantics — covered by criterion 1.

## 3. Read-first list

- `.claude/workflow/scripts/run-satellite-live-replay.ts` — PHASES table (~line 186-201), `runBatchPhase` (~816), `runSessionPhase` (~772), `scriptPhase` in `runReplay` (~1350), the photo-gate→build region (~1570-1630), `skillPrompt` (~538).
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — `driveV2` photo-gate→build region (~1423-1435 and the cycle-2 twin ~1747-1755), `runScript`/`advanceOrdinary`/`advanceChecked` signatures, `paths` fields (`artifactRoot`, `controlRoot`, `handoffDir`), `writeJson`, `seedFixtureNetwork` usage (~1234).
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — `updateReached` array (~line 903).
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `readPinnedTier` (~237), `slotGroupMembers` (~258), `repoRel`, `consumerPaths` fields.
- `.claude/skills/_shared/libraries/homepage-design.ts` — `HOMEPAGE_DESIGN_DIR` and the manifest shape to seed.
- `.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts` and `check-satellite-live-replay.test.ts` — never edit; they pin the receipt shape.
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owned paths: the three driver files only. All edits keep the files' own style (plain functions, `runBun`/`runScript`/`emit`/`markFailed`, no new abstractions).

### run-satellite-live-replay.ts

- `PHASES` gains `{ name: 'network-homepage-design', kind: 'batch', skill: DESIGN_SKILL, describe: 'prep script + one network-plan session + one design-satellite-homepage session per site handoff' }` between `network-photo-gate` and `network-build`. Add `const DESIGN_SKILL = 'design-satellite-homepage'` and `const DESIGN_PREP_SCRIPT = '.claude/skills/design-satellite-homepage/scripts/design-prep.ts'` beside the other script consts.
- In `runReplay`, between the `network-photo-gate` scriptPhase and the network-build two-pass block, add the design lane as one function `runDesignPhase(consumer, paths, networkId, events, sessions)` modeled on the existing machinery:
  1. `emit('network-homepage-design','dispatched','script:network-homepage-design:run1')`; `runBun([DESIGN_PREP_SCRIPT, networkId], consumer.root, 'network-homepage-design prep')`; `emit(...,'completed','script:network-homepage-design:run1')`.
  2. Read `<artifactRoot>/00-network/homepage-design-prep.json` — `{needs_display_copy, needs_photo_gate, design_handoffs, network_plan_handoff, display_copy_handoffs, blocked}` — and `fs.readdirSync('<artifactRoot>/00-network/homepage-design-handoffs')` for the emitted handoffs.
  3. If the handoff dir is empty AND no display-copy/photo-gate detours were emitted, close the phase by running `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build` in the consumer root (use `ENTER_BLUEPRINT` const if present else `'.claude/workflow/scripts/enter-blueprint.ts'`), emit `completed` for the phase, and return (the phase is already at network-build — skip the later `advanceChecked`; also `expectWorkspacePhase`/`readWorkspacePhase` should read `network-build` after enter).
  4. If `network_plan_handoff` is set: run the plan handoff as ONE session via `runSessionPhase`-equivalent mechanics — but `runSessionPhase` waits for workspace phase to equal `advancedTo`, and our phase does NOT auto-advance after a session (it's parallelizable). So dispatch it through the batch machinery instead: treat the network-plan handoff as the first job, then the site handoffs, all under `runBatchPhase`? — No: `runBatchPhase` closes the phase itself via `advanceChecked(... '--manifest', manifestRel, closeTo)` after launching every file in ONE handoff dir. Our lane has three dispatch waves (plan first, then sites; display-copy/photo-gate in between), so reuse it like this:
     - Wave A (when a plan handoff exists): call `runBatchChunk` directly (it's exported) with one `BatchChunkJob` for the plan handoff on a slot from `slotGroupMembers(consumer.root, DESIGN_SKILL)` — actually simpler: write the plan handoff into its own directory? No — `design-prep.ts` emits `network-plan.json` in the same `homepage-design-handoffs/` dir. Dispatch order matters: run the plan handoff through `runBatchChunk` with a one-element `jobs` array, `await` it, then run `design-prep.ts` AGAIN (N1: the second run emits the site handoffs now that directions exist).
     - Detours: for each `needs_display_copy` site handoff under `display-copy-handoffs/`, dispatch it via `runBatchChunk` too (slot group for `write-satellite-content`'s pin — `slotGroupMembers(consumer.root, 'write-satellite-content')`) — wait, its pin is sonnet-5-5/high → 'sonnet' slot group. For `needs_photo_gate` sites run `PHOTO_GATE_SCRIPT --network <id> --sites <ids> --reply skip` via `runBun`.
     - Wave B: site design handoffs via `runBatchPhase(consumer, paths, 'network-homepage-design', DESIGN_SKILL, <artifactRoot>/00-network/homepage-design-handoffs, <networkOut>/00-network/homepage-design-manifest.yaml, 'network-build', events, sessions)` — `runBatchPhase` reads every `.json` in the dir, so emit site handoffs only in the directions-present prep run (plan N2 guarantees the dir holds only site files then).
     - After each settled dispatch in waves A/B and the display-copy detours, run `runBun([RECORD_DESIGN_SCRIPT, '--handoff', <handoffAbs>, '--step', <plan|design|repair|display-copy>, '--site', <id|'-'>, '--revision', <n|'-'>, '--network', networkId], consumer.root, 'record-design-step')` — `record-design-step.ts` is unit 2's script; its arg contract is in plan D9 + implementation notes. Add `const RECORD_DESIGN_SCRIPT = '.claude/skills/design-satellite-homepage/scripts/record-design-step.ts'`.
  - Wrap the lane in try/catch: on error `markFailed('network-homepage-design','batch:network-homepage-design')` then rethrow, mirroring the rendered-review block.
- The `scriptPhase(network-photo-gate, ..., 'network-build')` call at ~1576 advances photo-gate directly to `network-build`: change its `to` arg to `'network-homepage-design'` — wait, `scriptPhase` emits dispatched/completed for photo-gate then `advanceOrdinary(from, to)`; the real phase order after the blueprint lands is photo-gate → homepage-design, so `to` becomes `'network-homepage-design'`. Read the code: `scriptPhase(phaseNamed('network-photo-gate'), [...], 'network-build', 'run1')` → change `'network-build'` to `'network-homepage-design'`.
- `runReplay`'s `scriptPhase` for `network-build` stays `'review-prep'`.

### run-satellite-update-replay.ts

- Between `advanceOrdinary(ctx, 'network-photo-gate', 'network-build')` (~1426) and the `BUILD_SCRIPT` calls: restructure to photo-gate → network-homepage-design → network-build:
  1. `advanceOrdinary(ctx, 'network-photo-gate', 'network-homepage-design')` — wait, `advanceOrdinary` calls the in-process `advancePhase()` which advances the CURRENT phase to its successor; the arg semantics in this file are `advanceOrdinary(ctx, from, to)`? Check the signature at ~445 in live replay: `advanceOrdinary(consumerRoot, from, to)` asserts `parsed.to === to`. Update replay mirrors it. So after photo-gate completes: `advanceOrdinary(ctx, 'network-photo-gate', 'network-homepage-design')`.
  2. Zero-work design phase: BEFORE running prep, seed each config site's `<artifactRoot>/<site>/05-design-system/homepage-design/manifest.json` with `{manifest_version: 1, direction: 'replay design', palette: {}, fonts: [], revision: 1, repairs_used: 0, acceptance: null}` — wait, `parseHomepageDesignManifest` requires `palette` object and `fonts` array; empty object/array parse fine. Then `runScript(ctx, DESIGN_PREP_SCRIPT, [ctx.networkId], 'network-homepage-design prep')` — every site has a manifest → prep emits no handoffs → close with `enter-blueprint --at network-build`: look for an `enterBlueprint`/`ENTER_BLUEPRINT` helper in this file (live replay exports `enterBlueprint(consumerRoot, networkId)`; check whether update replay imports it or writes its own — reuse the same call).
  3. The two `advanceOrdinary(ctx,'network-photo-gate','network-build')` sites (first build ~1426 and the update cycle ~1749) BOTH get this treatment — every place the walk goes photo-gate→build. Add one `runZeroDesignPhase(ctx, paths)` helper and call it in both spots.
- Add `const DESIGN_PREP_SCRIPT` const mirroring the live file.

### run-satellite-cadence-capture.ts

- `updateReached` (~line 903): insert `'network-homepage-design'` between `'network-photo-gate'` and `'network-build'`.

## 5. Do-not

- Do not edit any test file — a red test is a mismatch.
- Do not touch `design-prep.ts`'s contract (unit 2 owns it); call it only through the documented CLI.
- Do not invent a paid path: the update replay never launches a design session — seed manifests only.
- Do not refactor the drivers' shared helpers into new files; edit in place.
- Do not rename/reorder the PHASES entries beyond the one insert.
- Exception: a revised brief from A authorizes changes; otherwise return a mismatch.

Reasons restated: the drivers are proof machinery for the later paid leaf; seeds keep update replays unpaid per plan D13.

## 6. Ordered steps

1. `run-satellite-live-replay.ts`: PHASES row, consts, `to` fix, `runDesignPhase` (criteria 4, 1).
2. `run-satellite-update-replay.ts`: zero-work phase + seed at both photo-gate→build sites.
3. `run-satellite-cadence-capture.ts`: `updateReached` insert.
4. Run the four commands green.

Size: ~3 files, under 40 turns.

## 7. Commands

- `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name live-replay-checker -- bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`
- `akrogon run-check --name batch-phase -- bun test ./.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts`
- `akrogon run-check --name replay-plan -- bun .claude/workflow/scripts/run-satellite-live-replay.ts --plan`

Cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

All criteria green; commit on the worktree's current branch with message `feat(homepage-design-route): replay drivers for the network-homepage-design phase` and report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
