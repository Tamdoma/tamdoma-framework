Changed files and reasons: `.claude/hooks/pretool/pretool-skill.ts` adds the optional `outputs.scratch_dir` to the existing directory creation loop after Skill admission and before worker start. Tests, Write/Bash policy, and output-window behavior were not changed.

Tests run: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` succeeded. `akrogon run-check --name pbs-u2-target -- bun test --isolate ./.claude/hooks/tests/pretool-skill.test.ts` passed 52 tests with 0 failures, confirmed with `akrogon log`.

Known limitations: None known.

Unverified criteria: C2 was not verified end to end. A owns `bun test --isolate ./.claude/hooks/tests/batch-scratch-admission.test.ts`, so U2 did not run it.

```text
check pbs-u2-target: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/batch-scratch/per-batch-scratch/implementation/check-pbs-u2-target-1795641523844-1151239.log
```
