# Chart: browser-core-path

## Destination
The browser tool lives in its own open-source repo `Tamdoma/blepsis` (chart blepsis-repo), linked from one checkout into Pi, Claude and Codex skills folders. The framework calls it from there, the hook allows that path and names the command, and `.claude/browser-core` leaves the framework and its consumers.

## Forks taken
- [adapter source](forks/adapter-source.md): standalone repo, renamed, linked into every agent; reverses L1
- [standalone](forks/standalone.md): blepsis, Tamdoma, MIT, fresh history, agents build v1; own chart blepsis-repo
- [framework link](forks/framework-link.md): `blepsis <op>` on PATH, hook allows and names it, claude-in-chrome kept, browser-core and dev-browser swept, updater removes, one release
- [fallback gate](forks/fallback-gate.md): claude-in-chrome behind a once-per-session `ask` prompt, denied in bypass and seats, chrome-cdp dropped, fixtures and history kept

## Open forks
- blepsis-repo handed off 2026-10-01 (blepsis install, ~/.blepsis/runtime, BLEPSIS_* env names).
- [profile rules](forks/profile-rules.md): L3 and L4 in the tool or in framework policy
- [indirection](forks/indirection.md): keep or close the unclassified `node $B` spelling

## Fog
- Whether any other machine has the old global install (adapter-source round 1, G2).

## Off route
- Building new browser features in the standalone repo. That is the tool's own roadmap.

## Territory map
See slots/map-merged.md and map-rebuttal-B.md.
