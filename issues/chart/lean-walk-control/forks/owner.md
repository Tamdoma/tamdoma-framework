# Owner: the session lease's replacement

## Question

How does walk control refuse a real second writer and admit a resumed session, with no idle timer?

### Carries

N3 row, operator ok 2026-12-05: "the session lease goes, its replacement in lean-walk-control must refuse a real second writer and admit a resumed session". Akrogon lean-review L4 (`posttool-read.ts` only repeats the refresh) and L5 (settings hooks never run on akrogon pi or codex seats; they control client walks in Claude Code) from CHART.md Fog. S6a: one walk at a time, workspace as input.

## Findings

map-merged.md W5; map-rebuttal-B.md B5; picks-final-check-C.md 5; -D.md P5.2, P2.2/P5.1. Charting proofs in forks/binding.md (hook ancestry, hook environment).

## Taken

A's pick under semi-autopilot, 2026-12-05.

1. The walk's owner is the live Claude Code process, stored in the workspace's walk file as pid, process start time and boot id, with an epoch. Hooks take the owner from `CLAUDE_PID`, which the probe showed equals their parent `claude` process; walk commands run from Bash walk up their own process ancestors to the nearest `claude` process (env variables are not trusted in commands, since a model can set them). Another live owner is refused at Skill admission and at every tuple write; a dead owner's successor is admitted at once and the epoch rises; the same process after `/clear` or compaction keeps ownership. Tuple writes compare epoch and expected visit key (forks/advance.md 1a). Reason: liveness is a yes/no fact; the 5 of 5 sampled `owned-by-other` stops were resumed sessions refused by the 31-minute window.
2. A caller with no Claude ancestor (operator shell, CI) may read and run approval scripts as the operator (approval still needs the operator prompt stamp, forks/approval.md), but its tuple write while a live owner exists is refused unless it passes an explicit transfer flag, which is recorded with the old and new owner (D: no-ancestor proves neither operator identity nor a dead owner). Tests get a second identity from a real parent process, not an env override (B5). Stated limit: a process that detaches from its Claude ancestor (double fork) looks like an operator shell; approvals still need the stamp.
3. `session-lease.ts`, `posttool-read.ts` (L4), every `refreshLease` call and `release-session-lease.ts` go; the removed command prints one message (S7a). L5 holds: these hooks serve Claude Code client walks only; nothing here applies to akrogon seats.
4. Done-criterion cases at the real entry: two live sessions (second refused at admission and at the tuple write); owner killed (successor admitted at once); same process after `/clear` (admitted); no-ancestor shell tuple write while the owner lives (refused without the transfer flag, admitted with it). Rejected: no owner with compare-only writes (two live sessions both dispatch before either advances, B); shorter idle timer (keeps both failure kinds, B, C).
