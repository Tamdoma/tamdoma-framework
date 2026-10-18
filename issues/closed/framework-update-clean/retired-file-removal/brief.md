# Brief: retired-file-removal

## What
`bun run framework:update` removes a framework file that a published release shipped and a later release dropped, on every update, whether or not the consumer carries the installed-release marker. One rule decides it. A candidate is a path tracked at the consumer's HEAD, absent from the incoming release, outside the installed-owned set, outside the protected and shared paths, and present at the same path in some published release tree on the first-parent chain from genesis to the incoming release. A candidate whose exact path, mode and blob matches one of those shipped entries is removed. A candidate with no exact match is kept and named in the preview as an unresolved retired path.

## Why
Markerless adoption removes nothing retired, and once the marker exists those leftovers sit outside every installed and incoming tree, so no later update sees them (#255, and `test/markerless-pre-adoption-untouched.fixtures.ts` pins that behavior today). Stale framework files pile up in consumers with no way out except removal by hand.

## Done-criteria
1. A markerless consumer holding an unedited file that an older published release shipped and the incoming release dropped has that file removed by the update, while a consumer-authored file in the same folder stays.
2. A consumer that already carries the marker and still holds such a leftover from an earlier markerless adoption has it removed by its next update, including an update to the release it is already on, and a second run after that changes nothing.
3. A candidate whose content or mode differs from every shipped entry at its path stays in place, with or without uncommitted changes, `--overwrite` does not remove it, and the preview names it as an unresolved retired path. (A)
4. A candidate whose committed entry matches a shipped entry but whose worktree copy has uncommitted changes stops the update with the existing dirty refusal before anything is written.
5. Paths under the marker, top-level `.spec` and `issues`, and the shared root files are never candidates, and a path that exists only in consumer history is never removed.
6. Files the installed release owns keep today's behavior: an unedited retired one is removed, an edited one stops the update as a local edit, and `--overwrite` removes it.
7. `bun run framework:update --check` lists every removal this rule plans before anything changes.
