# Design: slot-pool-dispatch

## Binding decisions, verbatim

### batch-concurrency.md · Q1, correction 2026-09-18 (round 5), binding
Operator, verbatim: "Or maybe your solution is better, I don't know, I just want you to find the intent. Discuss it with slot B and find the most elegant solution that doesn't increase mental modeling and the complexity of the entire framework system." and "I'm saying this because maybe your option A was better. I just want us both to have clarity on what is needed. You find the best most elegant, fastest and cheapest solution."
Both slots converge on C2: a committed fixed pool of N thin slot skills. Q1 = C2 replaces the round-4 temporary-copies answer.
Intent honored: each worker is a `context: fork` skill with a fresh context holding only the handoff, the selected worker body and its injected context; the ten batch skills stay the single maintained implementation; N workers run at once. Not honored, by operator's reopening: per-round creation and deletion of files.
Boundary (B D1-D5, A agrees): ten batch skills remain the authoritative worker contracts, unchanged; N slot skills with registry-compatible names (e.g. `meta-batch-slot-<n>`) generated once by one template and committed, all sharing one renderer entrypoint; the renderer prints the handoff, the named worker's body and its selected context in one pass (the injector gains that mode; printed `!` lines are not re-executed); handoffs and blueprints keep naming the original worker, the orchestrator picks a free slot; hooks resolve slot to worker identity once and use it for handoff, phase and progression checks; slot occupancy is session-scoped and released only after that run's SubagentStop completion; slot launch metadata is explicit, tools = Read, Write, Bash for all slots (a deliberate widening for the eight Read/Write workers); parallel_max must fit the pool, no overflow generation, no same-name fallback. Foreclosed: C1 temporary copies (readiness wait, cleanup, recovery), C3 folding the ten batch skills into slots (B F1-F2: relocates contracts without removing a concept), C4 SessionStart-generated pool.

### batch-concurrency.md · operator intent (round 4), verbatim, carried
"My intent is not to have copies of physical skills in the folder of the framework. So there's only one skill, ut it can be duplicated or multiplied as many times as needed, but only temporarily. But it works the same as the main skill. [...] The intent behind it is to make it work like subagents, but instead of that have skills with context fork that have a fresh context and only the necessary info to implement the task."

### batch-concurrency.md · Prototype (measured 2026-09-18, operator-chosen)
Five slot skills, body = one `!` renderer line, five calls in one message: all five background, each rendered `write-batch`, fresh ~46k-token context each, five-way overlap = 5. Observed: `!` lines inside the printed worker body appear as text and are not executed, so the production renderer must resolve the worker's own injections itself. Not covered by the prototype and mandatory in the leaf: hook identity resolution slot→worker, slot occupancy release on SubagentStop, a real handoff with `inject-context.ts` output, Read/Write/Bash widening.

### Operator 2026-09-18, round 2, verbatim
"We need to keep the Skill as it is. I'm just wondering if we can have more than 2 at the same time. [...] I want the parallelization to work, which means batching as well, up to the limit. or example, if we have five, then we have five, and every worker does enough work to get to the 200,000 context or whatever is set."

### argument-kind-contract.md · Taken (applies to slot bodies)
Static `argument-kind: handoff`; the slot body is one strict inject call on bare `$ARGUMENTS`. Foreclosed: file-existence guard, `|| true`, extra shell lines.

Excluded here: window binding and SubagentStop completion (subagent-stop-completion), argument-kind frontmatter sweep across the 80 skills (argument-kind-frontmatter).

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: verification is fixture tests (B: evidence kept outside `issues/`) (rendered contract equals direct contract per batch skill; hook mapping accept/reject cases; occupancy claim/release) plus the mandatory live five-worker run on a scratch consumer with retained timestamps, logs and hook-state snapshots. No mock of the host. Negative tests are mandatory: slot with no mapping, occupied slot, parallel_max above N, worker name mismatch. Agent-owned; no human prerequisite.

## Leaf architecture

Owned surfaces: `.claude/skills/meta-batch-slot-<n>/SKILL.md` (new, N committed), one generator script under `.claude/skills/_shared/scripts/` with the template; `.claude/skills/_shared/scripts/inject-context.ts` (render mode; existing batch mode :115-139,155-187 supplies context, worker body is added); `.claude/skills/_shared/scripts/make-batch-handoffs.sh:79-111`; `.claude/workflow/orchestrator/parallel.md:82-104`; (B) the eight parent SKILL.md `parallel_max` lines listed in the brief; `.claude/hooks/pretool/pretool-skill.ts` (slot claim and mapping record at dispatch), `.claude/hooks/validation/validate-handoff-schema.ts:1255-1258`, `.claude/hooks/validation/validate-phase-sequence.ts:259-264`, `.claude/hooks/posttool/posttool-core.ts:149-159` (resolve through mapping), `.claude/hooks/infrastructure/hook-state-tracking.ts` (slot occupancy record), `.claude/hooks/infrastructure/skill-registry.ts` only if slot frontmatter needs a field parsed; `learnings/LESSONS.md` + `learnings/history/2026-09-18-fork-concurrency.md`; deletion of `_shared/scripts/probe-fork-concurrency.sh` and `_shared/test-fork-probe/`; tests under `.claude/hooks/tests/` and `_shared` script tests; checksums regeneration as the repo requires.

Interfaces: slot SKILL.md frontmatter `name: meta-batch-slot-<n>`, `context: fork`, `agent: general-purpose`, `background: true`, `allowed-tools: Read, Write, Bash`, `argument-kind: handoff` (both); body (B): ``!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" --render meta-batch-slot-<n> "$ARGUMENTS"` ``. Render output (B): the worker body with frontmatter stripped and its single injection replaced exactly once by the canonical handoff-and-context output of the settled one-injection argument-kind contract. Mapping record in hook state `{session_id, slot, worker: handoff.skill, handoff_path, tool_use_id}` written at PreToolUse:Skill, read by the three validators through one resolver `resolveDispatchIdentity(session_id, invokedSkill)` returning the worker name for a mapped slot and the invoked name otherwise. Occupancy: `{session_id, slot, tool_use_id}`, released by `completeDispatch` (owner subagent-stop-completion, hook point accepted in its design).

Exclusions: no changes to the ten batch skills' bodies or contracts; no Agent lane; no temporary skill generation; no readiness wait; no per-run cleanup.

Dependencies (B): blocked-by subagent-stop-completion (occupancy release and forked-receipt window handling) and argument-kind-frontmatter (the one-injection contract the renderer resolves; direct-worker acceptance is impossible before it lands).

Credentials: none.
