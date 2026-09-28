# Brief 6: satellite-network blueprint test rewrite

## 1. Goal

Keep `test-satellite-network-blueprint.ts` as the v2 validator by
removing its v1 cases and re-pointing the route-agnostic ones. Plan
decision D14; checklist C1.8, C6.1, C6.2.

## 2. Numbered acceptance criteria

1. Removed: `expectedPhases`, `validateBlueprint`,
   `validateLegacyManifestUnchanged`, `validateHandoff`,
   `validatePhaseWalk`, `validateIdempotencyWithInputChange`,
   `validateIdempotencyChangeReruns`, `validateStatusRegeneration`,
   `validateForceResetEnvelope`, `validateForceResetLiveRefusal`,
   `validateFoundationInitCanonical`, `validateDebounceBehavior`,
   `validateDebounce`; imports trimmed
   (`SatelliteNetworkOrchestratorWrapper`, `StatusDebouncer`,
   `forceResetSite`, `appendPhaseLog` if unused).
2. Rewritten: `validateCheckpointBehavior` asserts approve refuses a
   0.3.0 ledger and reject still halts site-1 with its halt reason;
   `validateLifecycleIsolation` runs against `expectedPhasesV2`; the
   row-4 probe keeps only the status-header half.
3. Kept working: `validateBlueprintV2`, `validateV2SkillPins`,
   `validateSkills`, `validateImageBootstrapContracts`,
   `validateNoParallelArtifacts`, `validateCoordinationRegistry`,
   `validateFixture`, `validateStubsExecuted`,
   `validatePerSiteRejection`, `validateMultiSiteHalt`,
   `validateGateStaleness`, `validateApprovalModeIndependence`,
   `validatePartialDeployRecovery`, `validateDiscoverability`,
   `validateCanonicalHash`, `setUpFixtureRun` (0.3.0 fixture stays for
   the reject probes), `expectedPhasesV2`, `V2_ABSENT_TOKENS`.
4. `coordination-ask-registry.md` rows 4 and 9 verification probes
   updated to the rewritten behavior.
5. `test/fixtures/satellite-network-blueprint-handoff.json` deleted
   (sole reader was `validateHandoff`).
6. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts`
  (full file; validators named above)
- `.claude/workspaces/seo/satellite-network/test/fixtures/blueprint-integration-fixture/coordination-ask-registry.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the existing `validateBlueprintV2` shape for any
  validator-shape questions; keep `assertResult`/`run()` plumbing.

## 4. Change list and needed interfaces

- Edit the blueprint test script and the registry fixture; `git rm`
  the handoff JSON.
- Refusal codes asserted here must match the codes brief 4 chooses
  for approve (`admin-satellite-approve` 0.3.0 refusal): read that
  file's live halt style and use the same code this brief would;
  B reconciles any drift at the full suite.
- Row 7/8 runbook pins (`dev-cf-domain-purchase` + `sequential`;
  `admin-bootstrap-operator-ds` + `idempotent no-op`) are preserved by
  the runbook brief; this brief does not edit the runbook.
- Chunks that must land first: none. Owned paths: the three files.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not change v2 expectations (`expectedPhasesV2`,
  `V2_ABSENT_TOKENS`, pins): the v2 route is frozen here.
- Do not edit the runbook, README, audit-core, or other briefs'
  files.
- Do not weaken count/coverage assertions; update them to the new
  validator set exactly.
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: v2 expectation changes break the locked route;
  cross-unit edits cause pick conflicts; scope changes need B.
  Exception: revised brief.

## 6. Ordered steps

1. `bun install` (criterion 6 setup).
2. Remove the v1 validators + constant + imports (criterion 1).
3. Rewrite checkpoint behavior, lifecycle isolation, row-4 probe
   (criterion 2).
4. Confirm kept validators intact (criterion 3); run the script and
   show v2 results pass (red before: v1 validators fail on deleted
   files; green after).
5. Registry rows + handoff JSON deletion (criteria 4-5).
6. Section 7 command (criterion 6).

Advisory: about 3 files, under 24 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
