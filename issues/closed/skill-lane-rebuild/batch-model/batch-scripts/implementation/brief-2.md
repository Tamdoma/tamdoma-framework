# Brief 2: fork-concurrency probe

## 1. Goal

`probe-fork-concurrency.sh` plus the `test-fork-probe` skill fixture, implementing plan decisions D10–D11. The script cannot dispatch Skill calls itself (bash can't invoke the Skill tool), so it has a prepare/report split; live dispatch is additionally blocked in this worktree by `skill-invocation-non-canonical` (plan Limitation) — the probe's correctness is verified on synthetic timestamp logs.

## 2. Acceptance criteria

4. `probe-fork-concurrency.sh` dispatches N trivial forked probe skills in one message, records start and end timestamps per fork, and reports the observed concurrency. It also dispatches two dispatcher forks that each fork two workers and reports whether more than 2 ran at once. The result line format is `fork-concurrency <date> <claude-code-version> flat=<n> nested=<n>`, appended to `learnings/LESSONS.md` by the operator. The first run's result is recorded in this leaf's log.

Interpretation (plan D10): "dispatches" = `prepare` prints the exact dispatch block an agent executes; `report` computes observed concurrency from the timestamp logs the probe skill writes. The leaf log records the first-run outcome — in this worktree that is the documented `skill-invocation-non-canonical` blocker.

## 3. Read-first

- `issues/open/skill-lane-rebuild/batch-model/batch-scripts/plan.md` (D10, D11, Limitation)
- `.claude/hooks/infrastructure/skill-registry.ts` (`findSkillFiles` recurses `_shared`, so `_shared/test-fork-probe` registers)
- `.claude/hooks/scripts/scan-skill-shape.ts` `findSkillDirs` (filters `_shared` — probe escapes shape scanning)
- `.claude/skills/admin-activate-partner/SKILL.md` (frontmatter shape with `context: fork`)
- `.claude/hooks/tests/test-inject-context.ts` + harness (test pattern)
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

New files:
- `.claude/skills/_shared/test-fork-probe/SKILL.md` — frontmatter: `name: test-fork-probe`, `description` (one line, "internal concurrency probe" wording), `context: fork`, `allowed-tools: [Bash]` (Skill must be permitted for the nested dispatcher case). No `lane`, `model`, `effort`, `libraries`, `tools` fields. Body: read the `run-dir` file sitting next to this SKILL.md; write `start <epoch-ns>` to `<run-dir>/<name>.log` via `date +%s%N`, `sleep 2`, append `end <epoch-ns>`; the fork's `args` supplies `<name>`.
- `.claude/skills/_shared/scripts/probe-fork-concurrency.sh` — `set -eu`, two subcommands:
  - `prepare <run-dir> [N=6]`: `mkdir -p <run-dir>`; write the absolute run-dir path into `.claude/skills/_shared/test-fork-probe/run-dir`; print the dispatch block: one message with N `Skill(skill="test-fork-probe", args="flat-<i>")` calls, then one message with 2 dispatcher forks each invoking `Skill(test-fork-probe)` twice with `args="nested-d<j>-<i>"`.
  - `report <run-dir>`: parse `flat-*.log` and `nested-*.log` (`start <ns>`/`end <ns>` lines), sweep-line max overlap per group, print `fork-concurrency <YYYY-MM-DD> <version> flat=<n> nested=<n>`. Version: `claude --version 2>/dev/null | head -1`, fall back to `unknown`.
- `.claude/hooks/tests/test-fork-probe.ts` — tests: (a) `prepare` creates run-dir file and prints a block containing N flat + 2×2 nested dispatch lines; (b) `report` on fabricated logs (3 overlapping flat intervals, nested max 2) prints `flat=3 nested=2`; (c) `report` on empty run-dir prints `flat=0 nested=0`; (d) `bash -n` the script.

Edited: `package.json` — append `&& bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-fork-probe.ts` to `hooks:selftest` (after brief-1's append; if the chain doesn't yet contain test-batch-scripts.ts, append both in order).

## 5. Do-not

- Do not attempt a live Skill dispatch — `skill-invocation-non-canonical` blocks registered framework skills on the Skill lane in this worktree (plan Limitation). The probe's live run is recorded as blocked in the leaf log by B, not attempted by the worker.
- Do not put the probe skill at top level `.claude/skills/test-fork-probe/` — it would be caught by `scan-skill-shape` partition checks. `_shared/` is the designed location.
- Do not add `user-invocable`, `tools`, `model`, `effort`, or `lane` to the probe frontmatter — `contracts-verify` frontmatter checks stay clean by omission.
- Do not write to `learnings/LESSONS.md` — the operator appends the line (criterion 4).
- Return a mismatch with evidence instead of changing an interface; exception is a revised brief from B.

## 6. Ordered steps

1. Write `test-fork-probe.ts` first (red), run it, watch it fail.
2. Write `test-fork-probe/SKILL.md` and `probe-fork-concurrency.sh`. Run the test until green.
3. Append the test to `hooks:selftest` in package.json.
4. Run the Commands below; paste output in the report.

Advisory size: ~4 files, under 30 turns.

## 7. Commands

```
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-fork-probe.ts
```

## 8. Done-when, evidence and report

Criterion 4's script mechanics verified by the test file's green output; the live-dispatch blocker is a known limitation B records in the leaf log.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
