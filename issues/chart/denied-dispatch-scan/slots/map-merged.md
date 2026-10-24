# Merged map: denied-dispatch-scan

Sources: slots/map-A.md, slots/map-B.md, slots/map-C.md, all read 2026-10-21. Tags name the slots that wrote the line.

## Correction from A

The brief line "leaves edit only TypeScript under .claude/hooks, never .js" was A's own wording of the repo rule "always edit `.ts` files, never `.js`" (framework CLAUDE.md, Development Workflow). It is not an operator lock and does not exclude `.claude/settings.json`. B's D4 and C's F2 note read it as a lock; both are re-read below with the settings file in scope.

## Shared facts

- Cost is records x transcript: `reconcileDeniedDispatchesInState` calls `deniedToolUseKind` once per record, each a fresh stream that parses every line until that id's first `tool_result`, so a record with no result reads to EOF (A,B,C). Callers: `pretool-skill.ts` `runAdmission` and the non-framework Skill branch, plus `advance-phase.ts` phase close with no session filter (A,B,C).
- Measured: one full scan about 1 ms/MB (298 ms on a 289 MB local transcript); 46 ids on a synthetic 88 MB file: 714 ms as 46 scans vs 137 ms as one pass; one pass that parses only lines holding a marker: 130 ms on 289 MB (A).
- Records accumulate because completion keeps the record and the 1 h prune exempts current-phase or current-slot blueprint records (A,C).
- Claude Code hooks docs (https://code.claude.com/docs/en/hooks, Timeouts and "Block the action when a hook fails", read 2026-10-21): a timed-out PreToolUse command hook does not block the call; `"onFailure": "block"` makes timeout, crash, bad exit and invalid output block like exit 2; needs v2.1.295+; async hooks cannot block (A,B,C). Local host 2.1.306; repo floor `HOST_VERSION_FLOOR = '2.1.280'` in `effort-guard.ts` (A,C).
- The hook already fails closed on its own errors; only a host-killed timeout lets a Skill call through without a record (A,C).
- The scan runs inside `mutateHookStateStrict`; other hooks wait 5 s for the lock and a lock older than 10 s is treated as stale (B,C).

## F1 Scan shape

- 1a One streamed pass per distinct calling transcript per reconcile: group candidates by `callingTranscriptPath`, keep per-record session match, first matching `tool_result` entry decides (stamped or not), stop a file when all its ids resolve, per-file unreadable answers keep-the-record (A,B,C). Reason: removes the record multiplier for both pretool callers and phase close with no new state. Cost: still one full read per reconcile, linear in transcript size.
- 1b 1a plus a cheap line gate before `JSON.parse`, verified after parse (A,C). A gate on `"toolDenialKind"` alone changes first-result-wins when an id has an earlier unstamped result (A); a gate on `"tool_result"` or the wanted id keeps semantics (A,C). B did not raise a gate.
- 1c Persisted byte offset or cache: rejected, invites stale offsets on truncation, rewrite, resume and state reset (A,B,C).
- 1d Skip completed or claimed records before the scan: rejected, drops the conflict WARN and the `deniedConflicts` phase close uses (A,B,C).
- 1e Lazy reconcile only on contention: rejected, restructures claim path, delays evidence (C).
- Lock placement: keep the scan inside the existing strict mutation; one pass brings hold time far under the 5 s and 10 s thresholds; two-phase scan-then-revalidate adds a race to guard (B,C).

## F2 Silent launch on timeout

- 2a Set `"onFailure": "block"` on the pretool-skill entry in `.claude/settings.json` and raise `HOST_VERSION_FLOOR` to 2.1.295 so no admitted host ignores the field (A; C conditional on the floor decision; B: needs a host probe). Cost: any future crash or overrun blocks Skill calls loudly until fixed.
- 2b Raise the timeout: rejected, moves the threshold and past 10 s risks the stale-lock sweep deleting a live lock (A,B,C).
- 2c In-process deadline: weak, the scan is synchronous so a timer cannot fire mid-scan, and later stages can still cross 8 s (B,C).
- 2d Fix the scan only and accept the fail-open residual (C O4, B "record the limitation").
- Required probe before handoff: on 2.1.306, the same key, location and value, a hook that sleeps past its timeout blocks the Skill call (A,B,C). This launches a model session, so it is a paid proof call.
- Dependency: no code dependency; A and C prefer the scan fix first so a long session is not hard-blocked, B sees none.

## F3 Other whole-transcript reads on the same hook path

- `latestVersionStamp` (`effort-evidence.ts`) reads and parses the whole transcript once per framework admission (400 ms on 289 MB); `findInlineInterval` once per pending inline completion; `sessionTranscriptEnded` only for an unfinished blueprint record (A,C). None multiplies by record count.
- 3a Off route with the residual recorded (A lean, C default). 3b A separate tail-scan leaf for `latestVersionStamp` (C optional).

## F4 Proof form

- Cost criterion names structural work removed: a reconcile over many records sharing one transcript reads that transcript once (A), proven red before and green after; C proposed a timed perf probe against a budget, which the shapes audit refuses as a wall-second cap unless measured before and after on the same host.
- Behavior cases: mixed batch in one reconcile (denied, unstamped, no result yet, conflicted, other session), main plus nested agent transcript, duplicate results with an unstamped first match, unreadable file keeps records (A,B,C).

## Split

- L1 one-pass denied scan in `hook-state-tracking.ts` (A,B,C).
- L2 fail-closed pretool-skill entry plus floor (A,C; B conditional on scope).
- No L3 unless F3 takes 3b.

## Open questions raised

- Kill mechanics of a timed-out hook and whether the state lock is left for the 10 s sweep (C Q1).
- `toolDenialKind` has no documented contract; fixtures are the only contract (B,C).
- What an older host does with an unknown `onFailure` key (A P6, C R3).
