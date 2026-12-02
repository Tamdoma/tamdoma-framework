# Orchestrator paths are framework-owned

## Case

`resume-state-retention` added `produces.archive_path` (`/.spec/workspaces/[workspace]/orchestrator/resume-state-archive.md`) to `admin-create-resume-state`. `write-lane-reachability.test.ts` failed with `PATH_ALLOWLIST_REJECTED` even though `decideSpecPath` allows unmatched `.spec/` paths with an advisory.

## Evidence

`validate-spec-path.ts` `protectedCoreViolation` rejects any unmatched path whose family is in `FRAMEWORK_OWNED_FAMILIES`, which includes `orchestrator`. The fix was one `prefixedPattern` entry for `orchestrator/resume-state-archive.md` beside the existing `resume-state.md` entry.

## Learning

A skill `produces:` declaration under a framework-owned spec family (orchestrator, control-plane, etc.) is unreachable until the path is allowlisted in `validate-spec-path.ts`. Check `FRAMEWORK_OWNED_FAMILIES` before declaring new output paths under `.spec/`.

Applied 2026-12-01 by .claude/hooks/validation/validate-spec-path.ts:504-516 refuses the unallowlisted path at write time, and .claude/hooks/tests/write-lane-reachability.test.ts:258 fails a `produces:` declaration under hooks:selftest at merge verify
