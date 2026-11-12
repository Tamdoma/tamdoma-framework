# Brief: leaf review, chart hook-state-writes, leaf agent-ledger-files

You are slot B. Limits and the reading rule of the first brief (`/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-scope-final-check-brief.md`, sections `## Limits` and `## Reading rule`) still apply.

## Context

The operator approved the handoff ("1a" at the second handoff review, recorded under `## Taken` in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/forks/leaf-scope.md`). Before the leaf is written to `issues/open/`, you review its drafts as the implementer who will receive them with nothing else.

## Drafts to review

- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4af9d623-db5c-4373-9e5f-467fa63de577/scratchpad/agent-ledger-files/brief.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4af9d623-db5c-4373-9e5f-467fa63de577/scratchpad/agent-ledger-files/design.md`
- `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/4af9d623-db5c-4373-9e5f-467fa63de577/scratchpad/agent-ledger-files/readiness.yaml`

Do not edit them. The leaf will start at `phase: plan.synthesis`, `repo: framework`, with no `blocked-by` and no `sources`.

## Task

Read the drafts as an implementer and return only disagreements, each with evidence:

1. Can every done-criterion be fulfilled and proven inside the leaf's owned surfaces, with tests under `.claude/hooks/tests/` and no new test machinery? Name a criterion that cannot, or that states a test file, an assertion or a count in place of an observable result.
2. Does the design carry every binding decision the fork settled (C1, C2, C3b, C3c, D1, D1a, D1b, C4, C4b, C4c, C5 to C9, S4), without a contradiction between two lines, and are your own settled positions stated correctly?
3. Is anything an implementer must guess that is not listed under `Open for the plan:`?
4. Is an owned surface, a consumer of changed state or a stated limit missing or wrong?

## Return

Write `/home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-review-B.md`, at most 50 lines: each disagreement with evidence (draft file and line or section, code file and function) and a proposed wording, or one line saying none, then what you did not check.

Then run this as your last step:

```sh
hc send t3k "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/hook-state-writes/slots/leaf-review-B.md"
```
