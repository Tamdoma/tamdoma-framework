---
name: test-fork-probe
description: Internal concurrency probe that timestamps fork start and end for the fork-concurrency report.
context: fork
allowed-tools: [Bash, Skill]
argument-kind: positional
---

# test-fork-probe

Internal concurrency probe. The fork's `$ARGUMENTS` supply a single `<name>` used as the log filename.

**Dispatcher branch:** when args match `dispatcher-d<N>`, invoke these two Skill calls in ONE message, write no timestamp log, then stop:

- `Skill(skill="test-fork-probe", args="nested-d<N>-1")`
- `Skill(skill="test-fork-probe", args="nested-d<N>-2")`

**Worker branch** (all other args):

1. Read the run directory path from the `run-dir` file sitting next to this SKILL.md:
   `cat "$(git rev-parse --show-toplevel)/.claude/skills/_shared/test-fork-probe/run-dir"`
2. Write the start timestamp: `date +%s%N` as `start <epoch-ns>` into `<run-dir>/<name>.log`
3. `sleep 2`
4. Append the end timestamp: `date +%s%N` as `end <epoch-ns>` to the same log file

Do nothing else. Report only the log path written.
