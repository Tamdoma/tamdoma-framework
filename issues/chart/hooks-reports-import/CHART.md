# Chart: hooks-reports-import

## Destination
The legacy hooks reports under `issues/open/*.md` are imported as chart intake with provenance, so later charts can drain them without re-reading the legacy folder.

## Decisions So Far
None.

## Open Decisions
- [import boundary](decisions/import-boundary.md): confirm the eleven-report set and how the two self-marked Fixed reports are treated.

## Not Yet Specified
- browser-cdp-launch-policy.md and open-tab-steals-focus.md joined 2026-09-12 (browser-policy.ts is a hook surface).
- Grouping of the imported reports into issues and leaves. Each report needs its own grill; likely clusters from a first read: typecheck project scope (2 reports), async Agent lifecycle and declared-output window (4 reports), Bash pre-enforcement and .spec write lanes (2 reports), library injection (1), dangling rule imports (1), activation ordering (1).

## Out Of Scope
- forked-skill-worker-with-injected-libraries.md and rebuild-on-skill-lane.md: skill-lane redesign, not hooks.
- orchestrator-session-cost.md: cost report, hooks are a symptom source only.
- self-test-flake-issue-master-watchdog.md: issues/.scripts, not hooks.
- user-phase-agent-transcription.md: carried by hooks-selftest-green.

## Territory map
See ../hooks-selftest-green/slots/map-merged.md forks F6 and F7.
