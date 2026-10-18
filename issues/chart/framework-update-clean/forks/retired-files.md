# Retired files

## Question
Q1: How does framework:update remove retired framework files?
- Markerless repos retire files from shipped release tuples, and repos already stamped get a one-time repair pass, amending the closed decision (B,C).
- Keep the closed decision: first adoption removes nothing retired, and retired files stay until removed by hand.

### Carries
- Lock: [legacy-update-adoption first-adoption](../../legacy-update-adoption/forks/first-adoption.md) line 21 forecloses "trusting main history".
- Closed lock: issues/closed/framework-update-snapshot/chart/forks/ownership.md line 17, "First adoption without a marker removes nothing retired."
- #283 (moved to stray-rule-loading): about 40 stale framework files stayed in a consumer after updating to release `25048091e`, four of them retired enforcement rules. Whether that consumer had the installed-release marker is unknown (B rebuttal R4).
- Related: [stray rule files](../../stray-rule-loading/forks/stray-rule-files.md).

## Findings
- With no marker, `run-factory-update.ts:368-370` skips paths absent upstream and ownedPaths covers only incoming paths (`:325-340`). readShippedTuples (`:555`) already walks release history (C).
- Consumers already stamped keep the retired files unless repaired (C). Retired enforcement rules keep loading through `enforcement/engine.ts:58` (C).
- Map A's pick, the last merged main commit as the installed tree, breaks the first-adoption lock and is dropped (A spot-check).
- Remove only exact shipped tuples, keep local edits, and include a project-owned file under .claude in the fixture (A,B,C). Tests use isolated consumer fixtures, never this checkout (B).

## Taken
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
- 2026-10-17 clarification, A's pick after [B's leaf review](../slots/leaf-review-B.md) F1: "dirty candidate" in 1.3 means a candidate whose committed path, mode and blob match a shipped tuple, the ones the rule removes (B R3's "proven-owned dirty candidate"). A dirty candidate with no exact match is kept and named like any unmatched candidate, because nothing writes to it. Rejected: refusing the whole update for a file it leaves alone, because that adds a stop with nothing to protect.
