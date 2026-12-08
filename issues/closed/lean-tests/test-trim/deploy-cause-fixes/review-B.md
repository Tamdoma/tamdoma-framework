# Review B: deploy-cause-fixes

2026-12-06, initial `check.review`, `implement: inline`.

Base: `a1ae7821c62e7e2289e18639cff3cf0be530fac4`.
Reviewed head: `b295fd21d1944cce2eeb8497f4a7904c4e890a52`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and decisions

Read the brief, design, plan including implementation notes, implementation report, readiness contract, standing design and check-issue references. Reviewed the whole three-file diff and its callers. The worktree is clean. No peer review was read.

The branch contains exactly the three requested cherry-picks, in order: `4a8d6f2b56`, `311928fac9`, `b295fd21d1`. The media-range and capture files match their original commits' post-state. The package change adds only `--timeout=30000` to `test:cf-pages-deploy`. No new test file, removed case, filter or disabled runner ships in this diff.

| Plan decision | Judgment against brief and design |
| --- | --- |
| D1 | Accepted. The cherry-picks preserve the requested changes and commit messages. No scope adjustment was needed. |
| D2 | Accepted with the recorded implementation note. The revised witness still forces a browser stall across failure-path teardown. The before run demonstrates unbounded close time rather than the old Playwright drain wedge. The after run demonstrates the added bound on the same correctly-decided failure. The brief requires the forced cause before/after, not a particular Playwright implementation of the wedge. |
| D3 | Accepted. Four contention rounds did not reproduce a timeout. The planned latency-injection alternative then produced the 5000ms failures and passing cases beyond that deadline with the floor. |
| D4 | Accepted. Delaying the actual kit cancellation by 1500ms exercises the named propagation wait through real Miniflare and the origin socket. The existing assertion fails before polling and passes afterward. |
| D5 | Accepted. Both complete lane scripts were run on the final head. This covers the lane wiring as well as the changed test and capture consumers. |

## Verification evidence

Read back the cited reproduction logs with `akrogon log`, and the final lane and cheap-check summaries. Existing evidence is sufficient, so no review rerun was needed.

| Criterion | Accepted evidence |
| --- | --- |
| C1: timeout floor and capture teardown | `check pages-red-inj: 1`, `implementation/check-pages-red-inj-1796523137471-3343168.log`: both instances fail, with eight recorded 5000ms timeout diagnostics. `check pages-green-inj: 0`, `implementation/check-pages-green-inj-1796523265021-3367131.log`: both instances exit 0 after running 271 tests each, including passing cases at 5605.61ms and 6235.20ms. `check cap-red: 0`, `implementation/check-cap-red-1796522590017-3210848.log`: observed capture return at 90772ms, with close consuming 60064ms. `check cap-green: 0`, `implementation/check-cap-green-1796522686340-3221035.log`: capture return at 40679ms during the same 90-second browser freeze. The capture probes intentionally report timings with exit 0. Their observed before/after behavior, not an exit-code change, proves the bound. Both reject with the same settle failure. |
| C2: cancel propagation | `check mr-red: 1`, `implementation/check-mr-red-1796522066034-1956788.log`: the named case fails because `windowFetch.cancelled` remains false after the fixed wait. `check mr-green: 0`, `implementation/check-mr-green-1796522493186-3203995.log`: the same case passes at 1582.64ms with the delayed kit. The retired leaf's `implementation/rescue-pack.md` identifies the real 2026-11-26 rescue, and the brief explicitly accepts forced delay after stress failed to reproduce it naturally. |
| C3: touched lanes pass | `check lane-workers-r: 0`, `implementation/check-lane-workers-r-1796526093464-368514.log`: 675 pass, 0 fail, 11 files. `check lane-pages-r: 0`, `implementation/check-lane-pages-r-1796526133906-378114.log`: 271 pass, 0 fail, 13 files. Both runs follow the final rebase. |

Required leaf checks have a green receipt for the exact reviewed head: run `09529963-bf18-4118-abd8-9cb65dec4b22` in the registered checkout's `issues/verify-runs.jsonl`, base as recorded above, setup exit 0 and cheap exit 0. Logs: `implementation/check-setup-1796526139091-386707.log` and `implementation/check-cheap-1796526176743-386707.log`. No known-red judgment or merge-check run is needed for this review.

The rebase changed no deploy-lane files, browser-owner inputs or lockfile. Its package changes concern other script lines. The final lane runs and verify receipt remove any freshness concern. The abandoned admission-wait invocation has a recovery record in `implementation/cleared-lane-pages.md`; it launched no check or grant resource. Readiness grants are empty and the proofs use local fixtures. There were no paid sessions to reconcile.

## Test-Change trailers

One trailer exists in `a1ae7821c62e7e2289e18639cff3cf0be530fac4..HEAD`, on `4a8d6f2b56`:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/media-range.test.ts test source — cancel propagation now polled to a 7s bound instead of a fixed 250ms settle; rescue cause fix

Accepted. This is the only changed path classified as a test by `src/test-files.ts`. Its commit body identifies the named rescued case and propagation mechanism, corroborated by the retired rescue record and this leaf's forced-delay pair. The assertion remains cancellation plus an incomplete origin stream. No added test file requires a new-file reason, and no deletion uses a ledger exception.

## Documentation and disposition

Opened `docs/reference-index.md`, the deploy skill's documented behavior, its review-deploy procedure and the testing guide, then traced `captureSite` through the unchanged-output gate and shared-browser test callers. No documented behavior changed. No `AREA.md`, index or lesson file changes are present in the branch diff.

No reusable Nit remains to record. Ready for the command-owned merge run.
