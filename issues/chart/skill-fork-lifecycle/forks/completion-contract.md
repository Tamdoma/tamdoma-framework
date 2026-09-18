# When does a forked skill's declared-output window close and its completion run?

## Question
Q1: Since Claude Code v2.1.218 a `context: fork` skill returns a launch receipt unless its frontmatter sets `background: false`. The hook closes the window at that receipt (posttool-skill.ts:489). Options: (A) set `background: false` on every framework fork skill via the template and the 71 manifests, keeping the terminal lock and the hooks unchanged; (B) keep the ten batch workers in the background and build one completion path: Skill return without a log means running, pending_log_read set at dispatch, window close plus gates and progression run from posttool-read when the log is read, TTL as backstop; (C) a SubagentStop hook correlating agent completion to the handoff.

### Carries
- Lock: issues/chart/hooks-reports-import/forks/skill-async-completion.md, Taken 2026-09-13 "2a": every Skill return terminal; foreclosed a completion path for an async receipt. B's held rebuttal then: settle the runtime contract before removing the branch.
- parallel.md:82 requires batch workers to be `context: fork`, `background: true`.
- form-substitution.md lesson: acceptance is measured on the installed host, not a helper test.

## Findings
- (both) Regression mechanism at posttool-skill.ts:489; 71 fork skills; ten explicit `background: true` workers.
- (B) Docs: "Set `background: false` in the frontmatter to instead wait for the result in the turn that invoked the skill. Before v2.1.218, forked skills always blocked the turn until they finished." (code.claude.com/docs/en/skills.md, read 2026-09-18, tier better-than-training).
- (A) Same docs: a backgrounded fork gets the narrower background-subagent tool set, and a forked skill invoked while an earlier invocation of the same skill still runs waits anyway. Batch concurrency of N workers of one skill is therefore host-limited already.
- (A) The removed branch never completed work either; only the TTL closed windows. Option B is the completion path B asked for in 2026-09-13.
- (B) R3/R4: an async design must correlate run identity and settle TTL versus run length; SubagentStop carries agent_id and last_assistant_message, not the handoff.
- Disagreement: B recommends A for minimum mechanism but flags that changing ten intentional background workers is not a metadata repair; A recommends A on the same evidence plus the same-skill wait rule.

- (B, rebuttal R1) Same-skill waiting does not prove overlap is absent; all-foreground is a scheduling change to parallel.md:82-105, not concurrency-neutral. Background returns prematurely close authority; documented foreground cases (-p, same-skill wait, CLAUDE_CODE_DISABLE_BACKGROUND_TASKS) differ.
- (B, rebuttal R2) Log-landing (option B) erases the terminal-without-log killed case (posttool-skill.ts:493-498), keeps killed-run authority until expiry, and the Read event carries no HALT/failed result (:505-516). Needs a run-specific terminal record, failure semantics and exactly-once processing, and supersedes the lock just as C does. Held disagreement: A keeps B listed as an option with these costs.

## Taken

## Taken
Settled by `forks/batch-concurrency.md` Q2, operator 2026-09-18 "2a": background forked skills keep the window open on the Skill receipt and close it per worker on SubagentStop (agent id correlation, one idempotent completion path, reversed order handled). Supersedes the 2026-09-13 lock "every Skill return is terminal" for background forks; synchronous returns keep the current terminal path. Foreclosed: all-foreground batch skills (operator round 2: "We need to keep the Skill as it is"), log-landing completion, TTL-only closure.
