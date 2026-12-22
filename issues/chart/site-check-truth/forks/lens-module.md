# The static server under Node (#1083)

## Question

Q1. How does `static-http.mjs` load under Node?
Research: better-than-training, root `package.json` `"type": "commonjs"`, `verify-first-paint.js` load hook, and runs in a full scratch copy, 2026-12-17. The hook copy exists in one gate and not in the other.
- 1a. `integrations/lens/package.json` holding `{ "type": "module" }`, and delete the load hook. Cost: one small file.
- 1b. Move the type table to JSON. Cost: the dependency moves in four fingerprints and five test copies.
- 1c. Rename the table to `.mts`. Cost: about 25 references.
- 1d. Copy the load hook into the second gate. Cost: two copies of a workaround.
- 1e. Support Bun only. Cost: the script's own first line asks for Node.

## Findings

- slots/merged/map.md P20 to P22 and its evidence line. B asked for 1b in its map and raised nothing against 1a in the rebuttal.

## Charting proofs

2026-12-17, local, free, a full `git archive` of 09af4f9289 in scratch.

- Before: `node -e "import('./.claude/skills/_shared/libraries/static-http.mjs')"` fails with "does not provide an export named 'LENS_MOCKUP_CONTENT_TYPES'".
- After adding the file: the import works on Node 24.21.0, Node 26.13.1 and Bun 1.4.5.
- `tsconfig.hooks` and `tsconfig.skills` typecheck print the same result before and after (one existing error in the hooks project, a package missing from the scratch copy). 96 lens and static-http tests pass before and after.

Limits: the load hook in `verify-first-paint.js` was not removed in the copy, and no Lighthouse run was made.

## Taken

A's pick under Full autopilot, 2026-12-17, not operator words: 1a, by signpost 3a. The load hook and its comment in `verify-first-paint.js` are deleted.

Rejected: 1b, 1c, 1d, 1e for the costs above.
