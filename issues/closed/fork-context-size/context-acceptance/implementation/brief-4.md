# Brief 4 (unit U4): spine replay test for delivery recordings

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/context-acceptance-u4`

## 1. Goal

Committed test `.claude/hooks/tests/context-delivery-recordings.test.ts` (plan D2):
replays every recorded host-delivery artifact through the real classifier inside
`bun run hooks:selftest`, proving the live check accepts/refuses what real runs
produced. Recordings are populated later by the run driver; the test fails loudly
until they land.

## 2. Acceptance criteria

1. Reads `.claude/hooks/tests/fixtures/context-delivery/recordings/recordings.json`
   (index produced by `check-context-acceptance.ts --record`). Missing index or an
   empty recordings list fails the test with a message that says recordings must be
   committed by the context-acceptance run — it is not skipped.
2. For each recording `<case>/`: when `transcript.jsonl` exists, calls
   `checkContextDelivery({transcriptPath, agentId})` with the `agentId` from
   `meta.json`; when only `failure.json` exists, asserts the recorded Skill failure
   reason word matches `meta.json.expected_verdict` semantics (skill-failure cases
   carry the host's own failure text, which the test asserts contains the recorded
   reason word). Expected verdict comes from `meta.json.expected_verdict`
   (`ok`, `shell-disabled`, `persisted`, `pages-differ`, `incomplete`, or a
   `skill-failure:<reason>` form); mismatch fails naming case + expected + actual.
3. `meta.json` fields validated: `capture_command` (array), `claude_version`,
   `captured_at` (ISO UTC), `expected_verdict`. A recording missing these fails.
4. Determinism: the test makes no network, no `claude` spawn, no writes outside
   `$TMPDIR`; it is pure replay.
5. Fixtures shipped with the test for review: the test tolerates the recordings dir
   being populated by wave 3 — but to keep `hooks:selftest` green on the lane
   before wave 3 lands, DO NOT add placeholder recordings. Instead the test is
   written and committed in the same commit series; if CI/selftest ordering is a
   concern, note it in the report — A lands this unit in the same wave as the
   recorded fixtures so the tree is never red.
6. Keep existing hand-written tests untouched (`context-delivery.test.ts` stays).

## 3. Read-first

- `issues/open/fork-context-size/context-acceptance/plan.md` (D2) and `design.md` spine table.
- `.claude/hooks/tests/context-delivery.test.ts` — classifier API and transcript shapes.
- `.claude/hooks/infrastructure/context-delivery.ts` — `checkContextDelivery`, `classifyDelivery`, `DELIVERY_REASONS`.
- Any existing fixture-loading test for conventions (e.g. `.claude/hooks/tests/host-version-floor` fixtures users, `batch-lane-fixtures.test.ts`).
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and interfaces

- New: `.claude/hooks/tests/context-delivery-recordings.test.ts`.
- Consumed contract (owned by U3's `--record`): files
  `recordings.json` (`{recordings: [{case, dir, expected_verdict, claude_version, captured_at, capture_command}]}`),
  per-recording `<case>/meta.json` and `transcript.jsonl` or `failure.json`
  (`{failure_text, ...}`). agentId is stored in `meta.json.agent_id`.
- Owned paths: the one test file (fixtures dir arrives via U5's `--record`).

## 5. Do-not

- Do not modify `context-delivery.ts`, `context-delivery.test.ts`, or the run/check
  scripts.
- No hand-written mock recordings under `recordings/` — committed recordings come
  only from real runs (spine rule: re-recorded, never hand-patched).
- Return a mismatch with evidence rather than changing scope.

## 6. Ordered steps

1. Read the classifier and one fixture-loading test.
2. Write the test per criteria 1–4.
3. Prove it runs: temporarily craft a minimal valid recording under `$TMPDIR` copy
   of the fixtures path? No — fixtures path is fixed; instead run
   `bun test .claude/hooks/tests/context-delivery-recordings.test.ts` and confirm
   the ONLY failure is the "recordings must be committed" message; paste output.
   Then also verify a crafted recording (under `$TMPDIR`, pointed via a `--dir`
   env override if you add one — a `RECORDINGS_DIR` env override is allowed and is
   the smallest seam; default stays the committed path) replays green. Paste both.
4. Run the changed-test command; paste results.

Advisory size: 1 file, under ~20 turns.

## 7. Commands

```
AKROGON_BASE=63829b3293997a97649cc8df207fde97d30265df bun run hooks:parity && bun run contracts:verify
```
plus `bun test .claude/hooks/tests/context-delivery-recordings.test.ts`, pasted.

## 8. Done-when, evidence and report

Commit with `test(context-acceptance): replay committed delivery recordings in spine`.
Changed files and reasons / Tests run / Known limitations / Unverified criteria per the template lines.
