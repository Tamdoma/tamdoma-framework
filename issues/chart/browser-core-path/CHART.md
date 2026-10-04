# Chart: browser-core-path

## Destination
The browser tool lives in its own open-source repo `Tamdoma/blepsis` (chart blepsis-repo), linked from one checkout into Pi, Claude and Codex skills folders. The framework calls it from there, the hook allows that path and names the command, and `.claude/browser-core` leaves the framework and its consumers.

## Forks taken
- [adapter source](forks/adapter-source.md): standalone repo, renamed, linked into every agent; reverses L1
- [standalone](forks/standalone.md): blepsis, Tamdoma, MIT, fresh history, agents build v1; own chart blepsis-repo
- [framework link](forks/framework-link.md): `blepsis <op>` on PATH, hook allows and names it, browser-core and dev-browser swept, updater removes, one release
- [fallback gate](forks/fallback-gate.md): blepsis default with a clone-and-install message, framework ignores claude-in-chrome, agents without blepsis use their harness default, scripts fail loudly, chrome-cdp dropped, fixtures and history kept
- [profile rules](forks/profile-rules.md): no framework profile guard, no framework personal-tab route, leaf inventories the blepsis CLI surface it consumes
- [indirection](forks/indirection.md): variable-built calls stay unclassified and documented, exact `blepsis` token only, direct script runs blocked under node and bun

## Open forks
- blepsis-repo handed off 2026-10-01 (blepsis install, ~/.blepsis/runtime, BLEPSIS_* env names).

## Fog

## Off route
- Building new browser features in the standalone repo. That is the tool's own roadmap, including the operator's planned blepsis rewrite and agent profile and email.
- Other machines with the old global install (former Fog G2). The release note's install step covers them (fallback-gate round 2, 2a).

## Territory map
See slots/map-merged.md and map-rebuttal-B.md.

Handed off 2026-10-04
