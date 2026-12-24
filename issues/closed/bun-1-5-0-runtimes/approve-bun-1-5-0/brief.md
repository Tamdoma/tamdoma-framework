# Brief: approve-bun-1-5-0

## What

Every frozen renderer accepts Bun 1.5.0, and the framework's checks pass on it.

## Why

This machine runs Bun 1.5.0. Main is red on it (#1091), so nothing can land.

## Done-criteria

1. Every `renderers/<v>/runtimes.json` lists 1.5.0 next to the versions it already lists, written by the expectations sweep after each recorded render reproduced on 1.5.0.
2. The save-check tests from #1091 pass on Bun 1.5.0.
3. The two process-group signal tests pass on Bun 1.5.0 with their expectations unchanged.
4. Every `framework:verify` stage passes on Bun 1.5.0.
