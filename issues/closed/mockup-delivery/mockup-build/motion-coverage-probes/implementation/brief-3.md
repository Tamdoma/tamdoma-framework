# Brief 3 — U3: recorded judgment run + replay test (criterion 10)

## 1. Goal

Motion-coverage-probes criterion 10: one real recorded judgment run each on a known-acceptable page and a known-unacceptable page (a required item never reachable), a Sonnet 5.5 forked child judging the `motion-probe-v1` record, and a pure replay test under `.claude/hooks/tests/` replayed by `bun run hooks:selftest` (decision D9).

## 2. Acceptance criteria

1. `record.ts` runs two real `launchSkillSession` sessions (model `claude-sonnet-5-5`, `effort medium`, `skipPermissions: false`, cwd = a lane-dedicated trusted consumer `.temp/proof-34b/consumer-motion-judge` copied from `.temp/proof-34b/consumer` + `acceptConsumerTrust`, per `record-build-verify.ts`), each dispatching a temporary probe skill that reads one `motion-probe-v1` record and writes `verdict.json` `{verdict: "acceptable"|"unacceptable", reasons: [...]}`.
2. The acceptable fixture record (all required items `visible`, controls `effect:true`, both load blocks clean) is judged `acceptable`; the unacceptable record (one required item `not_visible` in every reachable state) is judged `unacceptable`. Both recorded to `recordings/acceptable/` and `recordings/unacceptable/`.
3. Each recording dir holds `session.json`, `child-transcript.jsonl` (copied verbatim from the agent transcript path), `handoff.json`/prompt record, `meta.json` (model, child model, argv = capture command, `captured_at`, `leaf_revision`, consumer path), `verdict.json`, and a `README.md` describing recapture.
4. `.claude/hooks/tests/motion-probe-judgment.test.ts` replays both recordings without spawning `claude`: asserts verdict values, meta fields (model, source revision present), transcript has ≥1 assistant entry, and `checkChildTier`-style model/effort match (`claude-sonnet-5-5`, `medium`) on each.
5. `bun test ./.claude/hooks/tests/motion-probe-judgment.test.ts` passes; `bun .claude/hooks/scripts/generate-checksums.ts` is run after the test + `record.ts` are final and the regenerated `.claude/hooks/checksums.json` is in the same commit.

## 3. Read-first list

- `plan.md` D9 + Implementation notes; `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSession`, `buildArgv`, `checkChildTier`, `acceptConsumerTrust` lives in `lib/satellite-replay-consumer.ts`.
- `.claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts` — THE pattern to copy: trusted-consumer copy, `.claude` rsync, lease/state clearing, lane dirs, recordings layout, `meta.json` fields.
- `.claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/` — target layout: `meta.json`, `session.json`, `handoff.json`, `child-transcript.jsonl`, `worker.log.md`.
- `.claude/hooks/tests/gate-route-binding-replay.test.ts` — replay test pattern (transcript jsonl read, assertions, no spawn).
- `.claude/hooks/tests/fixtures/composition-spine/recordings/README.md` — recapture doc style.
- The `motion-probe-v1` record shape ships with U2 on this branch — read the merged `kit/scripts/lib/motion-probe.mjs` in your worktree HEAD before writing fixture records; your two fixture records are hand-written JSON matching that schema (small, readable).

## 4. Change list and needed interfaces

- New `.claude/hooks/tests/fixtures/motion-probe-judgment/`:
  - `records/acceptable-record.json`, `records/unacceptable-record.json` — hand-written `motion-probe-v1` records naming a fixture artifact path + a real-looking sha256.
  - `skill/proof-motion-judge/SKILL.md` — a temporary-style probe skill (copied into the consumer's `.claude/skills/` by the driver): `context: fork`, `argument-kind: positional` (or required arg path), instructions to Read the record path given in args, judge it, Write `verdict.json` to the path in args, reply only the verdict word.
  - `scripts/record.ts` — builds the lane consumer, syncs this worktree's `.claude/` in, stages the fixture records + skill, launches both sessions via `launchSkillSession`, copies child transcripts + session.json + verdict into `recordings/<name>/`, writes `meta.json` + `README.md`.
  - `recordings/acceptable/`, `recordings/unacceptable/` — committed outputs.
- `.claude/hooks/tests/motion-probe-judgment.test.ts` — replay test (bun:test), pattern from `gate-route-binding-replay.test.ts`.
- `.claude/hooks/checksums.json` — regenerated (`generate-checksums.ts`) after the test file and `record.ts` are final; include in the same commit as those files.

No changes to `session-trace.ts` — reuse it. `launchSkillSession` returns `SessionRecord`; `record.child_transcript_path` is the file to copy into the recording dir.

## 5. Do-not, reasons and exceptions

- Do not hand-patch recordings — recapture via `record.ts` if a run is bad.
- Do not touch `.claude/skills/` or `kit/` files — U2 owns them; the probe record schema is fixed input, not yours to change.
- Do not add the skill permanently to the repo — `proof-motion-judge` lives under the fixture dir and is rsync'd into the consumer lane only.
- Do not spawn `claude` inside the replay test — pure file assertions only.
- Do not widen: no multi-model matrix, no third page.
- Mismatch path: if U2's record shape can't carry what a verdict needs, return a mismatch naming the missing field — do not invent a second record format.

## 6. Ordered steps

1. Read the landed `motion-probe.mjs` record shape; write the two fixture records.
2. Write the probe skill + `record.ts`; run it once end-to-end (this spawns real `claude` — two sessions, each bounded by session-trace timeout). If `claude` is not on PATH or the trusted consumer is missing, return immediately as a blocked mismatch with the exact error — do not mock the run.
3. Write `motion-probe-judgment.test.ts`; run it.
4. Regenerate checksums in the same final commit.

Advisory: ~8 files, under 50 turns (two live sessions dominate wall time).

## 7. Commands

`bun install` first. `bun test ./.claude/hooks/tests/motion-probe-judgment.test.ts`, `bun .claude/hooks/scripts/generate-checksums.ts`, then `bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=<the lane HEAD after U2 lands — supplied at spawn>`.

## 8. Done-when, evidence and report

Both recordings committed, replay test green, checksums regenerated, `record.ts` rerunnable. Commits touching `fixtures/` paths or the new `.test.ts` carry `Test-Change:` trailers (the test is new — trailer cites "new file, no existing expectation changed").

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
