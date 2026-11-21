# Slot B final check

Checked against framework main `4e5832fe2c`.

**[C]1. Removing a binding can revive the old acceptance.** Accept a placeholder file, delete it, then recheck the same required path. `.claude/hooks/infrastructure/deliverable-verification.ts:recordDeliverableOutcome` reuses the finding ID. If “a missing file gets none” drops the bindings, `.claude/hooks/infrastructure/residue-triage.ts:residueDisposition` skips the bindings-hash comparison. Its synthetic checker location then passes `artifactCurrent`. An in-memory call returned accepted/current for a newly unbound row with a previously bound acceptance. Keep the attempt binding when the artifact is absent, or invalidate the answer on that transition. Test both directions, including an unchanged missing path after a fresh answer.

Two details affect that fix. `verification-gates.ts:problemRecordContext` identifies `bindings.attempt` by handoff path, ID and inputs hash. A second dispatch of the identical handoff has the same values but a new `opened_at`; the existing `bindings.dispatch` triple distinguishes it. Also, `deliverable-verification.ts:runDeliverableVerification` can find a placeholder under a declared output root or promoted root, yet return only the logical obligation path in `failed`. Pass the resolved file/revision from that check to the writer. Otherwise an existing file can receive the missing-file treatment and changed bytes can still pass.

**[C]2. “Outside the current slot” does not prove “left this phase.”** `.claude/hooks/infrastructure/residue-triage.ts:phaseIsHistory` uses set membership without slot ordering. In memory it returned true for the next phase of a two-phase walk. If an unfinished row for a later slot is present, `enterBlueprintChecked` would admit entry and delete it even though the walk has not left that slot. For mid-walk entry, distinguish earlier from later slots; the verified completed tuple can still classify the entire walk as past.

The recheck message has the converse problem. `.claude/hooks/scripts/recheck-completion.ts:eligibility` compares with a single `workspacePhase()` name. A different member of the same active parallel slot would be told its phase was left, even while entry correctly treats it as current. Use slot membership for the diagnostic. Also, `main` sends non-inline deferred records to `replayDeferred` before calling `eligibility`. Changing only `eligibility` cannot deliver the Taken left-phase reason for a left-phase unfinished record carrying a deferral.

**[C]3. The proposed line classes omit valid old sequence lines.** `.claude/hooks/infrastructure/hook-state-checkpoint.ts:enterBlueprintChecked` uses `upsertProgressionField` to reset `selected_extension_ids` to `[]`. On main, `frontmatter-utils.ts:extractFrontmatter` accepted both of these as a list containing the string `old-extension`:

```yaml
selected_extension_ids:
-
  old-extension
```

```yaml
selected_extension_ids: [
  old-extension
]
```

The bare dash and closing bracket are both column-zero lines outside C3's removal classes. Preserving either after writing `selected_extension_ids: []` leaves invalid frontmatter. Main's existing helper consumes those continuation lines. Make the replacement cover the entire old value while preserving adjacent sibling fields and comments, and exercise these two forms through entry.
