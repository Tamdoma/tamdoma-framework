# Chart: hooks-reports-import

## Destination
The thirteen legacy hooks reports are drained: each is fixed, moot, out of scope with a reason, or handed off as a leaf, so the legacy folder never needs re-reading.

## Decisions So Far
- [import boundary](decisions/import-boundary.md): all eleven original reports kept; the two self-marked Fixed ones as record only. Two browser reports joined 2026-09-12, making thirteen.

Settled in mapping, both slots agree (2026-09-13, slots/map-merged.md): fixed on main are hooks-typecheck-toolchain (tsc pinned, present after `bun install`), async-agent-declared-output-window, pending-log-path-mismatch (residual normalizer removed in 6bef3e172) and open-tab-steals-focus (`background: true` since 88ffd25fe). Moot on the deleted Agent surface are output-window-lifetime and declared-output-window-blocks-versioning (`deliverable_path` removed, `deliverable_dir` root admits sibling snapshots). hooks-typecheck-cross-project-scope-leak is owned by the open leaf legacy-scripts-retirement/retire-issue-scripts, which deletes the bridge file.

## Open Decisions
None. Resolved 2026-09-13: bash-scan-crash (1a), skill-async-completion (2a), rule-load-integrity (3, fail closed), bootstrap-writes (4a), browser-cdp-setup (5, allow via a browser-core launch command), library-load-residual (6a), grouping (7a).

## Not Yet Specified
None. Leaf contracts written 2026-09-13.

## Out Of Scope
- forked-skill-worker-with-injected-libraries.md and rebuild-on-skill-lane.md: skill-lane redesign, not hooks.
- orchestrator-session-cost.md: cost report, hooks are a symptom source only.
- self-test-flake-issue-master-watchdog.md: issues/.scripts, not hooks.
- user-phase-agent-transcription.md: carried by hooks-selftest-green.
- `tsconfig.hooks.json` `moduleResolution: node` is deprecated by TypeScript 6 and removed in 7; `bundler` passes today. Change it when the toolchain bumps, not here.

## Territory map
slots/map-merged.md and slots/map-rebuttal-B.md (2026-09-13). Earlier forks in ../../closed/hooks-selftest-green/chart/slots/map-merged.md F6 and F7.

Handed off 2026-09-13
