# Design: release-only-history

## Binding decisions, verbatim

From akrogon issues/chart/issues-retention/forks/release-history.md `## Taken` (A's pick under Semi-autopilot, 2026-12-05):

new release commits take only the previous release as parent, main SHA kept in the message; at the rewrite moment the existing chain is rebuilt from its own release trees with release-only parents, keeping first-parent shipped-file comparisons; the client updater narrows the fetch, the first fetch and unshallow to `release`, rewrites an existing wildcard refspec and prunes other `tamdomasource/*` refs; the rebuilt tip ships an old-to-new SHA map so `RELEASE_GENESIS` and `.claude/installed-release` migrate in one update without treating client edits as factory originals; no legacy chain is kept on origin (C). Proof: a fresh client, an old marked client with local edits and a markerless client each update twice from a rebuilt chain, the old client's first wildcard fetch included (D), and none ends holding main.

Correction 2026-12-05 (A, from final checks B7, C2, D F5), verbatim: (a) the mapped marker SHA is used only for reading trees; the post-abort comparison keeps the raw on-disk marker (`run-factory-update.ts:1048-1058`), and `loadReleaseTrees` (`:260-280`, used by `default-browser-policy.ts:415`) applies the map. (b) Other `tamdomasource/*` refs are deleted with `git update-ref -d` (fetch `--prune` does not touch refs outside the narrowed refspec), and after the first narrowing the updater runs `git gc --prune=now` once, so a client whose old runner already fetched main ends holding no main-only object. (c) A client whose updater predates the release-runner handover (`:802`) cannot migrate itself: N6 records each client's updater generation and such clients get an operator cutover step.

Correction 2026-12-05 #2 (A, from leaf reviews B F1-F4, C, D F6-F8): (a) rebuilt historical release trees stay byte-identical; the old-to-new map is a file on main under `.claude/skills/admin-factory-update/scripts/` (the only folder `runReleaseRunner` extracts, `run-factory-update.ts:29,797`), committed at the rewrite step, so every later release carries it (B,C,D). (b) A root release built with no previous release has no parent (C). (c) The updater cleans only framework-owned refs: it sets `tagOpt --no-tags`, rewrites the refspec, deletes other `tamdomasource/*` refs with `update-ref --no-deref -d`, fetches, and expires the `tamdomasource/*` reflogs, only after the update commit that writes the new marker; it runs no forced `gc --prune=now`, so client-owned unreachable work keeps Git's default prune window (B,C,D). The proof is that no ref or reflog reaches a known main-only blob. (d) An old client with local edits first refuses as today, keeping marker and edit, then migrates after the existing operator resolution (D).

Reason: removes both leak paths; `.gitignore` reaches neither. Rejected: narrow fetch only; orphan snapshot or tarball; legacy ref on origin.

Off route: the website's own `main` history (client-owned) is not changed here.

Charting proof (issues/chart/issues-retention/forks/release-history.md Findings): a release-only refspec fetch against the real origin was accepted and created only `refs/remotes/tamdomasource/release`.

~/.akrogon/current/skills/chart-issues/assets/standing-design.md: own tests on the existing admin-factory-update fixture harness with real git repos; no live origin call during the leaf. Fixtures that pin the main parent, the wildcard fetch or the literal genesis (`release-strip.fixtures.ts`, `fixture-harness-proof.test.ts`, `framework-history/history-read-parity.fixtures.ts`, `refusals.fixtures.ts`, `genesis.fixtures.ts`, `framework-history/bun-pin-drop.fixtures.ts`) are false expectations after this change and are updated with their reason.

## Leaf architecture

- Owned: `.claude/skills/admin-factory-update/scripts/release-build.ts` (`buildReleaseCommit` parents, new rebuild entry point and map output), `run-factory-update.ts` (`ensureRemote` refspec rewrite and ref prune, fetch at the first-fetch, regular and unshallow sites, marker and genesis migration through the map, `runReleaseRunner` order), `loadReleaseTrees` and its caller in `default-browser-policy.ts`, their tests and fixtures.
- `runReleaseRunner` runs the incoming release's updater before reading the installed marker; the map and refspec rewrite ride in the rebuilt tip. The map lives under `.claude/skills/admin-factory-update/scripts/`, the only folder `runReleaseRunner` extracts, and is carried by `release-build.ts` from main's tree. Open for the plan: how `readShippedTuples` reads first-parent history on the rebuilt chain.
- `.github/workflows/release-branch.yml` calls `release-build.ts`; its behaviour on push is unchanged apart from the parent list.
- Excluded: running the rebuild on origin, committing the map on main, force-pushing `release`, client cutover runs, and any forced prune of client objects: operator steps in akrogon issues/chart/issues-retention CHART.md Pending steps.
