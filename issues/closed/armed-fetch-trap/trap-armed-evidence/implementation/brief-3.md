# Sub-brief U3: four runners read trap hits through the armed read

## 1. Goal

Implement plan decisions D4 and D5 of leaf trap-armed-evidence: the four satellite replay
runners read trap hits only through `readTrapHitsArmed` from `satellite-replay-consumer.ts`,
with cadence capture using it only when no stage error was recorded. The planned tests
(already committed in the leaf diff) must pass.

## 2. Numbered acceptance criteria

1. `run-satellite-live-replay.ts` (~line 2144): replace `await readTrapHits(consumer)` with
   `await readTrapHitsArmed(consumer)`; the following hit-count refusal stays unchanged.
2. `run-satellite-update-replay.ts` `stageFinalChecks` (~line 2399): same replacement for
   `await readTrapHits(ctx.consumer)`.
3. `record-homepage-chain.ts` (~line 1153): same replacement for `await readTrapHits(consumer)`.
4. `run-satellite-cadence-capture.ts` `stageFinal` (~line 1108): replace the unconditional
   `await readTrapHits(ctx.consumer)` with:
   - when `state.stage_error === undefined`: `await readTrapHitsArmed(ctx.consumer)` — a
     refusal throws out of `stageFinal` before any receipt is written (do not catch it);
   - otherwise: `await readTrapHits(ctx.consumer)` (verdict hit counting unchanged).
   The single `trapHits` variable feeds everything downstream exactly as today.
5. Import blocks: in each of the four files, `readTrapHits` either disappears from the import
   (live-replay, update-replay, homepage-chain) or stays for the error path (cadence);
   `readTrapHitsArmed` is added. No other line of the runners changes.
6. `bun test ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` green (15 tests:
   12 base + refusal + positive + no-mask).
7. `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts` green — it exercises the
   consumer lib the runners now use (run it as a smoke check on your import changes; U1 owns
   the lib itself).

## 3. Read-first list

- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — `stageFinal` at ~1105 (read it
  fully) and the driver loop at ~1240 for how a throw is recorded
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — the trap read at ~2144 with its
  surrounding comment
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — `stageFinalChecks` at ~2398
- `.claude/workflow/scripts/record-homepage-chain.ts` — the read at ~1153
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — the `readTrapHitsArmed` export
  (U1 lands it before your wave starts)
- `.claude/workflow/scripts/run-satellite-cadence-capture.test.ts` — the three added final-stage
  cases (read them before editing; they are the exact contract)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Files you own (edit nothing else):

- `.claude/workflow/scripts/run-satellite-live-replay.ts`
- `.claude/workflow/scripts/run-satellite-update-replay.ts`
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts`
- `.claude/workflow/scripts/record-homepage-chain.ts`

The interface you consume:

```ts
readTrapHitsArmed(consumer: ReplayConsumer): Promise<{ url: string; at: string }[]>
// throws 'trap-not-armed' when consumer.trap_preload_flag !== '' and the log holds no armed
// line (missing file included); returns [] for an empty-string trap_log_path without refusing
```

Chunks that must land first: U1 (consumer lib) — your wave starts after A has cherry-picked it
onto the lane; the worker worktree is created at a commit that already contains it.
Shared test resource: none.
Worker worktree creation commit: 1fe8336f82ca7b4a47aab5536e06befa95dccdae

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file. A planned test that is wrong or red once your code is
  correct is a mismatch returned to A with evidence. Reason: tests are locked after planning;
  the exception is a revised brief from A.
- Do not change what any runner does with the hits (counts, fail messages, verdict records) —
  only the read itself changes. Reason: update-replay's AC1 evidence text and cadence's verdict
  shape are pinned by their own receipts and other suites.
- Do not catch the armed refusal in cadence's `stageFinal`. Reason: the driver loop's catch is
  what records `final: trap-not-armed: ...` in run-state.json; the planned test asserts exactly
  that recording.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can
  lift a sibling worker's edit. To set work aside, commit it as a WIP commit and, before
  returning, `git reset --soft <creation commit>` and make the unit's single returned commit.
  To check behavior on the base, use a second worktree of the base instead.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop;
  run a slow command once in the foreground with the tool timeout above its expected run time
  and wait on its exit inside your turn. Re-express a harness denial inside the same grant and
  identity (simpler single command, the configured runner, your own read or edit tool), never
  around a secret, `.env` or grant rule; when no permitted formulation answers, return a
  mismatch to A with the denial text verbatim. Name no env file path on a command line; a value
  you need that is not declared is a mismatch, not a formulation to work around. Reason: no
  human answers a seat's command; there is no exception.
- Restated: scope changes and test edits are mismatches returned with evidence; the only
  exception is a revised brief from A. The stash and unattended-command exclusions have no
  exception.

## 6. Ordered steps

1. Read the four trap-read sites and the three planned cadence cases.
2. Edit live-replay, update-replay and homepage-chain (one-line replacements plus imports).
3. Edit cadence's `stageFinal` per criterion 4.
4. Run the two targeted commands from section 7; green is the acceptance evidence.
5. Commit only the four runner files in one commit on the detached HEAD.

Advisory size: 4 files, under 16 turns.

## 7. Commands

Run in the worker worktree through `akrogon run-check`:

- `akrogon run-check --name u3-cadence-test -- bun test ./.claude/workflow/scripts/run-satellite-cadence-capture.test.ts`
- `akrogon run-check --name u3-consumer-smoke -- bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts`

If a dependency error appears, first run
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
in the worker worktree.

## 8. Done-when, evidence and report

Both commands print `0 fail`, cited by their `check <label>: 0 <path>` lines; one commit on the
detached HEAD contains exactly the four runner files; the commit message carries no Test-Change
trailer (you changed no test file). Report with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
