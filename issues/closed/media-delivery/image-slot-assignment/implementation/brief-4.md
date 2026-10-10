# Sub-brief U4 — stage-3 recordings + media spine wiring

## 1. Goal

Implement plan D8+D9: commit the capture script, fixture compositions, and two real `claude -p` recordings (one audit run reporting all three criterion-8 gaps, one compose-batch repair run filling a slot from the assignment handoff), then wire the real stage 3 into `media-intake-spine.test.ts` and delete its stand-in.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/fixtures/image-slot-assignment/` holds: the criterion-8 fixture pack (a compositions dir whose audit must report all three gaps: a singular suggestion-only `image` slot, an empty plural `images: []` slot, and a template entity whose slot has no manifest entry), `scripts/capture.ts`, and `recordings/{audit,repair}/` outputs.
2. `capture.ts` follows `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` verbatim in shape: rsyncs the lane `.claude` into a trusted consumer, `acceptConsumerTrust`, `launchSkillSession` with `model: 'claude-sonnet-5-5'`, `effort` matching the dispatched skill's pin, `skipPermissions: false`, `allowedTools: ['Skill']`, `TAMDOMA_CAPTURE_HOOK_STDIN: '1'`, `STRIPPED_ENV` includes `ANTHROPIC_API_KEY`. Use consumer dir `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-image-slot` (lane-suffixed; the shared `consumer` is raced — see the comment in composition-spine/capture.ts).
3. Each recording dir keeps `recordings.json` (or the composition-spine `session.json`/`handoff.json`/`output/` shape — copy that format) with model, date, source revision and the capture command; recordings are never hand-patched.
4. The audit recording: one real `Skill`-dispatched composition slot audit on the criterion-8 fixture whose `findings.json` reports all three gaps and whose `repairs.json` `missing_slots` units each carry `assignment_manifest_path`.
5. The repair recording: one real `Skill`-dispatched `design-compose-batch` repair run that reads `assignment_manifest_path` and fills the slot with an assigned identity (`images[]` entry carrying the manifest's `media_path`/`source_identity`).
6. `media-intake-spine.test.ts` replaces the stage-3 stand-in: stage-3a replays both recordings through the real checker (assert the recorded `findings.json` gap list replays through `checkImageSlots`/`check` CLI to the same three codes; assert `assignment_manifest_path` on repair units; assert the repair output holds the assigned identity); stage-3b runs `assign` + `check` real on fixture compositions + pool map. `STANDINS` loses the stage-3 entry; `stage-3-assignment.standin.json` is deleted.
7. Before launch the capture deletes the replay test file and `fixtures/image-slot-assignment/` from the synced consumer and scans the child transcript for test-file reads (lesson 2026-10-08: `capture-child-reads-replay-test`).

## 3. Read-first

- `.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts` — copy this structure exactly
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `SessionRecord`, `checkChildTier`, transcript helpers
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `acceptConsumerTrust`
- `.claude/hooks/tests/media-intake-spine.test.ts` + `fixtures/media-intake/` — spine test shape and the stand-in being deleted
- `.claude/hooks/tests/family-membership-spine.test.ts` — real-CLI-in-spine precedent (stage 4)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` — the subroutine being recorded; note Step 0 inputs the handoff must supply
- `.claude/skills/design-compose-batch/SKILL.md` — repair reads the recording exercises
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `assign`/`check` CLI
- `.claude/hooks/tests/fixtures/composition-spine/recordings/` — recording file layout to copy
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

**Owned paths:** `.claude/hooks/tests/media-intake-spine.test.ts`, `.claude/hooks/tests/fixtures/media-intake/stage-3-assignment.standin.json` (delete), everything under `.claude/hooks/tests/fixtures/image-slot-assignment/` (new).

- The audit dispatch needs a `handoff-v1` JSON whose `phase` is `composition-maps-impeccable-audit` and whose `inputs.phase_handoff_path` resolves to a `composition-maps-finalize` handoff carrying `output_path` (compositions dir) and `component_map`/`component_library_path` — build both JSONs under the fixture pack and seed them into the consumer's `.spec/` output tree (mirroring how composition-spine capture seeds inputs — read its full body).
- The repair dispatch needs a `design-compose-batch` handoff whose `work.items[]` is a `missing_slots` repair unit carrying `path`, `spec_path`, `content_files`, `component_map_path`, `tokens_path`, `wireframe_path`, `assignment_manifest_path`.
- Fixture compositions need a plausible component map (`_component-map.json`) and `manifest.yaml` so unit derivation maps findings; keep it minimal (one component id per fixture section).
- Spine replay runs the real `check` CLI (Bun.spawnSync on `image-slot-assignment.ts`) against the recorded fixture inputs, not the recorded outputs — same mechanism, asserted against the recorded `findings.json`.
- `AKROGON_BASE` is not needed for capture; the changed-tests command is below.

## 5. Do-not

- Do not record with `--dangerously-skip-permissions`; `skipPermissions: false` is contract. Exception: none.
- Do not hand-edit or regenerate recordings after capture; a stale recording is re-captured through the script. Exception: none.
- Do not touch stand-ins for stages 2 or 4-6 — other leaves own them. Exception: none.
- Do not delete replay fixtures from the lane — only from the consumer before capture. Exception: none.
- Do not commit anything outside owned paths (no `.temp/`, no consumer output). Exception: none.
- Restated: return a mismatch with evidence instead of widening scope; only a revised brief from A authorizes an exception.

## 6. Ordered steps

1. Read `capture.ts` and `media-intake-spine.test.ts` fully; read `session-trace.ts` launch + transcript helpers.
2. Build the fixture pack: `fixtures/image-slot-assignment/compositions/{custom,templates}/`, minimal `manifest.yaml`, `_component-map.json`, writer manifest + secondary, photo-map fixture (or reuse `fixtures/media-intake` pool output shape — a hand-written minimal `PhotoMap` JSON is fine for the check CLI).
3. Write `capture.ts` (one `--stage audit|repair` flag or two subcommands); build consumer, sync, delete test+fixtures in consumer, launch, collect recordings into the fixture tree.
4. Run `bun .claude/hooks/tests/fixtures/image-slot-assignment/scripts/capture.ts audit` then `... repair`; verify `findings.json`/`repairs.json` and the repaired composition output land in the recordings.
5. Extend `media-intake-spine.test.ts` stage 3 and delete the stand-in file + STANDINS entry.
6. Run the targeted test and the changed-tests command; paste output.

## 7. Commands

`AKROGON_BASE=9722632da1f732838e7a627376ec23a97ad38ad5` — `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

Plus targeted: `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts` (watch for the zombie-stall lesson: if a `--isolate` run hangs, check `ps` for a `Z`-state bun child before blaming the test).

## 8. Done-when, evidence, report

Both recordings committed with provenance, spine test passes with real stage 3, stand-in deleted, changed tests clean.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
