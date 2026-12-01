---
name: admin-factory-update
model: claude-opus-5-5
description: |
  Single entry for framework updates. Runs the snapshot updater from the pull-only tamdomasource remote. Use --check for a read-only preview. A stopped run lists local edits; the stop output names the route for each. FRAMEWORK_UPDATE_ACCEPT (environment variable, never a flag) accepts local edits the release already covers and cannot be combined with --check.
lane: script
user-invocable: true
argument-kind: positional
argument-hint: "[--check] [--overwrite] [<release-ref>]"
---

# Admin Factory Update

Single entry. One command replaces every framework-owned path with the release snapshot. No other update skill is a step here.

## Command

```bash
bun run framework:update [--check] [--overwrite] [<release-ref>]
```

Default ref is `tamdomasource/release`. Exits are 0 done or no-op, 2 stopped with a local-edit list, 1 error.

## Flags

- `--check`: read-only preview. Prints planned `write:`/`remove:` operations, `unresolved-retired:` lines for kept files the releases once shipped but no longer match, the `local-edit:` list and `shared:` root-file outcomes, writes nothing beyond the fetch, never aborts a merge.
- `--overwrite`: completes a stopped run. Overwritten edits are listed in the commit body.
- `FRAMEWORK_UPDATE_ACCEPT` (environment variable, not a flag): accepts local edits the release already covers. The variable names a JSON file outside the consumer repository: a list of `{"path": "<path>", "reason": "<why the release covers it>"}` entries, one per covered path. Shared-root stops can never be accepted, and edits the release does not cover follow the `/seed-issue` instructions in the stop output. Cannot be combined with `--check`; combines with `--overwrite`, which takes the release version of every remaining stopped path — the commit body records the accepted edits under `Took the release for covered local edits:` and the rest under `Overwrote local edits:`.

## Stopped runs

Exit 2 prints the owned paths changed since the installed release. Read the stop output itself: it names the `FRAMEWORK_UPDATE_ACCEPT` route for edits the release already covers, the installed and incoming commits to compare, and which paths to seed. The list includes consumer files at paths the release newly ships; `--overwrite` takes the release version of those too.

When an update removes a root dependency the site itself uses, restore the site's own version spec from the site's history before it was changed to the release's value, then run `bun install`.

## Transition

Run your previous updater one last time before this release. An updater older than 01ddfdd047 (2026-09-26) cannot update itself: extract the release's `.claude/skills/admin-factory-update/scripts/` folder with `git show` into a scratch folder and run that copy once from the repo root. `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` are retired; `admin-schema-sync` and `admin-apply-framework-update` are superseded notices and `admin-fetchmerge/scripts/run-root-artifact-merge.ts` runs this updater and stops.
