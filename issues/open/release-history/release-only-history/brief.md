# Brief: release-only-history

## What

`release-build.ts` makes each new release commit with only the previous release as parent, or none for a first release, keeping the main SHA in the message. A rebuild entry point turns an existing release chain into a release-only chain whose commits hold byte-identical trees in the same first-parent order, and writes an old-to-new SHA map as a file under `.claude/skills/admin-factory-update/scripts/` for the operator to commit on main at the rewrite step, so every later release carries it. The client updater (`run-factory-update.ts`) narrows the `tamdomasource` remote to `release`: it sets `tagOpt --no-tags`, rewrites an existing wildcard refspec, and fetches only `release` on the first fetch, regular fetches and unshallow. Only after the update commit that writes the new marker, it deletes other `refs/remotes/tamdomasource/*` refs with `update-ref --no-deref -d` and expires the `tamdomasource/*` reflogs; it runs no forced prune. It reads trees for `RELEASE_GENESIS` and `.claude/installed-release` through the map, including in `loadReleaseTrees`, while the post-abort comparison keeps the raw on-disk marker. Running the rebuild on origin and the client cutover are operator steps at the history rewrite, outside this leaf. (A,B,C,D)

## Why

Client repos download all of framework's `issues/` history: each release commit has main as a parent (`release-build.ts:113-114`) and the updater fetches every framework branch (`run-factory-update.ts:924`). `tamdoma/website/.git` is 713 MB, about 469 MB of it framework issue files. `.gitignore` reaches neither path.

## Done-criteria

1. A release commit built by `release-build.ts` from a fixture main has exactly one parent, the previous release, and its message names the main SHA; a first release has no parent (own test). (A,C)
2. The rebuild entry point, run on a fixture chain whose commits have main parents, produces a chain whose commits have release-only parents and trees byte-identical to the old chain's in first-parent order, and a map file naming every old release SHA (own test). (A,B,C,D)
3. On a fixture origin holding the rebuilt chain, the map on main and a main branch with a main-only blob under `issues/`: a fresh client, a markerless client and an old client whose marker names an old-chain SHA each run the updater twice; afterwards each holds no `refs/remotes/tamdomasource/*` ref other than `release`, no ref or reflog reaching the main-only blob, and a marker naming a new-chain SHA (own test on the existing admin-factory-update harness). (A,B,C,D)
4. The old client starts from today's wildcard refspec, an existing `tamdomasource/HEAD` symref and a `tamdomasource/release` reflog holding the old chain, with the old runner's fetch of main included; after its updates it ends as in criterion 3 (own test). (B,C,D)
5. An old client with local edits to factory files: its first update refuses as today and keeps the old marker and the edit; the default-browser-policy hook's `loadReleaseTrees` still loads release trees on it; after the existing operator resolution it migrates and a repeat update succeeds (own test). (B,C,D)
