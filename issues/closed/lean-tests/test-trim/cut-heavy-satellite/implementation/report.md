# Implementation report: cut-heavy-satellite

## Existing implementation

The initial implementation ends at `50d9a21e229ce536e302dbf6ec6e18e689b6a440`, against base `efd22dd76cf0bd5ebb5bd8e65df269635f617055`. Its recorded summary is [leaf-summary.md](leaf-summary.md). Its original plan is absent. This report does not reconstruct missing decisions or certify the initial done-criteria.

## Rejected merge and B repair

Merge run `d1e72afe-ec68-49f3-beab-33c70444fa5a` rejected that head, with patch_base `efd22dd76cf0bd5ebb5bd8e65df269635f617055`. The command was `bun run framework:verify`, kept in `check-verify-1796631876045-2841878.log`. Four hooks:selftest cases fail because this leaf deleted the audit run-fixtures.ts still read/launched by them. This is a leaf-caused red. See [review-B.md](../review-B.md), F1, for exact titles, the retained narrow red and the required narrow rerun.

B repaired three findings, each in a separate commit:

| Finding | Commit | Result |
| --- | --- | --- |
| F4 | `b47ed070b4022bf4aeba1565086ba0aaca6a556e` | Restore four original sub-millisecond font evidence assertions, keeping the browser fixture/stages deleted |
| F5 | `cb196fb567d6cbb3930f836487ae0ee9220399fd` | Remove 18 case timeout overrides from six files, changing no cases or assertions |
| F8 | `f7e99bd0954f0e603c8f1ca0c5f0429743ca28b0` | Describe the import-only fixture module and retained capture helpers accurately |

The complete pass commands, before/after evidence, plant details, receipts and cleanup are recorded in [review-B.md](../review-B.md), dated check.repair entry. The final handed-off head is `cb196fb567d6cbb3930f836487ae0ee9220399fd`; no rebase occurred in this pass.

## Current ordinary proof

```sh
akrogon run-check --name repair-area-lanes -- bun run --sequential --no-exit-on-error test:satellite-network test:render-satellite test:audit-satellite-network:unit test:satellite-network-plan
```

Receipt: `check repair-area-lanes: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-area-lanes-1796632237849-3122250.log`.

The complete log retains each case and its timing. Seo: 150 pass. Render: 81 pass. Audit unit: 242 pass. Arch plan: 287 pass. Total: 760 pass, zero failures. Slowest case: ledger interleaving at 2329.60 ms. Aggregate lane times are 11.65 s, 2.56 s, 446 ms and 37.85 s, respectively.

The same current navigation and network-text replacement files run green as 27 tests. In a detached scratch worktree, inversion of the real ancestor selection plus discarding the real text gate findings turns two navigation cases and all three text routing cases red, with the other 22 still green. Receipts:
`check repair-replacements-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-replacements-green-1796632242205-3142395.log`;
`check repair-replacements-plant: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-replacements-plant-1796632254685-3143121.log`.

The restored four font cases pass unchanged and all four fail with the real evidence verdict inverted in a scratch worktree. Receipts:
`check repair-font-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-font-green-1796632063894-3084936.log`;
`check repair-font-plant-argv: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-trim/cut-heavy-satellite/implementation/check-repair-font-plant-argv-1796632103664-3093398.log`.

Both scratch worktrees were removed in finally blocks, and the temporary roots' absence confirmed. Product code is unchanged in the branch.

## Retained local doubles observed in the lane run

These are loopback port-0 transport doubles, not site/dev-server or browser boots. Case times below are measured by the same retained repair-area-lanes run.

| Source | Double | Observed cases |
| --- | --- | --- |
| dev-render-satellite/test/photo-generate.test.ts:531,566 | Bound-and-closed TCP port, then an HTTP socket that closes after receiving a body | Pre-send retry: 6.11 ms. Post-send uncertain charge/no retry: 3.09 ms |
| test-audit-satellite-network/test/dilutor-probe-identity.test.ts:20 | Bun HTTP server recording request headers | Four cases: 51.00, 10.08, 0.33 and 0.28 ms |
| test-audit-satellite-network/test/dilutor-liveness.test.ts:22,44,127,586 | HTTP outcomes/redirects, request-count server, reset-before-success TCP server, closed-port probe | Allocator-manifest case: 44.97 ms. Requested-once case: 0.47 ms. TCP retry case: 6.52 ms. Attested connection-failure case: 5.85 ms |
| test-audit-satellite-network/test/dilutor-liveness-stub.ts:22 | Shared local HTTP stub imported by liveness tests and retained chain helpers | Availability-after-earlier-exit: 9.50 ms. Non-loopback URL mapped to local stub: 0.42 ms |

This records the direct mock sites inspected by B. A's final F6 call audit still determines the complete retained inventory.

## Remaining work for A

F1: resolve the four real hook readers of the removed runner and retain the narrow green rerun on the repaired head. F2: redo replacement placement inside existing owned wired files. F3: redo the crash-recovery risk decision and provide its required fast coverage. F6: complete the full before/after nomination with real transitive call traces. F7: restore planning/Gap decisions and reconcile the final per-criterion proof map, deletion/replacement counts and complete retained-double inventory. See review-B.md's Handed to A entries for the routing exceptions and concrete evidence.

The leaf is not ready to merge. No full-suite check was rerun in B's repair pass. No credentials, paid sessions or outside mutations were used.

## 2026-12-07 check.fix round 1 (slot A) — repair record

Prior reviewed head: `50d9a21e229ce536e302dbf6ec6e18e689b6a440`. Base unchanged:
`efd22dd76cf0bd5ebb5bd8e65df269635f617055`; `akrogon config` confirmed the same base, no
rebase moved the branch. Handed items: F1, F2, F3, F6, F7.

### F1 — obsolete readers of the removed audit runner (commit `27dc4c15ca`)

Red first: `check repair-audit-callers-pre: 1` (23 pass / 4 fail, the four readers failing
on the removed runner). Deleted `prereq-fails-repair.test.ts` wholesale; removed the
missing-browser MISSING_PREREQ case and unused imports from `prereq-fails.test.ts`; dropped
the runner from the `halt-signal.test.ts` regex scan list and the `scratch-root-inventory.test.ts`
symlink-escape scan. Justification: cut-heavy-hooks-shared is merged/closed, so hook
ownership is exercised here. Green: `check repair-audit-callers: 0` (23 pass / 0 fail).

### F2 — replacement placement inside owned wired files (commit `6be8811b23`)

packageNav nav_routes cases moved verbatim from the added new file `package-nav.test.ts`
(deleted) into `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts`.
gateNetworkText routing cases moved verbatim out of `_shared/libraries/network-text/network-text.test.ts`
(restored byte-identical to base) into `.claude/workspaces/seo/satellite-network/test/update-cycle.test.ts`.
Green: `check repair-f2-replacements: 0` — 87 pass / 0 fail in 625 ms. Red-under-plant
evidence retained in `check-repair-replacements-plant-1796632254685-3143121.log` (B's pass).

### F3 — fast crash-recovery replacement (commit `744a5e7a50`)

Risk classification redone: the interrupted-replan rerun contract is mechanical behavior in
a data-loss risk row, so the deleted 31-probe matrix keeps compact coverage. New case in
`network-plan.test.ts`: one kill arm per commit mechanism (rename-tmp, ledger-mutation,
choices-delete), each a real self-SIGKILLing bun child through the restored
`replan-kill-child.ts` driver, rerun compared against the uninterrupted reference via the
masked artifacts/ledger helpers. Green: `check repair-f3-c10-green2: 0` in 2.89 s.
Red under plant: `check repair-f3-c10-plant2: 1` — gating the choices-delete replay in a
scratch worktree turned the case red, scratch worktree removed after.

### F6 — nomination redone, before/after complete

`implementation/nominate-heavy-cases.ts` rewritten: transitive import and spawn-literal
closure over the whole repo tree, invocation-level classification (invocations and spawn
argv of heavy machinery count; import-closure references are recorded as closure, not
execution). Before record `implementation/heavy-cases.json`: 41 files with heavy-out traced
file:line evidence, 4 direct-invocation scan hits, closure-only entries labeled as such;
runner lines cite heavy-out's akrogon run-check measurements and state unmeasured where no
green measurement exists instead of fabricating numbers. After record
`implementation/heavy-cases-after.json`: zero unsanctioned build/boot/browser invocations in
recurring owned test code; four sanctioned invocations inside the L1 capture tooling
(documented). Narrative audit: `implementation/f4-f6-audit.md`.

### F7 — authoritative plan and reconciled counts

`plan.md` restored at the leaf root with the Gap decisions the implementation actually made
and the per-criterion proof map. Counts reconciled: 830 owned cases in 97 files before,
624 in 53 after — net removal 206 cases; 44 files fully deleted; 8 replacement cases added
(plus B's 4 restored pure font cases). Retained port-0 doubles table above confirmed
unchanged; `test:photo-relevance-rule` measured green in
`check-repair-runner-photo-relevance-1796633548166-3282494.log` (wall under 2 s).

### Proof reruns after repair

- `check repair-final-lanes-percase: 0` — `implementation/check-repair-final-lanes-percase-1796633522806-3270989.log`:
  seo 146 pass, render lanes pass, audit-unit pass, arch-plan 288 tests in 44.62 s wall;
  759 attributed cases, zero failures, slowest case 3.87 s. Criteria 3, 4, 6, 7 evidence.
- No live, paid or covered runs. Product code unchanged in the branch. All work inline by A;
  read-only inspection only.
