# Chart: renderer-release-1-0-1

## Destination
A frozen renderer release 1.0.1 carries the merged tight-list fix, new network builds select it, and live-replay's live run clears the network-build audit.

## Forks taken
- [owner](forks/owner.md): satellite-render side owns a new frozen release through `freeze-renderer.ts`, as a new leaf because satellite-build and render-tight-lists are merged.

## Open forks

## Fog

## Off route
- Editing or re-freezing `renderers/1.0.0/`. Q43 freezes every released version and the directory is never edited.
- A live-replay driver knob that renders from source. `--dev-source` writes no build records, which live-replay C1 requires.
- Reopening merged leaves. akrogon treats merged as terminal.
Handed off 2026-09-28
