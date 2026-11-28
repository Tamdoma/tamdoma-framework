# Worker brief U1: access-gate library, wave 1

Worktree: `/home/ivan/.akrogon/worktrees/framework/gate-token-proof-u1` (detached at creation commit `2e89ae62bf`).

## 1. Goal

Implement plan decisions D1, D2, D3, D4 and the run-access-gate half of D5 of the gate-token-proof leaf, in `dev-cf-workers-deploy` only.

## 2. Numbered acceptance criteria

1. `openGate` passes duration `"8760h"` to `createAccessServiceToken`; every created Access app keeps `session_duration: "24h"` (worker, allow and bypass inputs alike).
2. An authed probe satisfies a `"passed"` expectation only when `check.verdict === "passed"` and `check.status < 400`; anonymous verdicts and expectations are untouched.
3. In `probeExpectations`, the authed probe generated for the allow path exactly equal to `/_emdash/api` requests `/_emdash/api/health`; other allow paths probe themselves; the anonymous manifest/content probes are unchanged.
4. `proveGate` has the signature `proveGate(record, credentials, recordPath, deps?)` and on success, after the probe loop, sets `record.proofs.prove` and writes the record through `writeGateRecord(record, recordPath)` before returning. A halted proof writes nothing.
5. `run-access-gate.ts` `runCheck` passes `recordPath` to `proveGate` and its own `writeGateRecord` call after prove plus the `writeGateRecord` import are deleted (no other use of it in that file).
6. The planned test file `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` passes fully through the command in section 7. You write and edit NO test: a planned test that is wrong or stays red once your code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — the file you edit; read it whole first.
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` — the runner you edit.
- `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` — the planned tests, your acceptance oracle; read what it expects, change nothing in it.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (you touch nothing else):
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts`

Concrete changes in `access-gate.ts`:

a. Add a module constant `TOKEN_DURATION = "8760h"` beside `SESSION_DURATION` and pass it as the duration argument in the `createAccessServiceToken` call inside `openGate`. App inputs keep `SESSION_DURATION` (`"24h"`).

b. In `satisfied`, the final branch becomes `return check.verdict === "passed" && (!check.authed || check.status < 400);` — the `GateProofCheck` type already carries `authed` and `status`, no other change. Do not touch the verdict assignment: a 302 to `*.cloudflareaccess.com` keeps verdict `"gated"` and never satisfies `"passed"` through that verdict already.

c. In `probeExpectations`, in the final `checks.push(...plan.allowPaths.map(...))` for authed probes, the probed path is `path === "/_emdash/api" ? "/_emdash/api/health" : path`. One expression, no restructuring.

d. `proveGate` signature becomes:
```ts
export const proveGate = async (
  record: GateRecord,
  credentials: AccessCredentials,
  recordPath: string,
  deps?: Partial<ProveDeps>,
): Promise<GateProof>
```
At the end, after `record.proofs.prove = proof;` add `await writeGateRecord(record, recordPath);` before `return proof;`. `writeGateRecord` already exists in this file.

In `run-access-gate.ts` `runCheck`: the prove call becomes `await proveGate(record, credentials, recordPath, { fetch: deps?.fetch ?? globalThis.fetch });` and the following `await writeGateRecord(record, recordPath);` line is deleted; remove `writeGateRecord` from the import list of `./libraries/access-gate` (check it has no other use in the file first).

Prerequisite chunks that must land first: none — you are wave 1. U2/U3 (launch-core, run-upgrade) land after you; do not touch them.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The planned tests are A's; a red or wrong one is a mismatch you return with evidence, never a test fix. Reason: tests are locked after planning. Exception: none.
- Do not change the verdict assignment line, the anonymous probe expectations, `FREEZE_ALLOW_PATHS`, the record schema or `openGate`'s write cadence. Reason: they are outside the locked decisions. Exception: none.
- Do not touch `launch-core.ts`, `run-upgrade.ts`, `spine.ts` or any `dev-build-emdash` file. Reason: other units own them. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 2e89ae62bf` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. There is no exception.
- Restated: tests are locked, other units' files are off-limits, no stash, no human-waiting commands, mismatches come back to A with evidence — the only exception to any of these is a revised brief from A.

## 6. Ordered steps

1. Read `access-gate.ts` whole, then `run-access-gate.ts` and the test file's expectations (criteria 1-5).
2. Edit `access-gate.ts` per section 4 a-d (criterion 1, 2, 3, 4).
3. Edit `run-access-gate.ts` per section 4 (criterion 5).
4. Run the section 7 command; every test passes including the previously-red planned cases. A red test after correct code is a mismatch return, not a test edit.
5. Run `bun x tsc --noEmit` is NOT required; instead run the quick typecheck subset only if the targeted test command passes: skip it — A runs the full checks.
6. Commit your chunk as ONE commit on top of `2e89ae62bf` in your worktree with a message `feat(gate-token-proof): token lifetime, probe verdicts, prove record write in access-gate` and return the commit id. If you made intermediate WIP commits, `git reset --soft 2e89ae62bf` first and commit once.

Advisory size: 2 files, under 15 turns.

## 7. Commands

Targeted test command (run inside your worktree, from its root):

```
akrogon run-check --name u1-access-gate -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts
```

Run it after your edits; all 34 tests must pass. Keep output through that run-check invocation and cite the printed `check u1-access-gate: <exit> <path>` line in your report.

## 8. Done-when, evidence and report

Done when: criteria 1-6 hold, the targeted command is green, and the one commit exists. Report with pasted command results and the `check` line citation; link each criterion to its evidence. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
