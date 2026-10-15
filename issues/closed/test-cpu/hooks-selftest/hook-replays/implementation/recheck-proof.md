# Re-check proof evidence

Reviewed head: `54346de070245fd18c283240838c9833ed3d6ca5`. Probes are local hook invocations against existing test sandboxes. No model or external live call. No assertion was changed. Every temporary product change was reverted to its original bytes in a finally block. No commits were made during review.

## recheck-taskstop-path-break

Planted defect: posttool-taskstop-skill.ts: deriveAgentTranscriptPath result replaced with null.

```sh
akrogon run-check --name recheck-taskstop-path-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t "effort-i:"
```

Run `fe0c824a-2f2d-4249-bfb4-2fb1a3670fe5` returned exit 1, 1 fail. Output: `check-recheck-taskstop-path-break-1792014684033-4020793.log`. Exit status was captured directly, without a reporting pipeline.

## recheck-taskstop-source-break

Planted defect: posttool-taskstop-skill.ts: evidenceSource taskstop replaced with subagentstop.

```sh
akrogon run-check --name recheck-taskstop-source-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t "effort-[ij]:"
```

Run `61ff4bc9-6d2c-4582-b456-458d8c8eec96` returned exit 1, 2 fail. Output: `check-recheck-taskstop-source-break-1792014684421-4021012.log`. Exit status was captured directly, without a reporting pipeline.

## recheck-early-stop-source-break

Planted defect: posttool-skill.ts: evidenceSource early-stop replaced with subagentstop.

```sh
akrogon run-check --name recheck-early-stop-source-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t "2c:"
```

Run `a028dec4-c30c-4be6-9e40-011f3b3f0923` returned exit 1, 1 fail. Output: `check-recheck-early-stop-source-break-1792014684666-4021398.log`. Exit status was captured directly, without a reporting pipeline.

## recheck-spaced-taskstop-break

Planted defect: posttool-taskstop-skill.ts: task:\s* id matcher changed to task: without whitespace.

```sh
akrogon run-check --name recheck-spaced-taskstop-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t "taskstop-space:"
```

Run `fb53f89a-f643-42fe-91da-0de0fc1962c2` returned exit 1, 1 fail. Output: `check-recheck-spaced-taskstop-break-1792014684906-4021588.log`. Exit status was captured directly, without a reporting pipeline.

## Reverted green

```sh
akrogon run-check --name recheck-completion-green -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts
```

Run `32525cfd-3920-4216-a228-907d4f6a18c1` returned exit 0, 11 pass / 0 fail, 143 assertions, 1.76s. Worktree status is clean.
