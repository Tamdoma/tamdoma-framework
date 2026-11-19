# Review B: verify-load-flakes

Date: 2026-11-18
Phase: check.review, initial blind review
Base: `e5f8edf389f225d0588e51449fb39f9e35b9945c`
Reviewed head: `07aeba3b7ce434137d42e91de7f15ae327b57799`
Verdict: `ready`

## Findings

No Fixes, Nits or operator actions. Reviewed the whole five-file diff against the brief, design, plan, implementation report and real callers. No peer review was read and no peer was contacted.

## Contract and implementation review

- C1: `openViewport` sets the viewport before navigation. `measureOnce` uses it before measurement, so the initial navigation chooses the capture-width candidate. The delayed HTTP/browser test observes the real `capturePage` evidence hook, with `no-store` responses and a 2-second 640w response delay. Its old-order red records an incomplete gallery and the unwanted 320w request. Its green records a complete 640w gallery with naturalWidth 360 and no 320w request in that navigation.
- C2: the fixture gives the gallery explicit 320x320 dimensions and moves the lazy image beyond the required distance with a 3800px margin. The old-fixture red uses the corrected capture window and records the lazy image requested and complete. The final green records no lazy request in that window and `complete:false`. The existing storefront assertions, including lazy state, image evidence, byte equality and browser operation counts, are unchanged and pass.
- C3: all six named functions keep `openBlankTab` before `try`, call the shared helper inside `try`, and close their target in `finally`. A viewport or navigation failure therefore reaches tab cleanup. `captureAnchor` remains viewport-first. The excluded `captureMenuOpen` script-off tab still resizes then reloads before reading. No new load-resize-read path remains. The lifecycle test retains its width-0 `set_viewport failed` rejection.
- C4: the committed capture-manifest inventory resolves only inside the two excluded model-recording trees. The `measurement_hash` search also reaches live source/tests that compute identity from source bytes, including `measurementIdentity()` and the recapture assertion in `run-fixtures.ts`. No tracked offline output outside those recordings needs regeneration. No recording changed.
- C5: the discard script alone gains `--timeout=30000`; its test directory, isolation flag and assertions remain. Base and head quota runs both execute all 52 tests across seven files. The base has five 5-second timeouts and six failures overall. The head passes all 52 under the same 15% CPU quota in 131.12 seconds.
- C6: all 16 exit-code assertions now carry the corresponding child's stderr, including the already-correct assertion at line 341. The temporary unknown-site break prints `HALT: SATELLITE_SITE_NOT_FOUND`; the final expectation is restored and the subsequent quota run passes.

Followed the capture consumers in `finished-site-review/site-capture.ts`, `satellite-site-capture.ts` and `test-audit-design-impeccable/kit/scripts/review-variants.mjs`. The latter's separate landing loop stays excluded as designed. No changes to `settlePage`, `toLocal`, `openPage`, blepsis, cleanup helpers or other timeout settings.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` and `.claude/skills/admin-satellite-discard/SKILL.md`. No documented behavior changed. No `AREA.md` occurs in the diff.

## Proof correction and currency

Accepted the report's capture-window correction. `measureOnce` invokes `afterScreenshot` before the focus walk and the deliberate JavaScript-disabled reload. The earlier whole-run request assertion included that later reload, which fetches lazy images while scripting is disabled. The hook marker now bounds the navigation the criterion names, preserving both no-request assertions and the image-state assertions. The kept old-fixture red still fails this corrected test. The server is real, and the unchanged storefront suite still exercises the complete capture path. This changes the observation boundary to match the locked result without changing the proof command, skipping a case or relaxing an existing storefront expectation.

The final test/fixture repair is committed in `f4c604e551984ff77e77456919d6a6036dbd1671` at 17:40:26 UTC. Lifecycle, render, storefront and audit runs follow that commit. The audit run includes the final delayed-candidate case, so the final test is proven even though the earlier standalone green predates the commit. The quota run follows all product edits and the reverted stderr break.

The reviewed head has exactly the same tree (`2f0ce17a0e6c07cdfc1cd3766abb172e8b005e1e`) as `f4c604e551984ff77e77456919d6a6036dbd1671`; its final commit contains only a Test-Change citation. No planned test, runner prerequisite or configuration was skipped, filtered or disabled by the diff. Targeted filtering appears only in the planned single-case proofs.

## Verification evidence

Read each cited output with `akrogon log`. Paths below are relative to this leaf's `implementation/` directory. Exit statuses agree with `issues/timings.jsonl`.

| Retained check | Result | Log |
|---|---|---|
| `check c1c2-red2: 1` | Expected old-order red, gallery current_src empty | `check-c1c2-red2-1795023111051-1236499.log` |
| `check c1c2-green4: 0` | Delayed capture green | `check-c1c2-green4-1795023603277-1447284.log` |
| `check c2-red-oldfixture: 1` | Expected old-fixture red within capture window | `check-c2-red-oldfixture-1795023614564-1457292.log` |
| `check c3-lifecycle: 0` | 4 pass, cleanup absence recorded for success and failure | `check-c3-lifecycle-1795023659191-1508149.log` |
| `check c3-render-satellite: 0` | 333 pass, 0 fail | `check-c3-render-satellite-1795023719082-1518218.log` |
| `check c2-storefront: 0` | 9 pass, 0 fail, unchanged assertions | `check-c2-storefront-1795023759137-1587582.log` |
| `check c3-audit-network: 0` | 305 pass, 0 fail, final delayed case passes | `check-c3-audit-network-1795024060919-1612261.log` |
| `check c5-base-discard-quota: 1` | Expected base timeout reproduction, 46 pass / 6 fail | `check-c5-base-discard-quota-1795023196084-1225945.log` |
| `check c5-head-discard-quota: 0` | 52 pass, 0 fail under CPUQuota=15% | `check-c5-head-discard-quota-1795024196606-1771300.log` |
| `check c6-stderr-break: 1` | Expected deliberate break with child's HALT stderr | `check-c6-stderr-break-1795023643331-1497864.log` |
| `check cheap: 0` | Configured leaf check green | `check-cheap-1795024226131-1798307.log` |

Also read the intermediate capture reds: whole-run lazy-request observations in `c1c2-green` / `c2-green2`, then the marker JSON parse error in `c1c2-green3`. The final test fixes the marker serialization and the current audit run is green. These were completed diagnostic runs, not unexplained current failures.

Verify pass `a4b89406-70b8-47ee-bee2-d495a14a84b0` records the tested SHA and matching tree, required setup, and green configured leaf `cheap` check. This receipt is leaf verification, not the later full merge verification. The design assigns that full parallel run to merge and explicitly excludes it from done-criteria. No checks were rerun during review because current evidence is complete and no specific concern requires another run.

Readiness has `grants: []`, `env_names: []`, and no missing environment values. This review launched no covered operation. The 20 implementation check logs have 20 matching completed-check timing records, with no missing or unrecorded log. No paid launch or live mutation is claimed or required by this leaf.

## Test-Change trailers in base..HEAD

Applied the path rule in akrogon's `src/test-files.ts`, including `fixtures/` paths. All changed old test/fixture paths are cited. No old assertion or fixture was deleted.

1. `a1413273c21979e5f9c8818ca84d3d912d46b651`: `Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts leaf design D3: delayed gallery-640w fetch over the storefront dist proves the old load-then-resize order reads an incomplete candidate and requests the lazy image; no existing expectation changed`. Accepted: new criterion-1/2 boundary case, with the old-order red kept.
2. `807a359aef6c64ae58c8b78488b65ee152bc3d41`: `Test-Change: .claude/skills/admin-satellite-discard/test/reject-branch.test.ts — brief criterion: exit-code assertions carry the child's stderr; no existing expectation changed`. Accepted: brief item 3 and C6 require these message-only changes; exit expectations remain identical.
3. `f4c604e551984ff77e77456919d6a6036dbd1671`: `Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts leaf criterion 2: /_capture-hook-mark fetch delimits the delayed capture's request window from the deliberate script-off reload; no existing expectation changed`. Accepted against the real `measureOnce` hook/reload sequence and old-fixture red, as assessed above. The request-window change affects the newly added case, not the pre-existing storefront assertions.
4. `07aeba3b7ce434137d42e91de7f15ae327b57799`: `Test-Change: .claude/skills/test-verify/kit/fixtures/storefront-capture/dist/product.html brief items 1-2: gallery img sized 320x320 and lazy image pushed beyond Chrome's lazy preload distance; fixture input to the unchanged storefront-evidence assertions`. Accepted: explicitly required fixture changes, with old-fixture red and unchanged storefront-suite green. This trailer-only commit supplies the fixture citation for the earlier edits.

The remaining two commits have no Test-Change trailers: `ed5bdf1328da2a4f147a857e9b78e14e9192dbfb` changes product code only; `a481d81ee10747daf30096665673833ed06636d1` changes the fixture covered by the final citation above.
