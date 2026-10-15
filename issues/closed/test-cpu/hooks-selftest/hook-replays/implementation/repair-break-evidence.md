# Current-head deliberate-break evidence

Head: `33d6a1932`, original reviewed head `c75c0f177`. Each command below ran through `akrogon run-check --name <name> -- <command>` and returned exit **1**, saved directly before any reporting. Changes were transient and reverted byte-for-byte in a finally block. No test assertion changed.

Capture probes temporarily used the existing worker proof technique `git update-index --assume-unchanged` for capture-verify.ts, because a dirty checkout runs the dirty-tree refusal branch instead of the intended failure path. The original H index flag was restored after each probe. Other probes used ordinary working changes and reverted immediately. These are local stub-claude tests, not live model calls.

## repair-capture-caller-break

Defect: Omit capture-verify error.txt write.

```sh
akrogon run-check --name repair-capture-caller-break -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts
```

Result: exit 1. no failure evidence under caller holder; 0 pass / 1 fail.

Saved output: `check-repair-capture-caller-break-1792013894455-3493379.log`.

## repair-capture-default-break

Defect: Skip capture-verify finishEvidenceRun for both modes.

```sh
akrogon run-check --name repair-capture-default-break -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts
```

Result: exit 1. caller consumer leaked; 0 pass / 1 fail. Diagnostic only for default coverage because caller assertion fails first..

Saved output: `check-repair-capture-default-break-1792013904725-3498560.log`.

## repair-default-only-break

Defect: Skip finishEvidenceRun only when ownedRoot is true (default mode).

```sh
akrogon run-check --name repair-default-only-break -- bun test ./.claude/hooks/tests/capture-failure-mode.test.ts
```

Result: exit 1. caller assertions pass; default consumer leaked at line 223; 0 pass / 1 fail.

Saved output: `check-repair-default-only-break-1792014015890-3546127.log`.

## repair-stop-entrypoints-break

Defect: Shared exitAllow exits 2 instead of 0.

```sh
akrogon run-check --name repair-stop-entrypoints-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts
```

Result: exit 1. 8 failures at pretool setup. Diagnostic only, not proof of later target-hook calls..

Saved output: `check-repair-stop-entrypoints-break-1792014016531-3552448.log`.

## repair-handler-break

Defect: Omit holdPendingStop call.

```sh
akrogon run-check --name repair-handler-break -- bun test ./.claude/hooks/tests/subagent-stop-handler.test.ts
```

Result: exit 1. 2e foreign stop held fails; 26 pass / 1 fail.

Saved output: `check-repair-handler-break-1792014016910-3552932.log`.

## repair-layouts-break

Defect: Research writeRecording returns before writing.

```sh
akrogon run-check --name repair-layouts-break -- bun test ./.claude/hooks/tests/capture-failure-layouts.test.ts
```

Result: exit 1. research failure-layout test fails; 6 pass / 1 fail.

Saved output: `check-repair-layouts-break-1792014017073-3553173.log`.

## repair-receipt-exit-break

Defect: Only posttool-skill exitAllow calls exit 2.

```sh
akrogon run-check --name repair-receipt-exit-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t '2[ac]:'
```

Result: exit 1. 2a and 2c fail at actual receipt exit; 0 pass / 2 fail.

Saved output: `check-repair-receipt-exit-break-1792014052977-3569921.log`.

## repair-failure-hook-exit-break

Defect: Only posttool-failure-skill exitAllow calls exit 2.

```sh
akrogon run-check --name repair-failure-hook-exit-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t '2h:'
```

Result: exit 1. 2h fails at actual failure-hook exit; 0 pass / 1 fail.

Saved output: `check-repair-failure-hook-exit-break-1792014053188-3570210.log`.

## repair-taskstop-exit-break

Defect: Only posttool-taskstop-skill exitAllow calls exit 2.

```sh
akrogon run-check --name repair-taskstop-exit-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t 'taskstop-'
```

Result: exit 1. synth and unknown fail at actual TaskStop exit; 0 pass / 2 fail.

Saved output: `check-repair-taskstop-exit-break-1792014053580-3570385.log`.

## repair-userprompt-exit-break

Defect: Only userprompt-controls exitAllow calls exit 2.

```sh
akrogon run-check --name repair-userprompt-exit-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t '3[ab]:'
```

Result: exit 1. 3a and 3b fail at actual userprompt exit; 0 pass / 2 fail.

Saved output: `check-repair-userprompt-exit-break-1792014054034-3570710.log`.

## repair-stop-hook-exit-break

Defect: Only subagentstop-skill exitAllow calls exit 2.

```sh
akrogon run-check --name repair-stop-hook-exit-break -- bun test ./.claude/hooks/tests/subagent-stop-completion.test.ts -t '2c:|effort-g:'
```

Result: exit 1. 2c and effort-g fail at actual SubagentStop exit; 0 pass / 2 fail.

Saved output: `check-repair-stop-hook-exit-break-1792014054382-3571085.log`.

## Reverted state

Every altered product/fixture-script file matches the committed repair head. Capture-verify has its normal H index flag. Current green selftest and timing run are recorded in the repair entry once complete.
