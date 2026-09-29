# Brief: effort-failure-heal

## What
The effort-failure block in `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:49-68` ignores a recorded `mismatch` failure whose skill no longer carries an `effort` pin in the current skill registry, including a skill that no longer exists. A failure for a skill that still has a pin keeps blocking exactly as today.

## Why
Consumer installs already hold mismatch failures for inline skills. Once those skills lose their pin, a rerun neither sets nor clears the failure (`.claude/hooks/posttool/skill-completion.ts:294-306`), so without this change every Skill spawn stays blocked forever (#104).

## Credentials
None.

## Done-criteria
1. A hook test with a recorded `mismatch` failure for a fixture skill that has no `effort` pin shows an unrelated Skill spawn is allowed.
2. The same test shape with a skill that no longer exists in the registry allows the spawn.
3. The same test shape with a skill that still has a pin blocks the spawn with the current `effort-failure` message, and a same skill/phase/handoff rerun is still allowed.
4. A real `pretool-skill` hook invocation (`.claude/hooks/pretool/pretool-skill.ts`) against a temporary project whose hook state holds a mismatch failure for an unpinned skill allows the spawn. The command's stdout and exit code are saved to a file under the test's temp directory, and the implementation report names that path.
5. `effort-evidence.jsonl` records and hook-state entries are not deleted or rewritten by the fix.
6. `bun run hooks:verify` exits 0.
