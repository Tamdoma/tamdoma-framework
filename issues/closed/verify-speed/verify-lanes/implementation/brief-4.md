# Brief-4: live full verify run and record (U4, wave 3)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verify-lanes-u4` (detached at the leaf HEAD after U1+U2 land; runs alone).

## 1. Goal

Run one continuous `bun run framework:verify` on the final leaf HEAD and deliver the raw log, the per-script ranking, and the C4 record values. Plan decisions: D9 (one continuous run on the final head beside the ~31-minute baseline, no pass/fail ceiling, near-baseline reported as speed not met, never retried for a better number), D10 (red-run rule: leaf-cause failure is recorded for A to fix in that suite, never by re-sequencing; no-cause-in-diff red is recorded with full evidence, not repaired here), D12 (artifacts land under `<leaf>/implementation/` via A).

## 2. Numbered acceptance criteria

- AC1: Dependencies installed in this worktree; the report records the worktree HEAD (`git rev-parse HEAD`) and `bun --version`.
- AC2: Start host load recorded: `uptime` output plus a `pgrep -c -f` harness-process count with the exact pattern recorded.
- AC3: Exactly one `bun run framework:verify` invocation runs to its terminal result with full output captured to `u4-artifacts/full-verify.log` and the exit status kept before any pipeline; no second run for a better number.
- AC4: End host load recorded as in AC2; wall time, each lane's time, and the per-script `Done in` times sorted slowest first are extracted into `u4-artifacts/per-script-times.md`, with the extraction commands recorded verbatim.
- AC5: On a non-zero exit, the return classifies the failure from the log (leaf-cause with the failing script and tail, beside-only suspect with the evidence, or no-cause-in-diff with the diff check shown) and repairs nothing.
- AC6: No commit is made; both artifacts sit untracked under `u4-artifacts/`; the return carries every C4 record value (wall time, lane times, revision, Bun version, exit status, start/end load, baseline comparison).

## 3. Read-first list

- Plan D9/D10/D12 and restart boundaries (copied into sections 1 and 6, not pointed at)
- `package.json` (landed lane bodies, to attribute per-script times to lanes)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the docs index only for a gap in this list.

## 4. Change list and needed interfaces

- Deliverables: untracked `u4-artifacts/full-verify.log` and `u4-artifacts/per-script-times.md` under the worktree. A moves them to `<leaf>/implementation/` after validation.
- Lane attribution: `bun run --parallel` labels each line with its lane script; per-script `Done in` lines carry their script name.
- Owned paths: `u4-artifacts/` only. Shared test resource: machine load (this unit runs alone; nothing else runs during it). Lands first: U1, U2.

## 5. Do-not, reasons and exceptions

- Do not commit anything: the deliverables are leaf artifacts, not branch code. Exception: none.
- Do not edit repo files: the run must measure the landed HEAD as is. Exception: none.
- Do not run anything beside the measured run while it is in flight: extra load corrupts the timing evidence. Exception: read-only polling of the run's own log and process state.
- Do not retry for a better number or restart a completed run: the record is evidence, not a gate. Exception: an interrupted run (killed, crashed, stalled) is reported to A, which decides the restart; on a stall, check `ps` for a Z-state `bun` child before concluding, per the zombie-stall lesson.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.
- Restated: no commits and no edits so the measured HEAD is exact; no side load so the timing is honest; one terminal run so the number is evidence; interruptions come back to A with the cause instead of a silent rerun.

## 6. Ordered steps

1. Install (`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`); record HEAD and Bun version (AC1).
2. Record start load: `uptime` plus the `pgrep -c -f` count with its pattern (AC2).
3. Launch the run in the background (`nohup bun run framework:verify > u4-artifacts/full-verify.log 2>&1 &`, save the pid), then poll until that pid exits; wait on the exit status and treat it as the result, never a quiet log (AC3).
4. Record end load as in step 2; compute wall time from the run boundaries (AC4).
5. Extract lane times and the slowest-first `Done in` ranking into `u4-artifacts/per-script-times.md`; record the extraction commands verbatim (AC4).
6. On non-zero exit, classify per AC5 and repair nothing. Confirm `git status` shows no tracked modification (AC6).

Restart boundary (binding): the run is atomic with no resume. An interrupted run is discarded and only A orders a fresh whole run.

Advisory size: about 2 deliverables and under 8 turns plus the run wait; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup plus the one measured run (the changed-test command is not applicable; no repo file changes):

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
nohup bun run framework:verify > u4-artifacts/full-verify.log 2>&1 & echo $!
```

Then poll the saved pid to its terminal result.

## 8. Done-when, evidence and report

Done when AC1-AC6 hold, both artifacts sit untracked under `u4-artifacts/`, and no commit was made. Return both absolute paths with every C4 value pasted. The report links C4 to the log and ranking and C5 to the beside-only classification.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
