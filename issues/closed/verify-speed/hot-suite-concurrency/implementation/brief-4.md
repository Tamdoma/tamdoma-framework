# Brief-4: recorded run + lane comparison (U4, wave 3)

Worktree: the leaf lane itself (A runs the record on the final head; no worker worktree — the run must be on the leaf HEAD with the split if U3 split).

Executed inline by A after delegation failed (see report.md); retained as the wave-3 contract.

## 1. Goal

Produce the C5 evidence: one recorded full `bun run framework:verify` on the leaf head in verify-lanes format, compared lane by lane with verify-lanes run 2. Plan decisions: D10 (reuse U3's decision run iff heads identical and no split; else fresh run — U3 SPLIT, so a fresh run is required), D3 (slowest variant case from the in-lane self-test line).

## 2. Numbered acceptance criteria

- AC1: Fresh full `bun run framework:verify` on the split head with start/end epoch sidecars, exit status sidecar captured immediately after the foreground invocation, host load + agent-proc count at start/end, Bun version + revision recorded.
- AC2: Sorted per-script times table (top-level `Done in` lines parsed to seconds, descending; nested compositions listed separately) in `implementation/per-script-times.md`.
- AC3: Lane-by-lane comparison with verify-lanes run 2 (wall 683 s; fast 162.17 / render 521.11 / variant 503.43 / rest 480.87 / cf-deploy 439.50 / audit 135.67; exit 0) in the report: each lane faster/slower with explanation (U1/U2 effect, split halves, rebase drift).
- AC4: Slowest variant case recorded from the in-lane `self-test ok` line.

## 3. Read-first list

- `../verify-lanes/implementation/report.md` + `per-script-times.md` (format template)
- This leaf's `implementation/decision2-*` (decision run on the unsplit head: the split rationale)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Leaf artifacts only: `implementation/record-*` (log, epochs, status), `implementation/per-script-times.md`, `implementation/report.md` update. No repo code.
- Owned paths: `implementation/`. Shared test resource: none. Lands first: U3 (split head).

## 5. Do-not, reasons and exceptions

- Do not edit repo code: any code change after the record invalidates it. Exception: none.
- Do not reuse the decision run as the record: heads differ (split landed after it). Exception: none.
- Do not launch the run under a tool timeout: background with `setsid` + status sidecar, poll for the sidecar (decision-run-2 attempt 1 was reaped mid-flight). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.
- Restated: the head stays frozen so the record is valid; the record is fresh so it covers the split; the launcher survives tool timeouts so the status is captured; scope changes come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Confirm the lane head is the U3 split commit and the tree is clean (AC1).
2. Launch the record run backgrounded with sidecars; poll for the status sidecar (AC1).
3. Parse lane times + per-script ranking; write `per-script-times.md` (AC2, AC4).
4. Write the lane-by-lane comparison into the report (AC3).
5. Run the section 7 command; no commit (leaf artifacts live in the registered checkout, never on the branch).

Advisory size: about 4 artifacts and under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the lane root with the base exported:

```sh
export AKROGON_BASE=4f8e57992de51dfca6532ed41b09c3e21c4a988a
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

The record run is `bun run framework:verify` (~12 min) launched via `setsid nohup` with epoch/status sidecars; poll for the status file, never sleep-then-read.

## 8. Done-when, evidence and report

Done when AC1-AC4 hold and section 7 is green. No commit. The report links C5 to the record artifacts with pasted lane times and the comparison.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
