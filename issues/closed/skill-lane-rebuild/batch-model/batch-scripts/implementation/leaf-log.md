# Leaf log: batch-scripts

## Probe first run (done-criterion 4)

`probe-fork-concurrency.sh` was not run live in this worktree. `skill-invocation-non-canonical` (`.claude/hooks/infrastructure/enforcement/rules/skill-invocation-non-canonical.ts`, still registered) blocks every Skill-tool invocation of a registered framework skill, and `test-fork-probe` registers via `findSkillFiles` recursion into `_shared`. The blocker lifts when `skill-dispatch-rule` merges (it deletes the rule). The probe can also run in a consumer repo whose installed framework predates the rule — the D&R website repo's hooks copy lacks it.

Script mechanics verified instead: `prepare` writes the fixture `run-dir` file and prints the flat (N) + nested (2×2) dispatch block; `report` computes max overlap from fabricated timestamp logs (`flat=3 nested=2` on synthetic input, `flat=0 nested=0` on empty). The `fork-concurrency` LESSONS.md line waits for a post-`skill-dispatch-rule` run.

## Notes

- `test-hooks-selftest-sandbox-wiring.ts` pins the exact `hooks:selftest` chain; both new test files were added to `SANCTIONED_ADDITIONS` in chain order.
- `inputs.batch_id` must be an integer in the assignments file (emitted via `jq --argjson`).
- Repair handoffs point `inputs.manifest_path` at the repairs file itself; there is no separate manifest in the repair flow.
- `sync-manifest.sh` keeps the two-space-indented `path:`/`status:` unit layout convention of the script it replaces.
- `date +%s%N` is GNU date; the probe skill needs GNU coreutils on the machine that runs it.
