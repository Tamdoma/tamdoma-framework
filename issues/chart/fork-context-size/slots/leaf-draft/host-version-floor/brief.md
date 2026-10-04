# Brief: host-version-floor

## What
Before a framework skill starts, the Skill pretool hook reads the running Claude Code version from the parent session transcript and refuses the skill when it is below the floor 2.1.280, with a reason naming both versions.

## Why
Paged injection is proven only from 2.1.280 on (scope 19a). Below it the fork could start with missing or persisted context. The floor exists today only inside the effort guard.

## Done-criteria
1. A Skill call whose parent transcript's latest version-stamped line is below 2.1.280 is refused before the worker starts, and the reason names the running version and 2.1.280.
2. A Skill call at 2.1.280 or any newer version passes this check.
3. Transcript lines without a version stamp (such as `queue-operation`, `last-prompt`) are skipped. A parent transcript with no version-stamped line at all is refused with a reason saying the running version could not be read. (A,B,C)
4. The floor is the single constant `HOST_VERSION_FLOOR` in `hooks/infrastructure/effort-guard.ts`, used by both the effort guard and this check. `claude --version` is not called.
