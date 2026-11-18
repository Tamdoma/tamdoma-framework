# Final-shape check D: state-field-fixes, round 3

Two traps. No [r3] line conflicts with the code or the signposts. The `checkManifestRule` line (Q4) holds against the function as read.

## P1 · Q2 "page path and `evidence_path` ... both come from the request manifest unit": the two fields use different path bases

`unitFor` in .claude/skills/write-satellite-content/scripts/prepare-briefs.ts writes:

- `path: siteId + '/04-content/pages/' + slug + '.md'`, relative to the manifest's `output_dir` (`'/' + relBase`).
- `evidence_path: rel + '/04-content/evidence/' + slug + '.json'` with `rel = relBase + '/' + siteId`, already repo-relative, the same form as `spec_path`.

`unitPathOf` (unit-outcomes.ts) joins `resolveOutputDir(manifestDir, manifest.output_dir)` onto `path`. An implementer who resolves `evidence_path` "the same way" gets `<output_dir>/<relBase>/<site>/...`, a file that never exists. `domainCheck` would then report every page unit as missing its evidence, and no satellite batch could close.

Correction: `evidence_path` is read as a declared repo path, the way `inputPathsOf` reads `spec_path`, with no `output_dir` join. The good-case test must use a manifest whose `output_dir` is not the repo root, so a doubled prefix fails it.

## P2 · Q2 "the leaf adds it there" (`content-writing` in `entry_phases`): the list is pinned in three more places

- `.claude/workspaces/seo/satellite-network/test/v2-entry-phases.test.ts` asserts `frontmatter.entry_phases` equals a fixed `EXPECTED_ENTRIES` list (`toEqual`).
- The prose paragraph under the frontmatter of `.claude/workspaces/seo/blueprints/satellite-network-v2.md` ("returning operators may re-enter at any declared `entry_phases` entry (...)") repeats the six names.
- `.claude/workspaces/seo/satellite-network/runbook.md` and `.claude/skills/admin-select-blueprint/SKILL.md` also mention entry phases. I did not read whether they list the names.

`.claude/workflow/scripts/test-satellite-network-blueprint.ts` comments "Entry is the rework path: whatever entry_phases declares must resolve" and checks each entry, so a new entry is also exercised there.

Correction: the leaf line names the test and the prose list as part of the same diff, and its done-criterion includes `v2-entry-phases.test.ts` and `test-satellite-network-blueprint.ts` green with the seventh entry. Under signpost 4a the `toEqual` list should change with the frontmatter, not be loosened.
