# dispatch-records fork notes (slot B)

Write your own independent notes on the four forks below. Read only. Do not edit any repo file.

Repo /home/ivan/Work/infra/tamdoma/framework, origin/main `84e675a64` (new-rules-pilot is merged, nothing since `e5c0d452d` touches these surfaces). Intake: /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-records/INTAKE.md (the `## Source:` blocks for #241, #290, #291, #293 and #295, the operator's autopilot note, and `## Agent findings` with the host documentation quotes). Do not open this chart's `forks/` folder or any `slots/` file. They hold A's draft. Do not read `.env*` files or `.spec/orchestrator`, and pass `--exclude='.env*'` to grep.

Chart destination: Every skill dispatch has one record that opens when the host starts the skill and closes on evidence that holds. A typed slash command is registered or refused before any work, a call the host denied leaves no live record, finished work completes without `stop_reason: end_turn`, a fork waiting on background children is not recorded as killed, and a verified retry owns the pages its blocked predecessor wrote. Phase close then never needs a hand edit of `.hook-state.json`.

Operator note, verbatim (2026-10-17): "Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)"

Cross-chart rules you agreed in the systems map: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-update-clean/slots/sysmap-merged.md under `## Cross-chart rules` and the rebuttal outcome at its end. Sibling chart handed off today: /home/ivan/Work/infra/tamdoma/framework/issues/open/walk-resume/ (leaf residue-verdicts owns one evaluation of whether a gate finding or hard break is still live, scoped to the same work, and leaf phase-reconcile makes ordinary phase close count only records opened after the current phase entry). Do not reopen those decisions.

Per fork, give: your pick and why, the option you reject and why, what the pick could break or invite later, the stock, flows, sensor and target it touches, and file:line evidence on `84e675a64`. Propose options where a fork lists none. Also answer these facts with file:line or a documentation quote:
- F1: When a forked skill's subagent calls `SubagentHandback`, which hook events fire for that call (PreToolUse, PostToolUse, SubagentStop), with what `agent_id`, and what does the parent's Skill tool result carry? Is any of it read by this repo's hooks today?
- F2: When the host denies a Skill call (auto-mode classifier, `dontAsk`, or the operator rejecting the prompt), what lands in the parent transcript for that `tool_use_id`, and which later hook event could read it?
- F3: Which fields of a dispatch record and its window does `isNeverForked` read, and which hook first stamps `forked`, `task_id` or `agent_id` on a record that did start?
- F4: For #293, what evidence would show that the bytes a blocked attempt left are the bytes its verified retry accepted (hashes, baseline entries, frozen outputs)? Cite where each is recorded.
- F5: Which refusals today could name `recheck-completion.ts`, and what does that command re-read?

Write your notes to /home/ivan/Work/infra/tamdoma/framework/issues/chart/dispatch-records/slots/forks-B.md, then stop.

## Fork: terminal-evidence

### Terminal evidence

#### Question
Q1: What tells the framework that a forked dispatch finished its work? Today it is `stop_reason: end_turn` on the transcript's last assistant entry (#290 rejects finished work when the host wrote null), and the first correlated SubagentStop (#295 records a fork that is waiting on background children as a killed run).
Q2: When a blocking verdict on a record (deferred, killed run, failed) no longer matches the evidence on disk, what re-reads it? Today the rerun that would supersede it is refused by the DONE-log guard, and the replay command `recheck-completion.ts` exists but no refusal names it.

##### Carries
- Lock, skill-fork-lifecycle [completion-contract](../../skill-fork-lifecycle/forks/completion-contract.md) Taken, operator 2026-09-18 "2a": background forked skills keep the window open on the Skill receipt and close it per worker on SubagentStop (agent id correlation, one idempotent completion path, reversed order handled). Foreclosed: all-foreground batch skills, log-landing completion, TTL-only closure.
- Lock, new-rules-pilot (merged on main `e5c0d452d`): one failure path. A failed step keeps its failed record and blocks phase close until a later dispatch of the same skill supersedes it or the operator accepts it.
- Lock, agent-latitude [check-retirement](../../agent-latitude/forks/check-retirement.md) Taken 2a, operator 2026-10-16: "the operator decides every change to what blocks; nothing changes by itself". A confirmed block on valid work is a review trigger. Protection checks are kept while a known-bad case is still refused.
- The effort check exists to refuse a worker that ran on the wrong model or effort. A mismatch must stay refused.
- Related: [never-started-dispatch](never-started-dispatch.md), [retry-ownership](retry-ownership.md).

## Fork: never-started-dispatch

### Never-started dispatch

#### Question
Q1: A Skill call the host denied (auto mode classifier, or the operator rejecting the permission prompt) never starts a worker, but pretool already wrote a dispatch record and an output window. How does that record stop holding the slot, refusing re-dispatch of its handoff and blocking phase close (#291)?

##### Carries
- `isNeverForked` keeps the termination barrier for any record whose start is unknown, because something may still be writing (`hook-state-tracking.ts:630-637` comment).
- Lock, skill-fork-lifecycle completion-contract: TTL-only closure is foreclosed.
- Lock, agent-latitude check-retirement Taken 2a (see [terminal-evidence](terminal-evidence.md) Carries).
- Related: [terminal-evidence](terminal-evidence.md).

## Fork: retry-ownership

### Retry ownership

#### Question
Q1: A batch worker wrote its declared pages, its completion ended blocked, and a retry of the same handoff then completed verified. Who owns those pages so they commit (#293)? Today blocked completions never freeze their outputs, and the retry's baseline counts the predecessor's pages as untracked, so they are dropped or held and never committed.

##### Carries
- Lock, new-rules-pilot: a failed record blocks close until a later same-skill dispatch supersedes it (`advance-phase.ts` `recordSuperseded`).
- Pages a blocked attempt wrote are unverified. Only a verified completion may make them commit candidates.
- Related: [terminal-evidence](terminal-evidence.md).

## Fork: typed-skill-entry

### Typed skill entry

#### Question
Q1: When the operator types a handoff skill as a slash command, which skips the Skill pretool, what happens?
- Refuse before any work and point the operator to the Skill tool (A,B).
- Register it at prompt submit so the declared-output window opens as usual (C).

##### Carries
- Keep skill-fork-lifecycle's per-worker completion lock (B).
