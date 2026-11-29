---
name: admin-factory-update
model: claude-opus-5-5
description: |
  Single entry for framework updates. Runs the snapshot updater from the pull-only tamdomasource remote. Use --check for a read-only preview. A stopped run lists local edits; send the diff with /seed-issue, then rerun with --overwrite.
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

## Stopped runs

Exit 2 prints the owned paths changed since the installed release plus `Run /seed-issue with the diff, then rerun with --overwrite`. The list includes consumer files at paths the release newly ships; `--overwrite` takes the release version of those too. Send the diff first so the fix lands upstream, then rerun with `--overwrite`.

When an update removes a root dependency the site itself uses, restore the site's own version spec from the site's history before it was changed to the release's value, then run `bun install`.

## Transition

Run your previous updater one last time before this release. An updater older than 01ddfdd047 (2026-09-26) cannot update itself: extract the release's `.claude/skills/admin-factory-update/scripts/` folder with `git show` into a scratch folder and run that copy once from the repo root. `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` are retired; `admin-schema-sync` and `admin-apply-framework-update` are superseded notices and `admin-fetchmerge/scripts/run-root-artifact-merge.ts` runs this updater and stops.
