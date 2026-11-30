# Worker brief U3: run-upgrade prove call, wave 2

Worktree: `/home/ivan/.akrogon/worktrees/framework/gate-token-proof-u3` (detached at creation commit `c5ad4158aa`).

## 1. Goal

Implement plan decision D5 (run-upgrade half) of the gate-token-proof leaf: the upgrade runner's prove call passes its gate record path. Wave 1 (U1) has landed: `proveGate` now has the signature `(record, credentials, recordPath, deps?)` and writes the record on success; it is in your worktree already.

## 2. Numbered acceptance criteria

1. `UpgradeDeps.proveGate` type gains `recordPath: string` as the third parameter (after `credentials`, before the optional deps object).
2. In the `run` flow, the call `proveGate(opened.record, credentials, { fetch: ctx.fetchImpl, sleep: ctx.sleep })` passes `ctx.gateRecordPath` as the third argument.
3. The planned test file `.claude/skills/dev-build-emdash/test/upgrade.test.ts` passes fully through the command in section 7. You write and edit NO test: a planned test that is wrong or stays red once your code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` — the file you edit; the `UpgradeDeps` interface is near the top (around line 144), the prove call is in the `run` flow (around line 1377).
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` — the planned tests, your acceptance oracle; read what they expect, change nothing in it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (you touch nothing else):
- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts`

Concrete changes:

a. `UpgradeDeps.proveGate` signature: `(record: GateRecord, credentials: AccessCredentials, recordPath: string, deps?: { fetch?: typeof globalThis.fetch; sleep?: (milliseconds: number) => Promise<void> }) => Promise<GateProof>`.

b. The prove call becomes `record.prove = await proveGate(opened.record, credentials, ctx.gateRecordPath, { fetch: ctx.fetchImpl, sleep: ctx.sleep });` — `ctx.gateRecordPath` is already a field of the run context, no new computation.

That is the whole change: two small edits in one file. Nothing else in `run-upgrade.ts` changes: the upgrade record's `record.prove` write is unchanged, `closeGate` call sites are unchanged.

Prerequisite chunks that must land first: U1 (already in your worktree). A parallel worker U2 edits `launch-core.ts` and `spine.ts` — you touch neither.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The planned tests are A's; a red or wrong one is a mismatch you return with evidence, never a test fix. Reason: tests are locked after planning. Exception: none.
- Do not touch `launch-core.ts`, `spine.ts`, `access-gate.ts` or anything outside `run-upgrade.ts`. Reason: other units own them or they are out of scope. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft c5ad4158aa` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. There is no exception.
- Restated: tests are locked, other units' files are off-limits, no stash, no human-waiting commands, mismatches come back to A with evidence — the only exception to any of these is a revised brief from A.

## 6. Ordered steps

1. Read the `UpgradeDeps` interface and the prove call site in `run-upgrade.ts`; read `upgrade.test.ts`'s proveGate stub usage.
2. Edit `run-upgrade.ts` per section 4 a-b (criteria 1-2).
3. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree first (fresh worktree has no node_modules), then run the section 7 command; all tests pass. A red test after correct code is a mismatch return, not a test edit.
4. Commit your chunk as ONE commit on top of `c5ad4158aa` with message `feat(gate-token-proof): upgrade prove passes its gate record path` and return the commit id. If you made intermediate WIP commits, `git reset --soft c5ad4158aa` first and commit once.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Targeted test command (run inside your worktree, from its root):

```
akrogon run-check --name u3-upgrade -- bun test --isolate --timeout=60000 ./.claude/skills/dev-build-emdash/test/upgrade.test.ts
```

Run it after your edits; all tests must pass. Keep output through that run-check invocation and cite the printed `check u3-upgrade: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

Done when: criteria 1-3 hold, the targeted command is green, and the one commit exists. Report with pasted command results and the `check` line citation; link each criterion to its evidence. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
