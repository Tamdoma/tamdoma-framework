# cut-heavy-satellite — plan (restored under review F7, check.fix round 1)

This file restores the authoritative planning record the leaf always owed. The leaf was
implemented directly from the brief and design without a written plan; F7 records that gap.
These are the decisions the implementation actually made, each with its kept proof. Nothing
here weakens the brief or the locked design; where a review finding corrected a decision,
the corrected decision is the one recorded.

## Gap decisions

1. **Heavy classification is invocation-level, not token-level.** A file is heavy when a
   recurring test-side caller invokes build, boot or browser machinery — directly, through
   a test-side helper, or through a spawned script path. Import-closure references inside
   product machinery are recorded as closure evidence, never as execution evidence. F6's
   review correction: the first nomination grepped one level deep with bare tokens and
   misfired on fixtures and unindented lines; the redone nomination follows actual calls
   transitively and classifies invocation vs reference. Record:
   `implementation/nominate-heavy-cases.ts`, `implementation/heavy-cases.json` (before),
   `implementation/heavy-cases-after.json` (after).

2. **The crash-recovery replan risk row (replan c10, 83.9 s) keeps fast coverage.**
   SKILL.md's interrupted-replan contract is mechanical behavior — finish an interrupted
   replan by rerunning the plan command. It is a data-loss risk row, so the deleted
   31-probe matrix gets a compact replacement rather than a bare deletion. The replacement
   kills a real writer child once per commit mechanism (rename-tmp, ledger-mutation,
   choices-delete) and diffs the rerun against the uninterrupted reference. Recorded model
   choice, redone under F3. Record: `network-plan.test.ts` case
   "a killed writer rerun leaves no artifact or ledger state that differs from a rerun
   without the kill", green `check repair-f3-c10-green2: 0` in 2.89 s, red under plant
   `check repair-f3-c10-plant2: 1`.

3. **Replacement cases live in existing wired files of the owning area only.** F2's review
   correction: the first placement put packageNav cases in a new file and gateNetworkText
   cases in `_shared/libraries/network-text/` (out of area). Corrected placement: the
   packageNav nav_routes cases sit in `dev-render-satellite/test/variant-assignment.test.ts`;
   the gateNetworkText routing cases sit in `workspaces/seo/satellite-network/test/update-cycle.test.ts`;
   `_shared/libraries/network-text/network-text.test.ts` is byte-identical to base. No new
   test file exists in the final diff.

4. **Runner dispositions follow criterion 2 verbatim.** `test:satellite-fixture-network`
   deleted; `run-fixture-network.ts` stripped to the helper/types surface its product
   capture callers use; `record-expectations.ts` stays for `scripts/freeze-renderer.ts`;
   renderer sweep lines, `scripts/renderer-sweep-gate.ts` and its test are deleted;
   emptied lane lines are `true` in package.json.

5. **Hook-area readers of removed runners are the owning leaf's responsibility.** F1's
   review correction: the removed audit fixture runner left four live readers in the
   hooks area. Because cut-heavy-hooks-shared is merged, this leaf deletes/neuters them:
   `prereq-fails-repair.test.ts` deleted wholesale, the missing-browser case removed from
   `prereq-fails.test.ts`, and the runner dropped from the `halt-signal.test.ts` and
   `scratch-root-inventory.test.ts` scans.

6. **Retained heavy executors inside capture tooling are sanctioned, not violations.**
   The invocations at `record-expectations.ts:735` and `run-fixture-network.ts:568/:612`
   serve the L1 product capture paths (freeze-renderer.ts, capture-chain-evidence.ts,
   record-fixture-weave.ts). No recurring test invokes them; they are the product's own
   capture machinery, which criterion 2 explicitly keeps.

## Proof map (final, per criterion)

| criterion | proof | record |
|---|---|---|
| 1 nomination | `implementation/nominate-heavy-cases.ts` + `heavy-cases.json` | before record: 41 heavy-out traced files, invocation scan supplement, runner seconds cited or stated unmeasured |
| 2 heavy deletion | after-scan zero unsanctioned invocations | `heavy-cases-after.json`; lanes green in `check-repair-final-lanes-percase-*.log` |
| 3 nothing ≥ 5 s | per-case lanes run: 759 cases, 0 fail, slowest 3.87 s | `check-repair-final-lanes-percase-1796633522806-3270989.log` |
| 4 only-catchers | audit of all 85 changed paths, replacements for the risk rows | `implementation/f4-f6-audit.md`; plant logs `check-repair-replacements-plant-*.log`, `check-repair-f3-c10-plant2-*.log`, `check-repair-font-plant-*.log` |
| 5 replacement discipline | each new case names its wrong outcome, smallest input, no new file | variant-assignment +4, update-cycle +3, network-plan c10 rewrite |
| 6 post-cut nomination | zero build/boot/browser invocations in recurring owned test code | `heavy-cases-after.json` criterion6_verdict |
| 7 script/fixture hygiene | lane lines and verify-on-demand updated in the deletion diffs | commits `3281da75ec`, `5a74ae2baa`, `50d9a21e22` |
| 8 counts and seconds | below | `implementation/report.md` |
| 9 Test-Change trailers | one per deleted/modified test file, scripted | review-B Test-Change audit confirms coverage |
| 10 report | `implementation/report.md` | this pass |

## Counts and seconds (criterion 8, reconciled in check.fix round 1)

- Owned test cases in the base tree: 830 across 97 files. After: 624 across 53 files.
  Net removal: 206 cases.
- Fully deleted test files: 44, carrying 208 cases in the base tree.
- Replacements added: 8 (packageNav ×4 in variant-assignment, gateNetworkText ×3 in
  update-cycle, replan c10 crash-recovery ×1 in network-plan). B's check.repair pass
  restored 4 pure font cases in chain-capture-font-gate (net −5 in that file).
- Seconds removed: ≈ 870 s of measured lane time (heavy-out run-check measurements and
  land-log attribution; see leaf-summary.md). Post-cut lanes: seo 4.3 s, render 2.5 s,
  audit-unit 0.4 s, arch-plan 44.6 s wall at 4-way parallel with per-case maximum 3.87 s.
- Reduced cases: satellite-ledger-concurrency interleaves 50→6 spawn rounds
  (42.8 s/8.5 s pre-cut → 2.42 s post-cut, same assertions); replan c10 matrix
  83.9 s → 2.89 s.

## Retained in-process port-0 doubles (criterion 2 tail)

Named with measured times in `implementation/report.md` (B's repair-pass table, confirmed
unchanged this round): photo-generate.test.ts bound-and-closed TCP/HTTP sockets,
dilutor-probe-identity.test.ts header-recording server, dilutor-liveness.test.ts and
dilutor-liveness-stub.ts outcome/redirect/retry servers — all loopback port-0 transport
doubles, all millisecond-scale, none a site/dev-server or browser boot.
