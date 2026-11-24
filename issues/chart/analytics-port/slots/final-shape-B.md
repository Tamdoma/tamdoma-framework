# Final-shape check B: analytics-port (2026-11-22)

Defects only. SK = `.claude/skills/arch-create-analytics-config`. R1 = Buffalo `12d61837f`. Live-clause 2a: none.

- D1. apply-proof-gaps 1a, the moved `DESIRED_STATE_MISMATCH` rule can never fire in the phase.
  - Fact: at R1 `SK/subroutines/apply/execute-run.md` runs Step 3a (the guard, on the planned file), then Step 3b (`apply/declined-import`), then Step 3c (the script). `declined-import.md` Step 1 sets `ga4_measurement_id = branch.existing_targets.ga4_measurement_id`. Step 4 rebuilds the desired state with `measurement_id: {ga4_measurement_id from Step 1}` and writes it "replacing the plan artifact".
  - Consequence: inside `apply-gtm-api.ts` the rule compares the branch ID with a file just rewritten from the branch ID. Its fake-backed test passes on a state the product never reaches (a vanity test), and the runner is deleted on the claim that the script owns a rule that guards nothing.
  - Fix: delete the rule together with the runner and recordings. After R1 nothing applies the planned file's ID, and `resolveTargets` already halts `STREAM_NOT_FOUND` on a wrong ID. Or keep the check before Step 3b. Low confidence on one link: I read Step 4's input, not the rebuilt object's `measurement_id` field.
- D2. live-clause 1a with apply-proof-gaps 1a, the stop line does not hold once `contentDiff` changes.
  - Fact: `runApply` `ours` needs the description to equal `SIGNATURE` and `contentDiff` to be empty. "Version 10 with this skill's description" predicts `readback-only` only for R1's `contentDiff`. `apply-proves-its-run` rewrites `contentDiff`, and the live leaf is blocked by the port leaf only. N1 is pending, so the follow-on lands first.
  - Consequence: one false difference on real storage makes `plan` fall to `build`, which publishes version 11 on Buffalo's container after the stop line passed (6a). The "byte-identical scripts" in reading R2 is also false for `apply-gtm-api.ts` at the live run.
  - Fix: the live leaf runs the port leaf's merge commit (a worktree at that commit, keys passed with `bun --env-file`), with blob identity checked there. Or `apply-proves-its-run` is blocked by the live leaf.
- D3. live-clause 1a, no shipped command does the `versions:live` read.
  - Fact: `check-google-access.ts` `AccessReport` returns `container_path` and `stream_id` only. Only `runApply` reads `versions:live`.
  - Consequence: the seat must write its own authenticated call, with no command for the leaf to name as its check.
  - Fix: the leaf brief names one command built on `createGoogleClient` and `resolveTargets` that prints `containerVersionId` and `description` only.
- D4. live-clause 1a, "zero writes" is not provable from the run.
  - Fact: `ensureKeyEvents` runs before `plan` and posts any missing key event. `outputs.json` `conversions_marked` lists every conversion either way.
  - Consequence: a GA4 write can happen on a `readback-only` run and the criterion cannot see it.
  - Fix: the criterion is `run: readback-only` and `matched: true`. Drop "zero writes", or add a key-event read to the D3 command.
- D5. apply-proof-gaps 1a, the dropped `Analytics.astro` item still has a home.
  - Fact: the component is emitted from `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`. At R1 that file keeps `// GTM GA4 Config tag should have "Page views" trigger set to this event` and "fire your GA4 Page View tag".
  - Consequence: built sites keep a comment about a hand-set config tag trigger, the same class as the `spa-tracking.md` lines the list keeps. Low confidence that the wording contradicts the SPA shape.
  - Fix: name `gtm.md` in the stale-text list instead of dropping the item.
