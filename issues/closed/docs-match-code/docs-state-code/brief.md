# Brief: docs-state-code

## What

Three lines in the framework's own pages are corrected to match the code:

- `.claude/skills/AREA.md`: the `site-package-render.ts` sentence stops quoting "renderer 1.14.x" and says the package renders on the site's resolved renderer, naming `resolveRendererVersion` in `dev-render-satellite/scripts/render-sites.ts` as where it is chosen: an active `renderer_upgrade` pin, else the build record's version, else `RENDERER_VERSION` for a site with neither. No version number is written for this statement.
- `.claude/hooks/README.md`: the `pretool-bash-lease.ts` tree line stops saying "non-blocking". It says the hook refreshes the session lease and can block a command: any forked command whose text names `select-mockup.ts` or `approve-checkpoint.ts`, and a forked worker's Bash or Monitor command the worker command rule refuses.
- `.claude/docs/architecture.md`: the Core Layout tree drops the `services/` line under `.claude/`.

## Why

Tamdoma/tamdoma-framework#1085. Agents use these pages to find files and to know which hooks can stop a command. On origin/main the AREA.md line says 1.14.x while `RENDERER_VERSION` is 1.19.0, the README calls a hook that calls `exitBlock` non-blocking, and the layout lists a `.claude/services/` folder that is not tracked.

## Done-criteria

1. `.claude/skills/AREA.md` describes `site-package-render.ts` as rendering on the site's resolved renderer, chosen by `resolveRendererVersion` in `render-sites.ts`, with `RENDERER_VERSION` named only as the version for a site with no upgrade pin and no build record, and no renderer version number in that statement. The reviewing seat reads the line beside `resolveRendererVersion` at the leaf head.
2. `.claude/hooks/README.md` describes `pretool-bash-lease.ts` as refreshing the session lease and blocking any forked command whose text names `select-mockup.ts` or `approve-checkpoint.ts` and forked worker commands the worker command rule refuses, and the word "non-blocking" is gone from that line. The reviewing seat reads the line beside `pretool-bash-lease.ts` (`refuseCommand`, `main`) at the leaf head.
3. `.claude/docs/architecture.md` Core Layout lists no `.claude/services/` folder, and `git ls-files .claude/services` at the leaf head is empty.
