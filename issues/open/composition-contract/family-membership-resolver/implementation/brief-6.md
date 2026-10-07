# Brief 6 (check.fix F4): record the real stage-2 writer run

## 1. Goal

B finding F4: stage 2 of the composition spine must replay output recorded from ONE REAL writer run and one real composer run — the planner/composer must consume the writer's actual output. Today only planner and composer recordings exist; the writer side is hand-written `live/content/`. Record the writer run through `launchSkillSession` on the trusted consumer, feed its output through the planner/composer chain, and update the replay test + recordings.

## 2. Numbered acceptance criteria

1. A real `write-content` run (the writer skill) is launched via `launchSkillSession` (`skipPermissions: false`, consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, launcher model `claude-sonnet-5-5` effort `medium`) producing `manifest.yaml` `units[]` + member markdown for the committed live census family (5+ SERVICE members + decoy custom + secondary + generated 404 or as today).
2. The recorded planner run consumes the writer's produced manifest/content (not a hand-written copy), and the recorded composer consumes the planner's output — the stage-2 recording is the real writer+composer output per design.
3. Recordings committed under `.claude/hooks/tests/fixtures/composition-spine/recordings/` gain a writer recording dir with meta.json (capture argv, source_revision, ISO UTC, `skip_permissions:false`, observed child model/effort, tier result) beside page-planner and design-compose-batch; re-record planner/composer if the writer output changed their inputs.
4. `composition-spine.test.ts` stage-2 stand-in becomes real replay: writer recording artifacts exist, are a real writer manifest `units[]` (unit_type strings, paths), and the planner recording's manifest `members` join keys exist in the recorded writer manifest `unit_id`s.
5. `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` green; `bun run hooks:selftest` green; `bun run hooks:typecheck` green.
6. Report records what was re-recorded vs reused and the live commands.

## 3. Read-first

- `.claude/workflow/scripts/record-composition-spine.ts` (whole file; extend with a stage-0 writer step)
- `.claude/workflow/scripts/lib/session-trace.ts` + `.claude/workflow/scripts/lib/context-acceptance-consumer.ts` (`createAcceptanceConsumer`, `CONSUMER_ROOT`)
- `.claude/skills/write-content/SKILL.md` + `kit/contracts.md` (what handoff a writer fork needs; manifest `units[]` schema :355-380)
- `.claude/hooks/tests/fixtures/composition-spine/live/` (current fixture the consumer is seeded with; the writer run replaces the hand-written `content/`)
- `.claude/hooks/tests/fixtures/composition-spine/recordings/` (meta.json + artifact layout convention)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns:
- `.claude/workflow/scripts/record-composition-spine.ts`
- `.claude/hooks/tests/composition-spine.test.ts`
- `.claude/hooks/tests/fixtures/composition-spine/live/**` (only if the writer's real output changes census shape — prefer keeping census identical so existing recordings stay valid; re-record stages only when inputs actually changed)
- `.claude/hooks/tests/fixtures/composition-spine/recordings/**`
- Do NOT touch `.claude/hooks/checksums.json` — A regenerates it after landing.

Keep the recorder's existing `--resume`/foreign-wipe retry mechanics; add the writer launch as a first stage. Wrap the rebuild+run+capture sequence in `flock /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b.lock` — a sibling leaf (`bash-guard-removal`) rebuilds the same consumer and will wipe your scratch mid-run otherwise.

## 5. Do-not

- Never hand-edit a recorded artifact. Bad run → fix inputs, re-record.
- Do not edit `family-membership.ts`, skill docs, or other test files.
- `claude` only via `launchSkillSession` with `skipPermissions:false` inside the consumer; no `--dangerously-skip-permissions`.
- No `.env` reads or writes; no network credential work.
- Restating: owned paths only; a true block (missing write-content prerequisites that no fixture can supply) returns as a mismatch with evidence, not a fake recording.

## 6. Ordered steps

1. Read the recorder + write-content handoff contract; design the writer launch (smallest real handoff: writer units for the 6 census pages).
2. Add stage-0 writer step to the recorder producing `recordings/write-content/` with meta + artifacts (manifest.yaml + content files it wrote).
3. Re-run the chain inside one flock'd execution: writer → planner consumes writer output → composer consumes planner output. Re-record stages whose inputs changed.
4. Update `composition-spine.test.ts` stage-2 assertion block (replace the labelled stand-in with real replay on the writer recording; keep stages 3,5-12 stand-ins).
5. Run the two test commands; commit (one or two commits; trailer rule: `composition-spine.test.ts` is a test-file-rule path — if you change it, end the commit with `Test-Change: .claude/hooks/tests/composition-spine.test.ts F4 — stage-2 stand-in replaced by real writer-recording replay`).

Advisory: 3-6 files + recordings; up to 150 turns; live runs are slow — stay patient, keep evidence.

## 7. Commands

- `bun install` first.
- `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`
- `bun run hooks:selftest`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

ACs green, recording dirs committed, pasted `checkChildTier`/tier evidence, commit IDs; report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
