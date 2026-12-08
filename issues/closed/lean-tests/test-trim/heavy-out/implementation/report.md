# heavy-out implementation report

Base: `396c2a3b7d2a18e618b7cebf9f5ccbde292164ad`, with verify-area-lanes landed.
Final head: `52ecc7e9dd064ab23b017dcf9a08ebfea30f9a81`.

## Result

The merge wiring excludes the nominated build/boot/browser files and runners. Dead scripts remain `true` with their lane tokens retained, and core-heavy leaves core. The 16 protected only-catchers stay wired. The only edited test implementation is verify-aliases.test.ts. Rest lane lines stay unchanged.

`heavy-list.json` holds 116 removed entries and 16 protected records. Every removed entry has a tracked call/configuration reference, on-demand membership and a measured or explicitly unmeasured duration. Timings use land `fd76d3cc-4900-4114-becb-e047d0fa584f`, its full first-leg `verify-area-lanes/implementation/check-verify-1796593982300-3904682.log`, not the one-case retry. File times sum that file's recorded cases. Runner group times are marked shared and are not additive per component. Unmeasured specs/configs are not assigned a whole runner's time.

The network-only save-check test and MPA drift refusal are light and remain wired. The network command exits at check-site-design.ts:139 before rendering at :271. The deliberately drifted runner exits at run.js:160 before the first build at :191.

## Repairs

F1/F2/F3/F5/F6 were addressed by the prior repair: protected catchers restored, missed runners excluded, light emdash tests restored, true-runner evidence corrected, and the branch rebased onto landed lanes.

B completed the remaining repairs after the operator directed B to finish them instead of handing them to A:

- F4: corrected import/comment pointers throughout the nomination record, moved timing attribution to the latest full-first-leg land, and restored the two additional light tests. Wiring commit `52ecc7e9dd`. Field validation reports 116 removed, 16 kept, zero errors.
- F7: commit `aec8ab6bad` iterates surviving base steps when judging a transition to true. A newly wired live step therefore needs no base definition. The real manifest addition from `adee520916195ecc624bde8137ade25e864bb979` fails before the repair and passes after it.
- F8: repeated all three negative plants and the restored green on the final committed head in a fresh scratch clone. The only modified inputs were the intended per-plant wiring/list changes, restored between runs. The clone was removed afterward.

Full correction details and old/new reference output are retained in review-B.md and its cited logs. No new test file or proof framework was added. Temporary scripts, clones and terminals were removed.

## Current proof

All paths below are under this leaf's implementation folder. Each was kept by akrogon run-check and read back with akrogon log.

| Criterion | Evidence |
| --- | --- |
| 1: nomination fields | `check-heavy-list-complete-B-1796597328822-2897491.log`, exit 0: 116 removed, 16 kept, zero errors. The pre-correction source check was red in `check-heavy-list-before-B-1796596759221-2212218.log`. |
| 2: listed files cannot remain wired | `check-on-demand-final-red-B-1796597216844-2764249.log`, exit 1, names site-capture-by-unit when its directory ignore is removed. `check-true-body-final-red-B-1796597218551-2766981.log`, exit 1, names test:motion-probe when its runner leaves the list while its script remains true. |
| 3: unwired tracked file fails | `check-unwired-final-red-B-1796597220880-2769312.log`, exit 1, names run-fixtures-aggregation.test.ts under orphaned. Restored `check-wiring-final-green-B-1796597223972-2771848.log`, exit 0, 42 pass and 0 fail. |
| 4: test scope | `check-final-test-scope-B-1796597232245-2782980.log` names only verify-aliases.test.ts among test implementation paths. |
| 5: cheap | `akrogon verify` receipt `ca19acec-738a-4079-a7ff-5721f650a021`, exact final head, green. `verify cheap: 0`, `check-cheap-1796597280582-2783538.log`. |

F7's source replay is red at rejected head `940e083cae` in `check-new-script-before-B-1796597111422-2645880.log` and green after its repair in `check-new-script-after-B-1796597119909-2654372.log`. The final wiring run also preserves the unexcused-true refusal. Later F4 wiring edits do not change that guard or the replay's historical manifest inputs.

The restored network file passes six cases in `check-network-light-B-1796597161539-2699192.log`. The drift script prints its PASS refusal result and exits 0 in `check-drift-light-B-1796597170706-2720460.log` (it registers no Bun test cases).

No full framework:verify or core run was launched in a seat. The door owns the post-land no-listed-file and core-wall-time reading. Cost attribution is from the nominated land, not a measured prediction of wall-time savings.
