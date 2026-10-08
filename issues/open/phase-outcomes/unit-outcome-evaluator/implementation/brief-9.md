# Brief 9: phase-close test seeds evaluator outcomes (F7 merge fix)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u9`

## 1. Goal

Fix merge-check failure in `test:satellite-content` (plan D1/D2): `phase-close.test.ts` expects file presence to complete units, contradicting the binding design rule "Output-file presence alone never makes a unit complete" (brief What). Update the test to seed real evaluator outcomes while keeping the close behavior it guards.

Failing output (merge-evidence/verify.log, reproduces locally):

```text
Expected to contain: "2 complete"
Received: "2 pending"
at phase-close.test.ts:401
(fail) content-writing closes through the parallelizable branch with the manifest [62.73ms]
```

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/phase-close.test.ts` passes 4/0, with `after.stdout` containing `2 complete` after seeding.
2. The test still proves the manifest is sync-shaped (real `sync` flips pending to complete) and the `content-writing -> content-verify` close still uses the manifest ref.
3. Outcomes are seeded through real `evaluateAttempt(handoff, log)`, not by hand-writing `unit-outcomes.json`.
4. No production file changes; only the test file.
5. The commit carries a `Test-Change:` trailer citing the design file-presence rule.

## 3. Read-first list

- `.claude/skills/write-satellite-content/test/phase-close.test.ts` — failing test, `writeContentManifest`, `writeUnitFiles`, `runSync`.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt` signature; `unitPathOf` shows `output_dir: ''` means manifest-dir-relative.
- `.claude/hooks/tests/batch-lane-fixtures.test.ts` `seedComplete` — copy this seeding pattern.
- `.claude/skills/_shared/scripts/batch-lane.ts` `sync` — sources status from `unitStatus`, never files.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/write-satellite-content/test/phase-close.test.ts` only.

Chunks that must land first: none. Shared test resource: none (this test uses its own TEMP_ROOT).

Needed interface (landed, do not change):

```ts
evaluateAttempt(handoffPath: string, logPath: string | null): UnitOutcome[]
```

Load via untyped require like `batch-lane-fixtures.test.ts`:

```ts
const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes');
```

Handoff shape: `{ $schema: 'handoff-v1', id, mode: 'blueprint', skill: 'write-batch', inputs: { manifest_path: manifestAbs }, outputs: { log_path }, work: { batchId: 'b1', items: [{ unit_id, path: artifactAbs }] } }`. Skill `write-batch` keeps the ordinary kind (no `review_only` on the manifest units). Log shape: frontmatter `skill`, `result: DONE`, `coverage: complete`, `units: [{ unit_id, result: done, outputs: [artifactAbs], findings: [] }]`.

## 5. Do-not, reasons and exceptions

- Do not edit production code (`unit-outcomes.ts`, `batch-lane.ts`, `advance-phase.ts`) — the evaluator is correct and the test expectation is stale.
- Do not hand-write `unit-outcomes.json` — the proof must run the real chain with revision binding.
- Do not weaken close assertions (`content-writing -> content-verify`, phase check) — close behavior is the test purpose.
- Do not change other test files — repairs are grouped by disjoint paths.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons restated: production stays untouched because the design rule is binding; real seeding is required because sync checks revision-bound records; close assertions stay because they guard the parallelizable branch; scope stays single-file because the sibling repair owns its own path. Exceptions are only a revised brief from A.

## 6. Ordered steps

1. `bun install` in the worktree (setup).
2. Reproduce red: `bun test ./.claude/skills/write-satellite-content/test/phase-close.test.ts` shows 1 fail at line 401 (criterion 1).
3. Add a `seedComplete` helper to `phase-close.test.ts` (copy the batch-lane-fixtures pattern, adapt manifestDir and artifact paths) and call it for both units after `writeUnitFiles` and before the second `runSync` (criteria 1-3).
4. Green: rerun the same test file, expect 4 pass (criteria 1-2).
5. Deliberate-break proof: temporarily remove one `seedComplete` call, confirm that unit stays pending, then revert (criterion 3).

Advisory size: 1 file, under 12 turns.

## 7. Commands

`cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/unit-outcome-evaluator-u9 && AKROGON_BASE=4a9e87cbfa63d8af84c7ab6f2b00cc9966714a57 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

(`test_changed` resolved per config; also run the targeted `bun test ./.claude/skills/write-satellite-content/test/phase-close.test.ts` from section 6.)

## 8. Done-when, evidence and report

Green `phase-close.test.ts` (4 pass) plus green `test_changed`; one commit on the detached worktree ending with the `Test-Change:` trailer below; report filled.

Commit message must end with:

```text
Test-Change: .claude/skills/write-satellite-content/test/phase-close.test.ts file-presence seeds replaced by evaluator-recorded outcomes (design: output-file presence alone never makes a unit complete)
```

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
