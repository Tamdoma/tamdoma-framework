# Brief: shell-stall-notice

## What

When a forked worker that has handed back stops while a background shell it started still runs (`shell-running`), the stop stays suspended and one notice is queued naming each running shell by id and description. This is a branch of its own in `.claude/hooks/posttool/subagentstop-skill.ts` and in the early-stop drain in `.claude/hooks/posttool/posttool-skill.ts`, outside the `child-not-terminal` re-judge gate. `backgroundTasksOf` keeps `description`. A stop before handback with a running shell stays silent, as today. The hook kills nothing and refuses nothing.

## Why

#858: a worker that handed back while a `run-sites.ts` shell kept running left the walk suspended with no message; only a manual TaskStop closed it. The notice turns a silent stall into one named line the orchestrator acts on. The stop refusal that would make the worker end its own shell is cut until its host probe can run (Off route), so #858 stays open. A worker never offered a handback also stays silent with a leaked shell, left open with #858 (B).

## Done-criteria

1. A handed-back worker's stop with a running own shell queues one notice naming the shell id and description, from the subagent stop and from the early-stop drain. Proof: own test whose event sequence is built from the recorded `events-p10.jsonl` payloads with the `SubagentHandback` placed before the shell-running stop, then the shell-gone stop; failing before the change. No recording holds this order (B, C).
2. A stop before handback with a running own shell queues no notice. Proof: own test over the recorded mid-run stop (`events-p10.jsonl`, the stop before its `SubagentHandback`).
