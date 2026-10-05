# Run harness proof

## Question
Does a `claude -p` launch without `--dangerously-skip-permissions` run non-interactively, record cost, and stop at numeric budget and time caps with child work stopped?

### Carries
Operator constraint: acceptance and permission runs launch without `--dangerously-skip-permissions`. Conservation-proof 5a final-shape: permission-safe launch, numeric time and cost caps that also stop child work, source-revision argument.

## Findings
Proof run by A on 2026-10-05, 13:43-13:45 +02:00, in a scratch directory outside the repo.
- Identity: the operator's local Claude Code login on this machine (`claude` 2.1.289 from mise), user settings `~/.claude/settings.json` (default mode `auto`, `Bash` allowed). No secret value read.
- P1 Launch: `claude -p "<prompt>" --output-format json --model claude-sonnet-5-5 --effort low --max-budget-usd 0.50 --allowedTools Skill`. Exit 0, `subtype: success`, `total_cost_usd: 0.067`, `modelUsage` key `claude-sonnet-5-5`, session id returned. The prompt asked for a Bash write, and it ran (`proof.txt` created) with no permission denial.
- P2 Argument order: with `--allowedTools Skill` before the prompt, the CLI treats the prompt as a second tool name and exits 1 with "Input must be provided either through stdin or as a prompt argument". The prompt must come before `--allowedTools`. The merging launcher already does this (`session-trace.ts:113-116` at f184f6b12).
- P3 Budget cap: `--max-budget-usd 0.01` on a long prompt. Exit 1, `is_error: true`, `subtype: error_max_budget_usd`, `total_cost_usd: 0.084`. The cap stops the run after the turn in progress, so spend can pass the cap by one turn.
- P4 Time cap: `timeout -k 5 30 claude -p ...` with a foreground child `python3 -c 'import time; time.sleep(90); ...'`. Exit 124 at 30 s. No child process left 3 s later. The child's output file was never written. Stdout JSON was empty, so a killed run records no cost.
- Cleanup: the scratch directory is deleted after this record. Session transcripts stay in Claude Code's own project store, as for any session.

Limits:
- `--allowedTools Skill` does not restrict tools. User settings allow Bash and default to auto mode, so the child can run shell commands. "Permission-safe" here means only: no skip flag, non-interactive, under the operator's normal settings. The harness must not claim tool isolation.
- The budget cap can be exceeded by one turn. The harness records the reported cost, and records "killed, cost unknown" when the time cap fires.
- The proof used a tiny prompt, not a skill run. A skill run in a consumer project is proven by the context-acceptance recordings (fork-context-size), not by this record.
- Opus 5.5 was not launched. The flags are model-independent.

## Taken
Recorded proof. No operator question.
