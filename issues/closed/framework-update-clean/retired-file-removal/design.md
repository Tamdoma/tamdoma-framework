# Design: retired-file-removal

## Binding decisions, verbatim

### Retired files (Q1: How does framework:update remove retired framework files?)
2026-10-17, A's pick under autopilot (not an operator answer), after [forks-merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md):
1. One idempotent rule runs on every update, markerless or stamped, with no separate repair pass and no migration state (A,B).
   1. Candidates are paths tracked at HEAD, absent from the incoming release, outside the installed-owned set, outside the protected and shared paths, and present at the same path in some published release tree on the first-parent chain from genesis to incoming (A,B, precedence per B R3).
   2. A candidate whose exact path, mode and blob matches a shipped tuple is removed. A candidate with no exact match is kept and named in the preview as an unresolved retired path, and `--overwrite` does not remove it (A,B, scope per B R4).
   3. A dirty candidate meets the existing dirty refusal before any write, never a silent skip (B R3).
   4. Installed-owned removal, the local-edit stop and `--overwrite` stay as they are (B).
   5. The rule's removals are plan operations, so the no-op exit cannot skip them (A).
2. Amends the closed first-adoption lock "First adoption without a marker removes nothing retired". The ban on trusting main history stays (A,B).
3. Accepted cost: a consumer that still uses a verbatim retired framework file loses it. The preview and git history let it recover, and nothing scans consumer dependencies (B R5).
4. Limit: files dropped before the release genesis (2026-09-18) are in no release tree, so this rule cannot remove them. That includes #283's four rules, now in [stray-rule-loading](../../stray-rule-loading/CHART.md) (B R1, A checked).
- Rejected: keep the lock, because the stale stock has no outflow. A one-time repair pass, because it adds a second mode with its own state. Main history, because it is foreclosed.
- Standing dissent: none.
- 2026-10-17 clarification, A's pick after [B's leaf review](../slots/leaf-review-B.md) F1: "dirty candidate" in 1.3 means a candidate whose committed path, mode and blob match a shipped tuple, the ones the rule removes (B R3's "proven-owned dirty candidate"). A dirty candidate with no exact match is kept and named like any unmatched candidate, because nothing writes to it. Rejected: refusing the whole update for a file it leaves alone, because that adds a stop with nothing to protect. (A)

### Release workflow
Excluded: owned by the sibling leaf release-workflow-strip. This leaf's rule is what removes an installed copy of `release-branch.yml` from a markerless-origin consumer, with no special case for that file.

### Lens pull-asset
Excluded: #249 is under the chart's Off route.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs through the existing fixture harness (`.claude/skills/admin-factory-update/test/fixture-harness.ts`), which publishes real releases with `test/release-publisher.ts` and runs the real updater on isolated consumer repos. That is the real boundary, and no new machinery is needed.
- `test/markerless-pre-adoption-untouched.fixtures.ts` pins the defect ("sits outside every installed/incoming union forever"). Its expectation flips under a `Test-Change:` trailer citing #255, and it shows red before the fix.
- Existing retirement, local-edit and overwrite fixtures (`test/retirement.fixtures.ts`) stay as they are and must stay green. They guard real past behavior.
- No auth, secrets, browser or outside call is involved.

## Leaf architecture
Owned surfaces: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` (`planUpdate`, the provenance block in `runUpdateWithGenesis`, the `--check` preview) and fixtures under `.claude/skills/admin-factory-update/test/`.

Literal interfaces:
- `--check` prints each planned removal as today's `remove: <path>` line, and each kept unmatched candidate as `unresolved-retired: <path>`.
- `bun run framework:update` and `bun run test:factory-update` keep their names and arguments.

States and preconditions this leaf changes:
- The plan gains remove operations for paths outside `ownedPaths`. `refuseWorktreeClashes` already refuses a dirty path for a remove operation, checked against the current code, so a dirty matching candidate stops before any write.
- `readShippedTuples` is called today only for markerless repos and only with paths present in the incoming tree. It now also runs for stamped repos with candidate paths absent from incoming. Its unshallow step and its first-parent walk to the fixed genesis stay. Open for the plan: whether one walk serves both the existing markerless overwrite filter and the new candidates.
- The no-op exit ("Already at ... nothing to do") requires zero plan operations, so a planned removal always runs. Same-release reruns must therefore reach planning with candidates computed, which the current order already does.
- Open for the plan: the walk's added time on stamped updates. Record before and after wall time for one update of a fixture consumer in the implementation report.
- Open for the plan: whether the update commit body lists these removals the way it lists overwritten local edits.

Exclusions: no change to installed-owned removal, the local-edit stop, `--overwrite`, the marker, the genesis constant, release publishing, or the enforcement engine (stray rule files belong to the separate stray-rule-loading chart). No maintained list of retired paths, and no use of framework main history.

Dependencies: none.
