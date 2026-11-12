# Plan: agent-ledger-files

Leaf folder: `issues/open/hook-state-writes/agent-ledger-files` (registered checkout). Code lives only in the worktree.

## Design decisions

- **D1 — ledger layout.** Beside each state file: `<specRoot>/orchestrator/agent-ledger/` where `specPath('orchestrator', '.hook-state.json')` sits (root spec root and `.spec/workspaces/<name>/` alike). Layout:
  - `sessions/<enc(sessionId)>/<enc(agentId)>/` — one folder per known agent:
    - `events/<position>.json` — the start/stop event sequence; position is a non-negative integer, stored zero-padded for lexicographic listing, read by integer value. A file's JSON is the `AgentLifecycleEvent` itself (`{kind, at, outcome?, offer?, message?}`).
    - `children/<enc(childAgentId)>.json` — one file per launched child; `{at}` content.
    - `shells/<enc(taskId)>.json` — one file per launched background shell; `{at}` content.
    - `handback.json` — `{tool_use_id, message, at}`; first publish wins (an existing file is never replaced).
  - `claims/<n>.json` — cleanup claims (C4c); position sequence like events.
  - `converted` — the lock-free hint file (C3c), created only after the converted flag is persisted in the state file.
  - `enc` is `encodeURIComponent` (leaves `[A-Za-z0-9._~-]`): a session or agent id holding `/`, `..`, `\` or NUL can never escape `sessions/` or address a sibling; `.` stays inside the segment and cannot climb. Position and claim names are integers, not ids.

- **D2 — publish primitive.** P7's proven primitive: write `.pub-<pid>-<rand>` temp inside the agent folder, `fs.linkSync(temp, target)`, unlink temp, retry on `EEXIST` (position taken — re-judge and take the next position for events; keep the existing file for idempotent fact files) and on `ENOENT` (folder vanished — recreate it and republish, C4). Every other error is thrown with no fallback (C7). Temp names never collide with reader-visible names; readers parse only `events/<int>.json`, `children/*.json`, `shells/*.json`, `handback.json` and ignore anything else, so no reader can see a partial fact (criterion 3).

- **D3 — recorder branching.** The five recorders keep their signatures. Each computes its mode once:
  - If the hint file `agent-ledger/converted` exists → file publish, no lock, no state read (S4: after conversion, hooks never take the state lock).
  - Otherwise `mutateHookStateStrict(state => ledgerModeInState(state))` and decide on the returned mode. `ledgerModeInState` (in `agent-ledger.ts`, taking a narrowed `{agent_lifecycle?, skill_dispatches?, agent_ledger_converted?, agent_ledger_transition?}` shape so the new module does not import `hook-state-core`):
    1. `agent_ledger_converted === true` → delete `agent_lifecycle` if present (C3b last sentence), return `'files'`; the recorder publishes after the lock is released.
    2. Else ensure `agent_ledger_transition` (first stamp wins: `{boot_id, cutoff_ms}`, D4).
    3. Grace passed (D4) AND no counting process (D5) → convert in this same locked write (D9), return `'files'`.
    4. Otherwise return `'legacy'`; the recorder runs today's body verbatim inside that same mutation.
  - Reads never take the lock: `ledgerView(state, sessionId)` (in tracking) returns `state.agent_lifecycle` when `agent_ledger_converted` is absent AND no hint file exists, else `readLedgerMap(sessionId)` — a fresh directory read, never the 1 s `readHookState` cache (C6). The hint check covers a stale `state` snapshot read before the flag landed.
  - Mode is decided inside the locked mutation on the `state` just read (C3b: a process that took the lock path decides under the lock).

- **D4 — transition stamp and grace.** `agent_ledger_transition: {boot_id, cutoff_ms}` lives in the state file, strict-owned. `boot_id` = contents of `/proc/sys/kernel/random/boot_id`; `cutoff_ms` = host uptime in ms at stamp time, the same clock process start times use (D1a: `/proc/<pid>/stat` starttime ticks → ms via CLK_TCK=100 + btime from `/proc/stat`; `os.uptime()` for "now", the same boot-relative clock). Grace = derived `ledgerGraceMs()`: max hook `"timeout"` seconds over `.claude/settings.json` hooks entries (each `"timeout": N` under `.hooks.*[].hooks[]`), +2 s, floor 10 s, computed once per process. Current settings give 10 s (8 s max + 2). Grace passed when `uptime_ms - stamp.cutoff_ms > grace`, or when the stamp's `boot_id` differs from the current boot's (every process from before it ended). An unreadable `.claude/settings.json` fails closed: grace never passes on this process.

- **D5 — process counting (D1/D1a/D1b).** `agent-ledger.ts` `countingProcessExists(checkoutClaudeDir, selfPid, stamp) → 'none' | 'blocked' | 'unreadable'`:
  - List `/proc` numeric dirs. `readdirSync('/proc')` failure → `'unreadable'` → stay not converted.
  - Per pid ≠ self, stat first: `cmdline` (NUL-separated argv), `stat` field 22 (starttime ticks, after the `)` of comm), `cwd` readlink. A pid already gone = ended, skipped. Alive pids whose start ticks convert to ≤ `stamp.cutoff_ms` — or whose start is unparseable (unsure comparison counts) — are candidates; the rest postdate the stamp and are skipped.
  - A candidate **counts** unless readable facts prove it is not a script of this checkout. It is proven not-of-checkout only when every argv token that could name a script (a token containing `/` or ending `.ts/.js/.mjs/.cjs`, tokens after `--` and interpreter flags excluded only when `-e`/`-p` makes no file argument) resolves outside `<checkout>/.claude/`: absolute tokens resolve directly; relative tokens resolve against the pid's `cwd`. A relative script token with unreadable `cwd` counts (D1b). Any token containing `.claude/` that cannot be settled counts. `cmdline` unreadable counts (D1b). Extra misses are safe (D1: may count too many, never too few).
  - `setLedgerProcessLister(fn)` — test seam mirroring `setTestSpecRoot`, returns a restore function. The criterion-4 held-back case runs the real lister (P10) against a real spawned process; other tests inject a list returning only pids they spawned.

- **D6 — read API and unchanged signatures.** New in `agent-ledger.ts`: `readLedgerMap(sessionId) → Record<lifecycleKey, AgentLifecycleEntry>` (one session's agents; missing dir → `{}`), `readLedgerEntry(sessionId, agentId) → AgentLifecycleEntry | undefined` (missing agent folder → `undefined`: the agent is unknown, C1). Entry fields derive from files: `launched_agents`/`launched_shells` from decoded fact names, `handback` from `handback.json`, `events` from the position files sorted numerically, `updated_at` synthesized from the newest file mtime (compatibility only — nothing consumes it in file mode, C9). A non-contiguous position sequence throws `ledger has a gap at position <n>` — that directory is corrupted, never a mid-publish artifact (a publisher never deletes events).
  - `evaluateAgentStopBefore`, `evaluateAgentStop`, `noStartAfterStop` keep their `(state, sessionId, agentId, …)` signatures; internally they bind `state.agent_lifecycle = ledgerView(state, sessionId)` so every caller — `bindAndClaimDispatchAttempt` (C2: the ledger read happens inside its own mutation), `posttool-skill.ts` drain, `recheck-completion.ts`, existing tests — works unchanged in both modes.
  - New `readLedgerEntry(state, sessionId, agentId)` (tracking export) replaces direct `state.agent_lifecycle` reads: `recheck-completion.ts` `ledgerEntry` helper, `rejudgeLatestWorkerStop`, `replayForkAttempt`'s `hasLedger` (`!== undefined` keeps the `ledger===null → transcript route` semantics), `closeEndedSession` in `stop-excluded-worker.ts`, `posttool-skill.ts`'s `ledgerEntry` read.

- **D7 — file-mode recorders.** After `ledgerModeInState` returns `'files'` (or the hint short-circuit):
  - `recordAgentStart`: publish `events/<max+1>.json` `{kind:'start', at}` — EEXIST loop retries at next free position.
  - `recordAgentStop`: loop — read the fresh session map, `evaluateAgentStopBefore` on it, publish the judged event at `map.events.length`; EEXIST → re-read, re-judge, next position (C2: a stop is published at the position it was judged for; the loser of a position race is judged again). Returned `stop_event_index` is the published position; `handback` in the return is the `handback.json` read in that same map.
  - `recordAgentLaunch`: publish `children/<enc(child)>.json` on the launcher (EEXIST = already recorded, keep — matches `includes()` today), then `mkdirSync` the child's folder (C1: the folder makes the agent known). Publish order is free per design (either order is safe).
  - `recordShellLaunch`: `shells/<enc(taskId)>.json`, EEXIST keep.
  - `recordHandback`: `handback.json`, EEXIST keep (first wins).
  - Each recorder publishes its own fact first, then — only when its `mkdirSync sessions/<enc>` created the folder — runs the cleanup turn (D8). A recorder that doesn't get the turn skips cleanup; its fact is already saved.

- **D8 — cleanup turn (C4/C4b/C4c/C9).** `maybeCleanupTurn(newSessionId)`:
  1. Read `claims/`: newest claim's file time within `ledgerGraceMs()` → skip (a cleaner is live or just ran).
  2. Else publish `claims/<max+1>.json` via the D2 primitive. `EEXIST` → someone won → skip. Win → unlink claims below ours (C4c), then sweep.
  3. Sweep: for every `sessions/<enc>/` except our own: one recursive listing collects all entries (files, temp files, dirs) with mtimes. Session is **quiet** when every listed entry's mtime is older than 1 h and **unnamed** when no `state.skill_dispatches` record — read fresh from disk without the lock — has `session_id` equal to it. Quiet+unnamed → unlink only the listed files (a file published after the listing is not in the set and survives: the re-recorded-session race of criterion 5), then `rmdir` folders deepest-first, skipping non-empty. Named or fresh → keep everything.
  4. `sweepQuietSessions` takes an optional `observeListing` callback run between listing and unlinking — the test seam for the deterministic republish-during-sweep case; production passes none.

- **D9 — conversion inside the locked write (C3b/C3c/criterion 4).** When D3 step 3 fires, inside `ledgerModeInState`'s mutation: delete any leftover `agent-ledger/sessions/` (hint absent → files pre-flag are an interrupted attempt's litter, never live data — this answers the design's open question: yes, cleared), compute kept sessions — every session holding an entry with `updated_at` inside the last hour (wall `Date.now()`) OR named by a `skill_dispatches` record's `session_id` — copy every entry of every kept session to files: `children/`, `shells/`, `handback.json`, and `events/<array index>.json` preserving position (so a `stop_event_index` held on a pending stop names the same stop after conversion, criterion 4), then delete `agent_lifecycle` and set `agent_ledger_converted = true` in the same persisted state. The hint file is created by the recorder after the lock releases (and by any reader that finds the flag set but no hint). Legacy `updated_at` is not carried to files (C9). The stamp is set before this step, so an interrupted conversion before the flag leaves the old key authoritative and the next ledger write converts identically.

- **D10 — strict-owned fields.** `HookStateData` gains `agent_ledger_transition?: {boot_id: string; cutoff_ms: number}` and `agent_ledger_converted?: true`. `preserveStrictOwnedState` keeps both from the on-disk state and, when the on-disk flag is set, drops `agent_lifecycle` instead of preserving it (C3c + C3b's "a state write that finds the key in a converted spec root deletes it", generalized to every write). A snapshot write from before the conversion can never erase or revert the flag/stamp.

- **D11 — lock-timeout breakdown (criterion 8).** `acquireLock`'s timeout branch reads the state file and prints one stderr line: `[hook-state] Failed to acquire lock within timeout; state file <bytes> bytes; largest keys: <key1> <bytes>b, <key2> …` — key sizes are `JSON.stringify(value)` byte lengths (C8), top 3, `none` when the file is missing/unparseable. Both `mutateHookStateStrict` and `writeHookState` failures print through this path (`acquireLock` is shared). Prints only when the process outlives the wait (C8); the breakdown read itself is best-effort and never throws into the failure path.

- **D12 — `clean:state` and `resetState`.** `package.json` `clean:state` additionally `fs.rmSync(path.join(orchestratorDir, 'agent-ledger'), {recursive:true, force:true})` for each target's orchestrator dir (criterion 7). `resetState()` in `hook-state-core` removes the ledger dir the same way so test sandboxes stay clean between cases (owns `agent-ledger` paths via `paths.specPath`, no new dependency direction: `agent-ledger.ts` imports `paths`, `hook-state-core` imports only the dir name constant — already resolved below as a literal join in `hook-state-core` on `specPath('orchestrator')`).

- **D13 — removed surfaces and reader rewires.** `pruneAgentLifecycle` and its call inside `pruneSkillDispatches` are deleted (per-entry cleanup is gone with the key; C3b). `lifecycle-prune.test.ts` loses C3 (source-text of a removed function — delete with reason, standing-design) and C2c/C2d move their trigger to ledger-folder creation (C5). `.claude/hooks/AREA.md:19` and `:31` rewritten for the file ledger.

## Design conflicts and resolutions

- Brief criterion 1's "the ledger folder beside the state file of the spec root in use" → D1: `agent-ledger/` inside the same `orchestrator/` dir, covering workspace spec roots automatically.
- Design leaves "stamp in state file or beside it" open → D4 picks the state file per C3c's strict-owned rule; no second channel to keep consistent.
- Design asks whether conversion clears leftovers → D9: yes, `sessions/` is reset before copying; `claims/` files older than their own mtime may persist (harmless: claims judge by mtime and are never deleted for takeover anyway).
- Design asks for the grace value and how process fields are read → D4/D5 pick derived-grace + `/proc` per P10; the match rule is "count unless proven not-of-checkout" per D1b.
- Design asks how existing tests reach a converted root → D5's `setLedgerProcessLister` + the stamp-on-old-boot path (grace trivially passed): the production rule is not weakened — the real lister runs in the held-back case.

## Read-first

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — recorders (1735-1909), `evaluateAgentStopBefore` (1817), `noStartAfterStop` (1915), `bindAndClaimDispatchAttempt` (902), `pruneAgentLifecycle` (556) + call (529).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData` (661), `acquireLock` (751), `preserveStrictOwnedState` (922), `mutateHookStateStrict` (1022), `resetState` (1044).
- `.claude/hooks/infrastructure/paths.ts` — `specPath` (68), `setTestSpecRoot` seam (314); `.claude/skills/_shared/libraries/repo-paths/index.ts` — `detectRepoRoot`/`repoRoot` for the checkout `.claude/` dir.
- `.claude/hooks/scripts/recheck-completion.ts` — `ledgerEntry` (278), `rejudgeLatestWorkerStop` (399), `replayForkAttempt`/`replayForkCompletion`/`replayDeferred`.
- `.claude/workflow/scripts/stop-excluded-worker.ts` — `closeEndedSession` (480), `holderPids` /proc precedent (413).
- `.claude/hooks/posttool/posttool-skill.ts` (receipt drain 168-200), `subagentstop-skill.ts` (recordAgentStop consumer), `subagentstart-lifecycle.ts`, `lifecycle-posttool.ts` (recorder-only callers).
- `.claude/hooks/tests/harness/` (`spec-sandbox-preload.ts`, `temp-project-root.ts`, `index.ts`) and the seven ledger-seeding test files.
- `issues/chart/hook-state-writes/forks/leaf-scope.md` — P7 publish probe, C-lines, D1/D1a/D1b wording; `forks/shape.md` — P6 lock probe.
- `package.json:188` (`clean:state`), `.claude/settings.json` hook timeouts, `.claude/hooks/AREA.md:19,31`.

## Interfaces

- `agent-ledger.ts` exports: `LEDGER_DIR_NAME`, `ledgerDir()`, `ledgerHintPath()`, `ledgerHintExists()`, `createLedgerHint()`, `readLedgerMap(sessionId)`, `readLedgerFilesEntry(sessionId, agentId)`, `ledgerModeInState(state) → 'files' | 'legacy'`, `countingProcessExists(...)`, `setLedgerProcessLister(fn)`, `maybeCleanupTurn(sessionId)`, `ledgerGraceMs()`, `encLedgerId`/`decLedgerId`.
- `hook-state.ts` re-exports the above plus `readLedgerEntry` (tracking).
- `mutateHookStateStrict((state) => ledgerModeInState(state))` — the mode-check mutation; returned mode picks recorder body.
- Spawned drivers under `.claude/hooks/tests/fixtures/agent-ledger/` for criteria 2/3/5 and the held-back fixture script for criterion 4.
- `TAMDOMA_LEDGER_CONVERTED=1` — test-only env read by `tests/harness/ledger-harness.ts resetLedgerMode()`; the seven adapted files call it in `beforeEach`/setup so one file runs in both modes (criterion 6).

## Waves

Config `implement: subagents`. Units per wave ≤ 3.

### Wave 1

- **U1 — ledger module.** Owns `.claude/hooks/infrastructure/agent-ledger.ts` (new): layout/encoding, publish primitive, read API, `ledgerModeInState` (stamp/grace/process check/conversion copy), cleanup turn, `setLedgerProcessLister`. Shared test resource: none. Depends: test commit (landed).

### Wave 2

- **U2 — state core + recorder rewiring.** Owns `.claude/hooks/infrastructure/hook-state-core.ts` (`HookStateData` fields, `preserveStrictOwnedState`, `acquireLock` breakdown, `resetState`), `.claude/hooks/infrastructure/hook-state-tracking.ts` (five recorder bodies + `ledgerView`/`readLedgerEntry`/`noteLedgerAccess` wiring, `evaluateAgentStopBefore`/`noStartAfterStop` internals, `bindAndClaimDispatchAttempt` read, `pruneAgentLifecycle` + call removed), `.claude/hooks/infrastructure/hook-state.ts` (re-exports). Depends: U1.

### Wave 3

- **U3 — readers + docs + clean:state.** Owns `.claude/hooks/scripts/recheck-completion.ts`, `.claude/workflow/scripts/stop-excluded-worker.ts`, `.claude/hooks/posttool/posttool-skill.ts`, `package.json` (`clean:state`), `.claude/hooks/AREA.md` (lines 19, 31). Depends: U2's `readLedgerEntry` export.

## Implementation notes

- 2026-11-11 — check.fix proof-command corrections (review-B F6): the implement run's single-file `ledger-criteria` run and its whole-suite `ledger-c6-legacy`/`ledger-c6-conv` runs ran a superset of the planned cases; the same-cases equivalence guard is that every file and case the planned commands name ran inside them (criterion file `agent-ledger.test.ts` wholesale; the seven planned c6 files were all members of the suite runs). Final evidence is the exact planned commands rerun on the repair head: `check-ledger-c1..c8-…-24*`, `check-ledger-c6-legacy-1794407615965-3605661.log` (159/159), `check-ledger-c6-converted-1794407676363-3691193.log` (159/159). Criterion 2's base red is `check-ledger-c2-base-red-1794407505295-3533496.log` (base worktree `ffa7d3117b`, lock held by the fixture shape: 5 s wait, `Strict mutation lock acquisition failed`, nothing saved). Deliberate-break reds for criteria 1, 4, 5, 7 recorded under `check-ledger-c1-break-state-*`, `check-ledger-c4-break-copyall-*`, `check-ledger-c5-break-named-*`, `check-ledger-c7-break-script-*`; criterion 3's added cases have their own break reds (`check-ledger-c3-break-silentread-*`, `check-ledger-c3-break-judge-*`). The whole-suite runtime-pin failure is environmental (host bun 38afee6c8 vs pinned 620b50f6a), excluded from evidence.
- 2026-11-10 — Regrouped into three single-unit waves: U2's targeted tests require `agent-ledger.ts` on disk (an unmet prerequisite under the worker-protocol wave rule) and U3 imports U2's `readLedgerEntry`. Every wave now holds exactly one unit, so the run is **serial-solo**: A implements all three units itself in wave order — U1, then U2, then U3 — with no sub-briefs and no worker worktrees.

## Doc impact

- `.claude/hooks/AREA.md` — lines 19 and 31 rewritten for the file ledger and its cleanup.
- `package.json` — `clean:state` script gains the ledger-dir removal.
- No other agent or human doc is affected (checklist searched: `.claude/hooks/AREA.md`, `docs/`, skill SKILL.md files reference `agent_lifecycle` zero times).

## Done-criteria → proof

| # | Criterion | Observation that proves it | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Recorder leaves state file unchanged; fact is one file | `readFileSync` of `.hook-state.json` before/after each of the 5 recorder calls byte-equal; one fact file per call exists under `agent-ledger/sessions/<enc>/` | `akrogon run-check --name ledger-c1 -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/agent-ledger.test.ts -t 'criterion 1'` | seconds | D1 layout or recorder bodies change |
| 2 | Recorded while the state lock is held (red-first: base waits 5 s and saves nothing) | Real `bun` child processes call launch/shell/handback/start/stop against a converted root while the parent holds `.hook-state.json.lock`; all exit 0 under 4 s, files present, stop's returned `outcome` is a real verdict | `akrogon run-check --name ledger-c2 -- bun test --timeout=60000 --isolate ./.claude/hooks/tests/agent-ledger.test.ts -t 'criterion 2'` | seconds | publish or mode-branch change |
| 3 | Concurrent recorders: exactly-once, fixed positions, own-order, no partial read, stop judgments count prior own events | N spawned writers (same + separate agents) + 2 spawned readers; assert per-agent event set = expected unique facts, contiguous positions, per-writer `at` order, all parsed JSON complete, every saved stop's `outcome` equals re-evaluation over earlier positions; no timing bound | `akrogon run-check --name ledger-c3 -- bun test --timeout=60000 --isolate ./.claude/hooks/tests/agent-ledger.test.ts -t 'criterion 3'` | seconds | publish primitive or read API change |
| 4 | Not converted until grace + no pre-stamp checkout process; conversion copies kept sessions at positions, drops key, sets flag; cross-conversion stop judged correctly; pending `stop_event_index` still names the stop; interrupted conversion leaves the key | Seed legacy ledger + dispatch; write 1 stamps (flag absent, key present, body wrote to key); stamp old-boot → write 2 converts: files at stored positions, key gone, flag set, unkept session not copied; held-back case: spawned `.claude/` fixture process present → stays legacy, killed → next write converts; `stop_event_index` held pre-conversion resolves `noStartAfterStop` post-conversion; interrupted-copy case leaves key authoritative and reconverts identically | `akrogon run-check --name ledger-c4 -- bun test --timeout=60000 --isolate ./.claude/hooks/tests/agent-ledger.test.ts -t 'criterion 4'` | seconds | D4/D5/D9 change |
| 5 | Cleanup turn deletes quiet unnamed sessions, keeps fresh/named, skips without turn, runs under held lock, mid-sweep republish survives | File mtimes set by test (`fs.utimesSync`); two-session sweep, dispatch-named keep, turn-skip case, held-lock sweep, two simultaneous turns → claims advance by one, republished fact survives | `akrogon run-check --name ledger-c5 -- bun test --timeout=60000 --isolate ./.claude/hooks/tests/agent-ledger.test.ts -t 'criterion 5'` | seconds | D8 change |
| 6 | Stop rule, order rule, replay, ended-session close return the base's results in converted and unconverted roots | The seven existing files run green in both modes; seeds/reads adapted via `ledger-harness.ts` | `akrogon run-check --name ledger-c6-legacy -- bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/lifecycle-prune.test.ts ./.claude/hooks/tests/receipt-bind-retention.test.ts ./.claude/hooks/tests/pruned-child-replay.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts ./.claude/hooks/tests/lost-receipt-replay.test.ts ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts` and `akrogon run-check --name ledger-c6-converted -- env TAMDOMA_LEDGER_CONVERTED=1 bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate <same files>` | minutes (P8 measured 50 s one mode) | any ledger behavior change |
| 7 | `clean:state` leaves no ledger file | Seed converted ledger files in a temp project root; run the verbatim `clean:state` script; `agent-ledger/` gone everywhere | `akrogon run-check --name ledger-c7 -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/agent-ledger.test.ts -t 'criterion 7'` | seconds | `clean:state` change |
| 8 | Lock-timeout error names file size + 3 largest keys (red-first: base prints neither) | stderr of `mutateHookStateStrict` under a real held `.lock` file matches `/state file \d+ bytes/` and lists the three largest keys by serialized size | `akrogon run-check --name ledger-c8 -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/agent-ledger.test.ts -t 'criterion 8'` | seconds (~5 s lock wait) | `acquireLock` or breakdown change |

All proof commands run the leaf's own tests through the existing `bun test` runner under `run-with-checkout-guard` where the repo's own precedent (P8) uses it; no new proof machinery.

## Checked conditions on decisions

Each condition its done-criterion states, the decision that can break it, the case that fails on that violation, and the red evidence (shown at plan on a temporary break where the mechanism exists, or on the missing-behavior import failure where it does not):

- C1 "state file unchanged" vs D3 recorder branching: a file-mode recorder that still mutates state breaks it — case: byte compare after `recordAgentStart`. Red: missing module (`Cannot find module '../infrastructure/agent-ledger'`).
- C1 "one file under the ledger folder" vs D1 layout: an id escaping `sessions/` breaks it — case: `recordAgentStart` with `agentId='../../etc/x'` lands under `sessions/` — covered by the criterion-1 case.
- C2 "all five recorded + stop judgment under held lock" vs D3: any recorder falling back to `mutateHookStateStrict` breaks it — same criterion-2 case; red-first on base (5 s wait then throw, nothing saved).
- C3 "positions never change" vs D2: reusing a taken position breaks it — red recorded at implement: judged position published once, EEXIST accepted → `check-ledger-c3-break-fixedpos-…-391848.log` (9 of 12 events landed; positions collided).
- C3 "stop judgment counts all prior own events" vs D7: judging the stop on a stale read breaks it — red recorded at implement: `evaluateAgentStopOnMap` given an empty map → `check-ledger-c3-break-norejudge-…-427816.log` (`stop at position 3 judged terminal … Received: "suspended"`).
- C3 "no partial fact" vs D2: replacing first-wins with an overwrite breaks it — red recorded at implement: `writeFileSync` with the default flag over a taken position → `check-ledger-c3-break-write-…-579198.log` (6 of 12 events survived the clobber). A same-sized `writeFileSync` is one syscall and cannot be caught torn at fact sizes; the torn-read arm stays the publish primitive's own temp+link shape.
- C4 "no pre-stamp checkout process" vs D5: a match rule counting too few (e.g. requiring absolute `.claude/` text only) misses `bun recheck-completion.ts` run from inside `.claude/hooks/scripts/` — case: spawn the fixture exactly that way (relative path, cwd under `.claude/hooks/scripts/`); stays not converted while it lives.
- C4 "unreadable list → not converted" vs D5: injected lister returning `'unreadable'` → conversion withheld — same case.
- C4 "kept sessions only, positions preserved" vs D9: copying all sessions or renumbering positions breaks it — case: quiet unkept session absent from files, event at stored index i lands at position i.
- C5 "named/fresh sessions keep files" vs D8: judging quiet by wall time instead of file mtime, or deleting a dispatch-named session — cases: dispatch-named session survives; `utimesSync`-aged session deleted.
- C5 "fact published after listing survives" vs D8 unlink-only-listed: deleting by folder-wide glob breaks it — case via `observeListing` seam publishes a fact between listing and unlink; file remains.
- C5 "claim gates the turn" vs C4c: deleting the newest claim to take over breaks it — two-turn case: the second cleaner skips; claims advance by exactly one.
- C6 "same results both modes" vs D6 read API: serving a converted root's reads from `readHookState`'s cache or the empty `agent_lifecycle` key breaks it — the criterion-6 suite runs the real stop-rule/order/replay cases in converted mode; a cache-served empty ledger turns `rejudgeLatestWorkerStop` cases red.
- C7 "no ledger file remains" vs D12: forgetting workspace orchestrator dirs — case: ledger files under a workspace spec root also gone.
- C8 "size + three largest keys" vs D11: printing fewer keys or wrong order — case: seeds 4 keys, asserts the three largest by serialized bytes named in order; red-first on base (no breakdown printed).
- Condition holding by construction, no break case needed: C2 lock-held file publish cannot conflict with the lock (different mechanism); C4 "a stamp from an earlier boot converts" is boot-identity comparison, shown by the primary conversion path itself (all tests convert through it); criterion 3's "no time limit" is an assertion-shape property, not a mechanism.

## Red run recorded

Recorded on the plan.synthesis test commit (module absent; every new criterion test red, legacy suite green).

- `ledger-c1`: exit 1, `Cannot find module '../../infrastructure/agent-ledger'` inside `convertForTest` — `issues/open/hook-state-writes/agent-ledger-files/implementation/check-ledger-c1-1794403175612-1716154.log`
- `ledger-c2`: exit 1, same missing-module failure at the held-lock case — `implementation/check-ledger-c2-1794403200438-1751620.log`
- `ledger-c3`: exit 1, missing module — `implementation/check-ledger-c3-1794403200601-1751917.log`
- `ledger-c4`: exit 1, 5 fails, missing module — `implementation/check-ledger-c4-1794403200763-1752254.log`
- `ledger-c5`: exit 1, 4 fails, missing module — `implementation/check-ledger-c5-1794403200935-1752497.log`
- `ledger-c6-legacy` + `ledger-c6-legacy-rest`: exit 0, 159 pass — legacy suite green after the harness adaptation — `implementation/check-ledger-c6-legacy-1794403209577-1762989.log`, `implementation/check-ledger-c6-legacy-rest-1794403328921-1826404.log`
- `ledger-c6-converted`: exit 1, all 161 fail at `convertForTest` (no module) — `implementation/check-ledger-c6-converted-1794403332037-1952721.log`
- `ledger-c7`: exit 1, missing module — `implementation/check-ledger-c7-1794403201107-1752887.log`
- `ledger-c8`: exit 1, real 5 s lock wait, then the breakdown assertion fails on the base (it prints no size line) — `implementation/check-ledger-c8-1794403206310-1753302.log`

The C3 break-case violation edits run during the implementation pass once the module exists; per-file red for them is not recordable at plan time because nothing publishes facts yet.

## Risks and notes

- R1: `evaluateAgentStopBefore`'s file-mode read is a fresh directory listing per call; replay paths call it a few times per attempt — bounded, local-only, acceptable.
- R2: converting inside the locked write copies files while holding the state lock — measured copy cost is trivial (kept sessions only); the lock is already held by design C3b.
- R3: the D5 match rule's "count unless proven not" can hold conversion on unusual hosts (581 unreadable cwds on this one) — a stated limit of the design; the root keeps working as today.
- R4: `ledgerView`'s hint check inside a locked mutation is an extra `existsSync` — negligible, and required for the stale-snapshot race.
- R5: `TAMDOMA_LEDGER_CONVERTED` must be stripped from spawned hooks in tests that must stay legacy (they run without it; the harness only converts when set).
- Open limits preserved from the design: old-version `bun -e` processes invisible to D1; other namespaces invisible; update-mid-replacement mixing; a never-ending framework process holds its root unconverted; no-hard-link filesystems fail loudly; hooks killed before the lock wait ends print no breakdown; all six P-probes ran on one host.
- Not slow-run: no restart boundaries needed.
- No credentials: `env_names: []`, `akrogon status` shows no `Missing:` lines — no grant lines needed this pass.
