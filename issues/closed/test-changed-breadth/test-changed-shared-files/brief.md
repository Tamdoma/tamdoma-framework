# Brief: test-changed-shared-files

## What
`.claude/workflow/scripts/run-test-changed.ts` stops selecting all leaf scripts for changed paths it can account for:
- A checked skip list of paths no leaf script reads (alongside `NON_CHANGE_PREFIXES`).
- File-level entries for shared files mapping each to the scripts that read it, kept honest by a reference check that recomputes each script's reads. A read the check cannot resolve to files (computed path, directory walk, glob, subprocess) counts as reading everything under the resolvable root, or the whole repo when none resolves, so it can only widen selection (A,B,C).
- `package.json`: a change limited to editing or adding `scripts` entries selects those scripts and the scripts that reach them; a removed or renamed entry, or any other `package.json` change, still selects all (B).
- `.claude/hooks/checksums.json` changed together with hook files selects what those hook files select; changed alone it selects all (C).
Subset selections keep adding `always` owners as today. Any changed path still unaccounted for selects all. Merge keeps one full `framework:verify`.

## Why
Replaying today's selector over 143 leaves merged Oct 1 to 12 selected all 138 scripts for 125 (87%). Top triggers: `package.json` 48 leaves, `.claude/hooks/checksums.json` 30, `.claude/workflow/scripts/contracts-verify.ts` 13, `.claude/skills/_shared/scripts/batch-lane.ts` 10, `.claude/docs/validation.md` 11.

## Done-criteria
1. A change to a skip-listed path alone selects only `always` owners, and the reference check fails when a leaf script reads a skip-listed path.
2. A change to a mapped shared file selects the scripts whose reads reach it plus `always` owners (C); adding a script that reads that file without updating its entry makes the reference check fail; a script reading through an unresolvable path is selected for any change under that path's root.
3. A `package.json` change editing one `scripts` entry selects that script, the scripts reaching it and `always` owners; removing an entry or changing a dependency version selects all.
4. `.claude/hooks/checksums.json` changed with one hook file selects what that hook file alone selects.
5. The reference check runs inside `framework:verify:cheap`, so the blocking `cheap` check fails on a stale entry (C).
6. Replaying the selector over these 27 solo merged ranges (base..tested top, framework history) selects all 138 in at most 13 of them (A, frozen list, C):
- page-measure-full-id: 5cb74c3c6002..4584cf7cb3f0
- audit-errors: 4584cf7cb3f0..279180f213b6
- selected-check: 279180f213b6..1c45d4bb0a6a
- cheap-checks: 1c45d4bb0a6a..ac40f01aeb9f
- dist-capture-disk: ac40f01aeb9f..7dcec04b8840
- spawn-deadlines: 7dcec04b8840..a9253998a403
- fail-fast: a9253998a403..35bd4ce02db8
- recording-consumers: 36da94713f93..b98039b3297d
- root-influence: 57e4c56826f4..ee8255d11184
- copyfile-install: ee8255d11184..2ac1af1cbbe3
- rejects-assert: ff3d9e51fc79..dbcdcd470f41
- spec-restore: dbcdcd470f41..75e656fcf435
- prereq-fails: 75e656fcf435..1b6d510afbb0
- formspark-build-wiring: 1b6d510afbb0..d47c84b03cd9
- checkout-sensor: d47c84b03cd9..9a3e8312dfec
- copy-rules: 9a3e8312dfec..24375747c617
- source-fields: 5a7718c10d99..d7e27f79e1dc
- probe-waits: d7e27f79e1dc..349c15739585
- playback-to-core: 349c15739585..1a9e863f6d84
- motion-probe-lane: 1a9e863f6d84..f325a605ce63
- parallel-selftest: 58df9333cbae..23cd3d8c949a
- audit-phase-inputs: 23cd3d8c949a..2e5b2aaf3a37
- backlink-run-identity: 2e5b2aaf3a37..1b8d3a4373f3
- host-reminder-delivery: 1b8d3a4373f3..c4d58d025807
- promotion-without-git: c4d58d025807..db34a05bba10
- step-commit-baseline: bd562668dea9..9ac6e93c798e
- skip-advances-phase: 9ac6e93c798e..da66df6ac117
