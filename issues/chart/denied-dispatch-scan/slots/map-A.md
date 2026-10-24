# Opening map: denied-dispatch-scan, slot A

Evidence dates: 2026-10-21. Tier BT = better-than-training (inspected code, primary docs, measured result).

## Live surface facts

E1. Callers of the retire scan (BT, inspected):
- `.claude/hooks/pretool/pretool-skill.ts` `runAdmission`: `reconcileDeniedDispatches(sessionId, {transcriptPath, agentId})` on every framework Skill admission, after `reconcilePendingInline`.
- `.claude/hooks/pretool/pretool-skill.ts` main, non-framework Skill branch: the same call for every non-framework Skill call.
- `.claude/workflow/scripts/advance-phase.ts` phase close: `reconcileDeniedDispatchesInState(state)` with no input, so `sessionId` is null and every record of every session with a `caller_transcript_path` is scanned (no 8 s hook limit there, same N x transcript cost).
- Only `deniedToolUseKind` callers: `reconcileDeniedDispatchesInState` (hook-state-tracking.ts) and the re-export in `hook-state.ts`.

E2. Cost shape (BT, `hook-state-tracking.ts` `reconcileDeniedDispatchesInState`, `deniedToolUseKind`, `transcriptLines`): the loop calls `deniedToolUseKind` once per record with a `tool_use_id`; each call streams the transcript and `JSON.parse`s every line until the first tool_result for that id. An absent or late id reads the whole file. Several records usually share one transcript (`callingTranscriptPath`: the record's `caller_transcript_path`, else the call's own, or a derived agent transcript for nested callers).

E3. Measured (BT, scratchpad, read-only on the largest local transcript `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/773ba851-...jsonl`, 289 MB, 49,250 lines):
- one full `deniedToolUseKind` scan: 298 ms (about 1 ms/MB, consistent with the report's 166 ms on 84 MB);
- `latestVersionStamp` (effort-evidence.ts, host-version floor check, runs once per framework admission): 400 ms; it `readFileSync`s and parses every line;
- one streamed pass that `JSON.parse`s only lines containing `"toolDenialKind"`: 130 ms total, 15 hits (6 automode-blocked, 9 permission-rule). On a synthetic 88 MB file: 46 per-record calls 714 ms vs one pass collecting all 46 ids 137 ms.
- The stamp sits on the outer `user` entry that holds the `tool_result` block (`toolDenialKind`, `sessionId`, `isSidechain: false`), confirmed on a real stamped line.

E4. Other whole-transcript work on the pretool Skill path (BT): `latestVersionStamp` (once per framework admission, constant in record count), `findInlineInterval` once per pending inline completion of the session (`reconcileOneInline`), `sessionTranscriptEnded` (`openDeclaredOutputWindow`, only when an unfinished blueprint record exists for the same handoff, reads the record's caller transcript whole). Only the denied scan multiplies by record count.

E5. Why records accumulate (BT, `hook-state-tracking.ts` `pruneSkillDispatches`, `markDispatchCompleted` area line ~695): completion stamps `completed_at` and keeps the record. Prune retires a record 1 h after `completed_at` (or `opened_at`), but blueprint records whose handoff phase is the current phase or current slot are exempt from the TTL until an advance leaves the phase. A long content phase therefore holds every batch record (46 in the report). Completed records keep `completed_at`, `agent_id`/`task_id`/`claimed_at` as set.

E6. Ordering (BT, `denialConflict`): the conflict check runs after the scan, so a completed or claimed record is still scanned; skipping it before the scan would silently drop the `denied-dispatch-conflict` WARN and the `conflicts` that `advance-phase.ts` uses (`deniedConflicts`). A cheaper order is possible only by deciding that conflict reporting for completed records is not needed, which is a contract change.

E7. Claude Code hook timeout (BT, https://code.claude.com/docs/en/hooks, read 2026-10-21): "On `PreToolUse`, a timed-out `command` ... hook doesn't block the tool call, except for hooks whose failure blocks the action ... To block the call when a `command` or `http` hook times out, set `onFailure: "block"`." `onFailure` "Requires Claude Code v2.1.295 or later"; failure covers can't start, exit other than 0 or 2, timeout, invalid output; with block, a PreToolUse failure blocks like exit 2 and the message says `timed out`. No effect on `async` hooks; async hooks run in the background without blocking and have no enforced timeout, so async cannot gate admission. Matching hooks run in parallel. Local host: `claude --version` 2.1.306. Repo floor `HOST_VERSION_FLOOR = '2.1.280'` (`effort-guard.ts`), below 2.1.295. `.claude/settings.json` has no `onFailure` anywhere; pretool-skill entry: matcher `Skill`, `"timeout": 8`.

E8. Exit discipline (BT, `pretool-skill.ts`): enforcement errors and unexpected errors already `exitBlock` (fail closed); only a host-killed timeout lets the call through. So the silent launch is exactly the timeout case.

E9. Existing tests (BT): `.claude/hooks/tests/close-attempt-records.test.ts` "retirement keeps the denied attempt ..." (InState with a temp transcript); `.claude/hooks/tests/phase-advance-decisions.test.ts` denied-dispatch section with fixtures `.claude/hooks/tests/fixtures/denied-dispatch`; `pretool-skill.test.ts` spawns the real hook. Hooks tests run under `hooks:selftest` inside `framework:verify:core` (merge_checks); destination `checks` is `framework:verify:cheap` (typecheck, lint, scans), so the leaf proves criteria through its own tests.

E10. Collision (BT): open leaf `repair-batch-phase/repair-skill-admission` design names none of these functions. Open leaf `effort-failure-reruns/effort-rerun-identity` edits `pretool-skill.ts` `reconcileOneInline` and may add a predicate to `hook-state-tracking.ts`: file overlap only, not a dependency.

## Forks

F1. Scan shape: how should the retire pass find denial stamps?
- 1a (A pick) One streamed pass per distinct transcript per reconcile: group candidate records by `callingTranscriptPath`, collect the wanted `tool_use_id`s, read once, stop early when every id is resolved. Cost is linear in transcript size and independent of record count. Same behavior for both pretool callers and phase close.
- 1b 1a plus a substring prefilter (`"tool_use_id"` or the wanted id) before `JSON.parse`. Measured 2x+ cheaper. Pitfall: prefiltering on `"toolDenialKind"` changes "first tool_result entry for that id wins" if an id ever has an unstamped earlier result; prefilter on the id string keeps semantics.
- 1c Incremental cache: store per-transcript byte offset and found stamps in hook state. Invites stale/wrong offsets on transcript rewrite or compaction, more state; rejected unless 1a/1b miss the budget.
- 1d Skip completed/claimed records before scanning. Drops conflict reporting (E6); contract change, rejected.
Later breakage: transcripts keep growing (289 MB observed); 1a keeps cost at about 1 ms/MB, so a 2 GB transcript still costs about 2 s in this scan alone. Practitioner question: is linear-in-size acceptable, or must the scan be bounded (tail from the earliest record's `opened_at`)? Byte offset at record creation would bound it but needs the offset stored at admission (new record field).

F2. Silent launch on timeout: should a timed-out pretool-skill block the Skill call?
- 2a (A pick) Set `"onFailure": "block"` on the pretool-skill hook entry. A timeout or crash then blocks the call loudly ("timed out") instead of launching a recordless dispatch. Requires host 2.1.295+: raise `HOST_VERSION_FLOOR` to 2.1.295, or accept that older hosts ignore the field (unknown: needs a probe). Cost: any future slowness blocks all framework Skill calls in that session until fixed, loud but halting.
- 2b Raise `"timeout"` (for example 30). Hides growth again until the next threshold; no fail-closed property.
- 2c Leave as is; 1a removes today's cause only.
Required probe before handoff (Take operation-proof rule, outside-tool setting lock): on 2.1.306 with the same key and location (`.claude/settings.json` PreToolUse Skill entry, `"onFailure": "block"`), a hook that sleeps past its timeout blocks the Skill call; and observe what a host below 2.1.295 does with the field, or state that the floor is raised so no such host passes admission.

F3. Scope of other whole-transcript reads on the same path (E4): include `latestVersionStamp` (400 ms on 289 MB, parses every line forward then walks back) in this chart, or off route?
- 3a Off route, recorded: it is constant per admission and not the reported failure.
- 3b In scope: read from the tail until a `version` stamp is found. Cheap, same file family, but a second outcome.
A leans 3a for the leaf plus a recorded residual, or 3b as a separate small leaf if consultants find the total budget at risk.

F4. Proof form: the cost criterion must name structural work removed (shapes audit refuses wall-second caps): "a reconcile over N same-session records reads each distinct transcript once", proven by a test that counts transcript reads (or line parses) with N records and one transcript, red before (N reads) and green after (1). Plus the existing retire/conflict behavior tests stay green, and a fail-first case for multi-transcript grouping (nested agent transcript + main). For F2, the settings change is proven by the charting probe; a repo test can assert the hook entry carries the field only as a config read (low value, maybe skip).

## Pitfalls over lifetime

- P1 Grouping by transcript must keep per-record session filtering (`entry.sessionId !== record.session_id`): two records with the same transcript but different sessions (resumed/forked sessions share files?) need per-id session match, not per-pass. Removed by keeping the session check inside the per-id match.
- P2 Early stop must not stop before every wanted id is resolved; a never-found id still costs one full read (normal: most records are not denied). So early stop rarely helps; 1a's gain comes from collapsing N reads.
- P3 Unreadable transcript currently answers null per record (record kept); a pass-level catch must keep that per-transcript, not abort the whole reconcile.
- P4 Phase close (advance-phase) scans across sessions; the grouping helps it equally; its tests must stay green.
- P5 `onFailure: "block"` without the scan fix would block every Skill call in long sessions; land 2a after (or with) 1a.
- P6 Version floor raise refuses hosts 2.1.280-2.1.294 at admission; check what hosts operators run (local 2.1.306).

## Split (A)

- Leaf `denied-scan-single-pass`: F1 (+F4 proof). Owns `hook-state-tracking.ts` `reconcileDeniedDispatchesInState`/`deniedToolUseKind`.
- Leaf `pretool-skill-fail-closed`: F2, owns `.claude/settings.json` pretool-skill entry and, if chosen, `HOST_VERSION_FLOOR`. `blocked-by: [denied-scan-single-pass]` because it consumes the bounded scan (P5), a real dependency on behavior, not file overlap.
- Or one leaf if F2 is small enough: one issue, two outcomes; A prefers two leaves since each is independently checkable.

## Questions the fork list does not ask yet

- Q-x Should a dispatch record store the transcript byte offset at admission so scans start there (bounds cost by work since admission, not session length)?
- Q-y Is 8 s the right budget for the whole hook once fixed, given `latestVersionStamp` + inline intervals + denied scan all read the transcript (three full reads per admission)?
