# Brief 5: live recordings + composition spine test

## 1. Goal

Record the real planner and composer runs (criterion 2, design spine stage 1 + stage 2 re-record) and create the composition spine test with stages 1 and 4 real (criterion 10). This leaf owns spine creation; sibling leaves add their stages later.

## 2. Numbered acceptance criteria

1. A real page-planner run is executed via `launchSkillSession` (`skipPermissions: false`, consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, parent model `claude-sonnet-5-5` with `effort` that produces effort entries) on a fixture family larger than the shape sample (5+ members). The produced manifest's template unit carries complete `members` and `batch-lane.ts fit` accounted for them.
2. A real design-compose-batch run produces `templates/<type>.json` whose `pages[]` lists every member unit_id. Recorded the same way.
3. Both recordings are committed under `.claude/hooks/tests/fixtures/composition-spine/recordings/` with `meta.json` (capture command argv, source revision, ISO UTC date, expected evidence) + the produced artifacts (manifest.yaml, batch assignments, composition JSON) and dispatch/transcript data needed for tier check. Recordings are never hand-patched.
4. `.claude/hooks/tests/composition-spine.test.ts` runs under `bun run hooks:selftest` with: stage 1 = replay assertions on the committed planner recording (manifest `members` complete vs fixture census, `_batch-assignments` carries the family unit, hand-written `content_files` count ≤3 while members ≥5 — proving members ≠ samples); stage 4 = real `family-membership.ts check` run on the committed fixture census + compositions asserting resolved `families.service` == recording's `pages[]` member set; stages 2-3, 5-12 labelled stand-ins (comments + minimal pass assertions on committed fixture presence), each marked with its owner leaf.
5. Child tier check: use `checkChildTier` from `.claude/workflow/scripts/lib/session-trace.ts` on the recorded composer dispatch; it must pass with the child model that actually ran (record the model+effort in meta). If the child's transcript lacks effort entries, rerun with the launcher model `claude-sonnet-5-5` end-to-end so the observed child (Sonnet) writes effort — Haiku is known to fail.
6. The planner prompt drives `Skill: design-create-compositions` (or its batch lane) on the fixture handoff inside the consumer checkout; the composer run is the `design-compose-batch` fork consuming the planner's `_batch-assignments` + manifest, i.e. the planner output is the composer's real input — never a hand-written member list.
7. `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts` green; `bun run hooks:selftest` green.
8. Update `.claude/hooks/checksums.json` with `bun .claude/hooks/scripts/generate-checksums.ts` LAST, after every other write.

## 3. Read-first

- `.claude/workflow/scripts/lib/session-trace.ts` (whole file: `launchSkillSession`, `buildArgv`, `checkChildTier`, `SessionRecord`)
- `.claude/hooks/tests/context-delivery-recordings.test.ts` + `fixtures/context-delivery/recordings/recordings.json` (recording format convention: meta.json + transcript/artifacts)
- `.claude/hooks/tests/fixtures/composition-spine/happy/` (committed fixture: writer-manifest.yaml, compositions/, secondary.txt — reuse as the fixture census; a larger member set may need new fixture files under `composition-spine/live/`)
- `.claude/skills/_shared/scripts/family-membership.ts` (check CLI)
- `.claude/skills/design-create-compositions/SKILL.md` + `subroutines/prep/page-planner.md` (what the planner consumes: handoff inputs, `output_path`)
- `.claude/skills/design-compose-batch/SKILL.md` (handoff contract, `batch.reads.create` incl. `members`)
- `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` (the trusted consumer checkout: inspect its `.claude/`, how `Skill` is invoked, `.temp/hook-capture/` mechanics per session-trace)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owns:
- `.claude/hooks/tests/composition-spine.test.ts`
- `.claude/hooks/tests/fixtures/composition-spine/recordings/**` and any `live/` fixture additions under `composition-spine/`
- `.claude/hooks/checksums.json` (regen last)
- A record script if useful: `.claude/workflow/scripts/record-composition-spine.ts` or keep capture inline in a `bun -e`/script under the same recordings dir's meta `capture_command`. Prefer a committed record script so the capture command is reproducible: put it at `.claude/workflow/scripts/record-composition-spine.ts` and record its argv in meta.json.

Consumer materialization: copy the needed fixture inputs (IA-ish plan inputs, writer manifest, writer markdown, component map, tokens, wireframe stubs — whatever page-planner.md's handoff requires) into the consumer checkout under a scratch path (e.g. `.temp/composition-spine/`). Keep the committed fixture pack the canonical copy.

## 5. Do-not

- Do not hand-edit recorded outputs. If a run produces a bad artifact, fix inputs/instructions and re-record.
- Do not modify `session-trace.ts`, `family-membership.ts`, or skill docs — mismatches return to A.
- Do not put fixture copies under `issues/` or `.env` writes anywhere.
- `claude` runs only inside the consumer checkout via `launchSkillSession`; never `--dangerously-skip-permissions` here (`skipPermissions: false`).
- Do not attempt network-credential work; none is needed.
- Restating: owned paths only; genuine blocks (e.g. `claude` binary absent) return as mismatch/blocker with evidence, not workarounds.

## 6. Ordered steps

1. Inspect consumer checkout + session-trace requirements; write `record-composition-spine.ts` (launch, tier-check, persist recording dirs).
2. Materialize fixture inputs into the consumer; run the planner recording (this is the slow step; rerun on failure with evidence kept in the recording dir's `attempts/` if useful).
3. Run the composer recording consuming stage-1 output; tier-check the child.
4. Write `composition-spine.test.ts` (stages 1+4 real; stand-ins labelled).
5. Run `bun test --isolate` on the file, then `bun run hooks:selftest`.
6. Regenerate checksums; commit.

Advisory size: ~10 files, up to 120 turns (live runs are slow; a single launchSkillSession may take 10-30 min).

## 7. Commands

- `bun install` first.
- Changed-tests: `AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062 bun run hooks:parity && bun run contracts:verify`
- `bun test --isolate ./.claude/hooks/tests/composition-spine.test.ts`
- `bun run hooks:selftest`
- `bun .claude/hooks/scripts/generate-checksums.ts` (last write)

## 8. Done-when, evidence and report

ACs 1-8 green with pasted output (incl. `checkChildTier` result and the composer `pages[]` diff vs census); commit ID; report ends with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
