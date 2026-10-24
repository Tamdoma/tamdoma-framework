# Plan: lifecycle-prune-references

Debate is off (`debate: "no"`); synthesized directly from the brief and design.

## Decisions

- D1 — Retention model for `pruneAgentLifecycle` (`hook-state-tracking.ts:487`): compute the retained set in two steps before deleting. Roots: (a) every entry with `entry.updated_at + DECLARED_OUTPUT_WINDOW_TTL_MS > now`, (b) for every `skill_dispatches` record still present at this point, `lifecycleKey(record.session_id, record.agent_id)` and `lifecycleKey(record.session_id, record.caller_agent_id)` for whichever of those fields is set. Then close transitively: any entry whose key equals `lifecycleKey(entry.session_id, child)` for `child` in a retained entry's `launched_agents` is retained. Delete exactly the unretained keys; drop the map when empty (unchanged).
- D2 — `pruneSkillDispatches` runs before `pruneAgentLifecycle` and stays so (design open question): only records that survive their own prune root retention. An expired dispatch keeps nothing alive.
- D3 — `unbound_agent_id` and `unbound_task_id` are not referrers; `task_id` never is. The brief names a record's agent and caller only, and lifecycle keys are `session:agent`.
- D4 — Referrer session is `record.session_id` / `entry.session_id`, not parsed from the map key: `recordAgentLaunch` stores one session for launcher and child, and `lifecycleKey(sessionId, agentId)` is `session:agent`.
- D5 — Criterion 1's stop-boundary test keeps the parent entry unexpired and expires only the children, exercised through `recordAgentLaunch`/`recordAgentStart`/`recordAgentStop`/`recordHandback` (each takes `now`), a pruning write (`claimDispatch` on a missing key, the existing prune tick used by `dispatch-outcome.test.ts`), then the parent stop. Without this, main's prune would delete the parent itself, recreate it empty, and judge the stop terminal for the wrong reason.
- D6 — A missing child still reads `child-not-terminal` (locked exclusion): the fixture adds an orphan `launched_agents` id with no entry; the parent stop suspends on it after the prune, on main and after the fix.
- D7 — Criterion 4's fixture is hand-seeded hand-written state in `phase-advance-replays.test.ts` style: `seedDeferredRecord`-shaped dispatch (`agent_id` = parent, `completion_outcome: 'blocked'`, `expected_pin: HAIKU_PIN`, `suspended_stop` carrying the worker transcript) + `deferred_progressions` entry + one `unverified/incomplete-transcript` effort-evidence line + a synthetic worker transcript whose last attributed entry is a successful `toolEndsTurn` handback result written after an enforce reprompt (the #361 shape, so `lastEntryClosesRun` verifies the rebuild in `replayDeferred`). Children carry terminal stops with expired `updated_at`; the parent is resumed (`recordAgentStart`), the prune ticks via `claimDispatch`, then the parent stop is recorded. On main the prune deletes the children, the second stop records `suspended`, and the spawned `recheck-completion` prints `unresolved: worker <id> latest recorded stop is suspended`; after the fix it is `terminal` and the replay verifies (`step '<skill>' completed`, `completion_outcome: 'passed'`).
- D8 — New test file `.claude/hooks/tests/lifecycle-prune.test.ts` holds criteria 1–3 (in-process, `createTempProjectRoot` harness). Criterion 4's test lands in `phase-advance-replays.test.ts` beside the other spawned `recheck-completion` replays, reusing `setHookField`, `runRecheck`, `selectorArgs`, `synthPinnedTranscript` conventions — its case needs the spawned CLI, not in-process calls.
- D9 — Criterion 3's test asserts `DECLARED_OUTPUT_WINDOW_TTL_MS === 3_600_000` and that the comment block directly above `pruneAgentLifecycle` states the reference-retention rule (matched by a presence pattern such as `referenc|retain`, not exact wording). Whether the comment states the rule faithfully is left to review judgment; a regex proves presence, not correctness.
- D10 — Chain termination (design open question): retention propagates only through keys that exist in `agent_lifecycle`; launches append ids, never synthesize forward links, so the closure is over a finite map. Once an entry is unreferenced and expired it is deleted, which releases what it referenced on the next prune. No cycle guard is added.

No conflicts between brief and design. No env values needed (`env: []`, `grants: []`).

## Read-first

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `DECLARED_OUTPUT_WINDOW_TTL_MS` (54), `pruneSkillDispatches`/`pruneAgentLifecycle` (442–496), `lifecycleKey`/`lifecycleEntry` (1163–1183), `recordAgentLaunch`/`recordAgentStart`/`recordHandback`/`recordAgentStop` (1185–1317), `evaluateAgentStopBefore` (1236–1295), `claimDispatch` (690).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch` (`agent_id`, `caller_agent_id`), `AgentLifecycleEntry`, `SuspendedStop`, `DeferredProgression`, `HookStateData`.
- `.claude/hooks/scripts/recheck-completion.ts` — `replayKind`, `replayDeferred` (incl. `ledgerRefusal`, `workerTranscript`), `reportVerified`.
- `.claude/hooks/infrastructure/effort-evidence.ts` — `buildForkEvidence`, `lastEntryClosesRun`, `isHandbackResult`, `resolveHandbackOffer`.
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatchResult` recheck path, deferred-progression write (364).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — spawn harness and seeder conventions (`seedDeferredRecord` 973, `synthPinnedTranscript` 1030, `setHookField` 512, `runRecheck`/`selectorArgs` 953–958).
- `.claude/hooks/tests/dispatch-outcome.test.ts` — in-process harness (`createTempProjectRoot`, `mutateHookStateStrict`) and the `claimDispatch('nonexistent', now)` prune tick (459).
- `.claude/hooks/AREA.md`, `docs/reference-index.md`, `learnings/LESSONS.md`.
- `issues/chart/hook-evidence-integrity/INTAKE.md` (#361 report) and `CHART.md` (off-route exclusion).

## Interfaces needed

None. `pruneAgentLifecycle` keeps its signature `(state, now)`; all helpers it uses (`lifecycleKey`) already exist in-module.

## Checklist (waves)

The whole fix is one serial-solo unit: every change is in one product file plus tests.

### Wave 1 — U1 (slot A implements directly)

- `.claude/hooks/infrastructure/hook-state-tracking.ts` — rewrite `pruneAgentLifecycle` per D1–D4; replace its comment per criterion 3; keep `DECLARED_OUTPUT_WINDOW_TTL_MS` and all call sites unchanged.
- `.claude/hooks/tests/lifecycle-prune.test.ts` (new) — criteria 1–3 cases below.
- `.claude/hooks/tests/phase-advance-replays.test.ts` — add criterion 4 case (committed in the tests commit with a `Test-Change:` trailer naming the added case and that no existing expectation changed).

Docs: no agent or human doc is affected; the change is confined to `pruneAgentLifecycle` and its code comment (`.claude/hooks/AREA.md` stays accurate).

## Criterion → proof map

### C1 — parent stop recorded terminal after children are >TTL old

- Observation: `recordAgentStop(S, P, {offer: offered, last_assistant_message}, t1+1).outcome` — the real stop-boundary function, run after a controlled `claimDispatch` prune at `t1` where parent `updated_at` is fresh and children's `updated_at` is `t0`.
- Before (main): children pruned → `outcome 'suspended'` with `child-not-terminal` for each. After (fix): children retained via parent's `launched_agents` → `terminal`.
- Product failure caught: expired-but-referenced children are deleted and every later parent stop suspends (#361's permanence).
- Command: `akrogon run-check --name 'lifecycle-prune' -- bun test ./.claude/hooks/tests/lifecycle-prune.test.ts` — red on main, green after. Size: seconds. Rerun trigger: any change to `pruneAgentLifecycle`, `evaluateAgentStopBefore`, or the lifecycle recorders.
- Red on main (`implementation/check-lifecycle-prune-1792696751498-2610341.log`): `post-prune parent stop` — expected `terminal`, received `suspended`.

### C2 — prune keeps referenced, deletes unreachable, missing stays missing

- Observation: `agent_lifecycle` map contents of the state file after `claimDispatch` at `t1` (`readHookState(true)`), plus one `recordAgentStop` verdict naming the missing-child condition.
- Cases: (a) expired child referenced through retained parent survives; (b) expired worker whose retained `skill_dispatches` record names it via `agent_id` survives (dispatch edge; parent and children all expired); (c) expired orphan entry is deleted; (d) expired worker whose only referrer dispatch is itself expired is deleted (D2); (e) a `launched_agents` id with no entry stays missing and still suspends the parent with `child-not-terminal` (locked exclusion).
- Product failure caught: pruning a still-referenced fact; also guards against retention keeping expired-dispatch agents alive.
- Command: same `lifecycle-prune` check. Red on main for (a)/(b), already green for (c)–(e). Size: seconds. Rerun trigger: prune or referrer-schema changes.
- Red on main (same log): `child retained through launched_agents` — received `undefined`; `worker retained through dispatch agent_id` — received `undefined`.

### C3 — TTL constant and comment rule

- Observation: source text — `DECLARED_OUTPUT_WINDOW_TTL_MS` equals `3_600_000`; the comment block directly above `function pruneAgentLifecycle` states the retention rule (presence match; faithful wording judged at review).
- Product failure caught: a TTL change smuggled in as the fix, and an unstated retention rule that lets a later edit regress to pure-TTL pruning.
- Command: same `lifecycle-prune` check (red on main only for the comment half). Size: seconds. Rerun trigger: any edit to the constant or comment.
- Red on main (same log): `the comment states the retention rule` — comment is `// Ledger entries expire on the dispatch horizon alongside the other // session-scoped state; pruneSkillDispatches owns the call site.`

### C4 — #361 replay drains the deferred progression

- Observation: exit code and stdout of the spawned `bun .claude/hooks/scripts/recheck-completion.ts --step <skill> --session <S> --window <K> --opened_at <ms>` against hand-seeded state shaped like #361 (children terminal then expired, pruning write, parent resumed and stopped terminal after handback), plus `completion_outcome` and `deferred_progressions` on the record afterward.
- Before (main): `unresolved: worker <P> latest recorded stop is suspended`, exit 1. After: `step '<skill>' completed`, exit 0, `completion_outcome: 'passed'`, deferral drained; the seeded `incomplete-transcript` evidence is superseded by a `verified` `cli-replay` record.
- Product failure caught: the full #361 chain — pruned children → suspended parent stop → refused replay. It also confirms the design's open question: the replay reaches `replayDeferred`'s `buildForkEvidence` rebuild with the post-reprompt handback closing the transcript.
- Command: `akrogon run-check --name 'lifecycle-prune-replay' -- bun test --test-name-pattern 'lifecycle-prune' ./.claude/hooks/tests/phase-advance-replays.test.ts`. Red on main. Size: ~1 min. Rerun trigger: changes to pruning, the stop rule, `replayDeferred`, or `buildForkEvidence` completion classification.
- Red on main (`implementation/check-lifecycle-prune-replay-1792696771071-2614528.log`): `recheck-completion: unresolved: worker agent-361parent latest recorded stop is suspended`, exit 1; the recorded parent stop outcome was `suspended`.

## Verification

- `akrogon run-check --name 'lifecycle-prune' -- bun test ./.claude/hooks/tests/lifecycle-prune.test.ts`
- `akrogon run-check --name 'lifecycle-prune-replay' -- bun test --test-name-pattern 'lifecycle-prune' ./.claude/hooks/tests/phase-advance-replays.test.ts`
- `akrogon run-check --name 'hooks-typecheck' -- bun run hooks:typecheck` — green at planning (`implementation/check-hooks-typecheck-1792696788719-2615739.log`).
- Cheap suite at implementation end: `akrogon run-check --name 'cheap' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run framework:verify:cheap'"'"''`

Commit order: criterion tests land on the leaf branch before the product change; the `phase-advance-replays.test.ts` addition carries the `Test-Change:` trailer.
