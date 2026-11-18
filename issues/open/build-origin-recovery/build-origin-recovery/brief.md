# Brief: build-origin-recovery

## What

When `resolveGateDistRootUncached` in `verification-gates.ts` finds no readable `.build-published.json`, its `GATE_DIST_ROOT_FOREIGN_BUILD` refusal says no build record was found, that the build-origin integration writes it when a build finishes, and names the repair: install `kit/README.md` section `Existing-site canonical repair` step 3 if it is missing, then rebuild. The stale-record refusal stays a separate branch. (B)

## Why

Seed #677, refusal half (the page-map half is off route and #677 stays open). On a site set up before the build record existed, every dist-bound gate refuses with "has no .build-published.json record" and names no way out, so the walk parks and work moves outside the framework. The repair already exists in the kit README and needs only Node built-ins.

## Done-criteria

1. A dist-bound gate on a project with no readable `.build-published.json` is refused with `GATE_DIST_ROOT_FOREIGN_BUILD`, and the refusal names the missing record, `kit/README.md` `Existing-site canonical repair` step 3 to install if missing, and a rebuild.
2. A project whose record predates the dispatch window is refused by the stale-record branch, which does not name the install step.
3. A project whose record is written by `pattern-build-origin.cjs`'s `astro:build:done` hook after the dispatch window opens passes the same gate's `dist_root` binding. (D,E)
