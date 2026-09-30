# Intake: legacy-update-adoption

## Scope
Pre-release consumers on the legacy fetchmerge updater reach the snapshot updater and adopt a release without manual merges. One standalone issue, completion owner for #107. Shim repair and first adoption stay in one acceptance.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#107
- Operator: 2026-09-30 chart-issues note "3 new issues pulled about the /admin-factory-update settings. Let's chart it out. Use slot B (codex, already exisiting as a pane)."

## Source: Tamdoma/tamdoma-framework#107
# Legacy-to-snapshot updater transition fails for older consumers: shim positional error and unmatched-overlap refusals

Source: Tamdoma/tamdoma-framework#107
URL: https://github.com/Tamdoma/tamdoma-framework/issues/107

Unverified intake.

## Observation
Two failures on the documented transition path ("Run your previous updater one last time before this release") when updating consumer Stopsol from `3bef508e` to release `2ea28369923436a4f91a6fd8a61451f1eb28f236`.

1. The legacy `admin-fetchmerge` step 6 runs `bun .claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts "$pre_merge_sha" "$upstream_sha"`. After the merge, that script is the forward shim to `admin-factory-update/scripts/run-factory-update.ts`, which accepts one positional ref. It exits 1 with:
   ```
   Too many positionals: 37ca7c8d231cb6d030451097d692de0b79b553c5
   ```
2. Running the new updater directly (`run-factory-update.ts --check`, default ref `tamdomasource/release`) on the pre-merge tree, which had no `.claude/installed-release` marker, printed 614 `refusal: <path> unmatched-overlap` lines and exited 1. Examples: `.claude/hooks/index.ts`, `.claude/hooks/pretool/pretool-skill.ts`, `.claude/docs/architecture.md`. The consumer's framework files came from main-lineage commits, and `RELEASE_GENESIS` (`b8026b2b4`) is not an ancestor of the consumer HEAD, so no HEAD blob matched a shipped release tuple. `--overwrite` doesn't clear these because they are exit-1 refusals.

## Location
Framework update transition: `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` (forward shim) and `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (markerless provenance path).

## Reproduction
1. Use a consumer whose framework predates the release branch (no `.claude/installed-release`, genesis not in history).
2. Either run legacy `admin-fetchmerge` against `tamdomasource/release` and reach the connector step, or run `run-factory-update.ts --check` directly.
3. Observe "Too many positionals" or 614 `unmatched-overlap` refusals.

## Expected behavior
Not provided.

## Urgency
Blocks older consumers from adopting the snapshot updater through either path.

Known workaround: run the legacy merge by hand (`git merge <release sha> --allow-unrelated-histories -X theirs --no-commit --no-ff`, take upstream for deleted-skill conflicts, keep `.spec/` ours). Take the release `package.json`/`bun.lock` when the consumer has no edits to them, check with `bun install --frozen-lockfile --ignore-scripts`, and commit. Then `bun run framework:update` runs clean and writes the marker.

## Source: operator 2026-09-30
3 new issues pulled about the /admin-factory-update settings. Let's chart it out. Use slot B (codex, already exisiting as a pane).

## Agent findings
See slots/map-merged.md F2, F3 and slots/map-rebuttal-B.md. Shim forwards both legacy positionals (run-root-artifact-merge.ts:8-10); runner accepts one (run-factory-update.ts:100-104). Two legacy generations: fe45d4f0 merges tamdomasource/release; older consumers (clinique-la-roya admin-fetchmerge/SKILL.md:39-57) merge tamdomasource/main. A main incoming tree carries issues/ and is refused as reserved before the paused-merge check (run-factory-update.ts:642-647, 249-254, rebuttal R1). Markerless provenance accepts only blobs on release first-parent history back to genesis b8026b2b (:16, :493-543, :306-322). Seven local markerless legacy consumers: Arimed, flexadur, 360Wellness, corporate-site, north-fork-radiance, clinique-la-roya, SafiraMD. Stopsol already applied the manual workaround (HEAD ec6fdf455, marker 2ea28369). The transition fixture never exercised the two-SHA route (test/transition-five.fixtures.ts:120-138).
