# Brief 5: fixture-network runner rewrite

## 1. Goal

Rewrite the fixture-network runner as a renderer-contract pipeline
without the anonymizer step, preserving its shared v2 test exports.
Plan decision D1; checklist C1.9, C3.17, C3.18, C6.11, C6.12.

## 2. Numbered acceptance criteria

1. `execAnonymize` (~297) and the `per-site-dom-anonymize` step
   (~670-673) removed from `run-fixture-network.ts`, with the
   anonymizer reads/writes and the D13 anonymizer paths
   (`07-build/anonymizer-report.json`, `07-build/anonymizer-summary.json`).
2. Both `buildDevBuildAstroHandoffInputs` uses (`execAuditSites`
   ~311-318, `execDeployPrep` ~528-535) replaced with inline
   ledger-domain `site_url` derivation following the `execBuild`
   pattern (`'https://' + site.domain.name`, canonical-host strip in
   deploy-prep).
3. The `per-site-build` step renamed (it is a criterion-3 term);
   suggested name `recorded-build`. All other step labels unchanged.
4. Preserved exports, byte-compatible for the two v2 consumers
   (`prepare-briefs-live-plan.test.ts`, `fixture-ctx.ts`):
   `NETWORK_ID`, `REPO`, `seedRun`, `trap`, `buildSteps`,
   `executeSteps`, `execNetworkInit`, `execProviderBuild`,
   `execPoolBuild`, `execNetworkPlan`, `execWeaveCopy`, `Ctx`,
   `FixtureStep`. Network-stage executor behavior unchanged.
5. `fixture-network/control/anonymizer-network-config.json` deleted;
   recorded `anonymizer.*` / `07-build/anonymizer.log` bytes under
   `fixture-network/sites/` removed (recorded `dist/` stays).
6. `fixture-network/phases/negative-suite.ts:58`: the fault's
   `afterStep` re-pointed at the renamed build step.
7. `fixture-network/phases/pools-test.ts:181-183`: `legacyPaths`
   renamed (behavior unchanged).
8. `fixture-network/README.md`: step table and conventions rewritten
   without anonymizer content.
9. Changed-tests command green.

## 3. Read-first list

- `plan.md` in the leaf folder (binding contract)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
  (~290-340, ~440-470, ~500-600, ~610-720)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/negative-suite.ts`
  (~50-70)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the `execBuild` inline `site_url` derivation for
  the two replacements in criterion 2.

## 4. Change list and needed interfaces

- Edit `run-fixture-network.ts`, `negative-suite.ts`, `pools-test.ts`,
  `fixture-network/README.md`; delete the control config and recorded
  anonymizer bytes in criterion 5.
- The fixture ledger is seeded by real `init.ts` (0.4.0), so
  `execGate`/`execAuditSites` already run the renderer contract; no
  gate changes needed.
- Chunks that must land first: none. Owned paths: the files above.
  Shared test resource: the changed-tests command only. Consumed
  output: none.

## 5. Do-not, reasons and exceptions

- Do not change network-stage executor behavior or the preserved
  export signatures: two v2 suites import them.
- Do not touch `prepare-briefs-live-plan.test.ts`, `fixture-ctx.ts`,
  or other briefs' files.
- Do not rename other step labels: only `per-site-build` is a search
  term; the rest are fixture-internal labels (plan open limitation).
- Mismatch rule: on a plan/code conflict, return a mismatch with the
  conflict, actual code, and smallest brief correction. Exception: a
  revised brief from B.
- Reasons restated: export/behavior changes break v2 consumers;
  extra renames widen the diff; scope changes need B. Exception:
  revised brief.

## 6. Ordered steps

1. `bun install` (criterion 9 setup).
2. Remove the anonymize executor, step, reads/writes, D13 paths
   (criterion 1).
3. Inline the two `site_url` derivations (criterion 2).
4. Rename the build step (criterion 3); grep the runner for
   `per-site-build` and `anonymiz` to prove absence.
5. Verify preserved exports exist with the same names (criterion 4).
6. Delete control config + recorded anonymizer bytes (criterion 5).
7. Negative-suite, pools-test, README (criteria 6-8).
8. Section 7 command (criterion 9).

Advisory: about 7 files, under 32 turns.

## 7. Commands

From the worktree root:

```bash
export AKROGON_BASE=c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-9 hold with pasted results. Commit only this
chunk and return the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
