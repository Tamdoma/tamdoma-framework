# Isolated green reruns do not establish failure cause

Case: test-verify-contradictions merge at 438fb1b892ebf7ca78b82f65ab5d81f0a6cf726d. The required framework:verify run completed red because a deployment regression received ECONNRESET fetching hero-1400.png instead of the expected route-comparison error.

Evidence: review-B.md records the full failing output and terminal result. A's isolated base and head deployment reruns each completed with 346 pass, 0 fail. Their logs are implementation/baserun/test-cf-workers-deploy-base.log and test-cf-workers-deploy-head-rerun.log. A reported observing five concurrent framework runs and inferred that concurrency caused the failure. Those observations do not establish the causal link.

Learning: a green isolated rerun establishes only that the failure did not recur in that run. Record a concurrency explanation as a hypothesis unless a controlled reproduction or trace establishes it. Keep the original mandatory aggregate check enforced.

## 2026-11-17: satellite-research-counts, F6 re-check

Case: merge verify `ec53e364-b2b9-48ae-a82c-f8c627f633aa` on `a15c06e42f235081bb9af824398531b7f049ee99` timed out the design-prep two-cycle sequence at 5069ms against its 5000ms limit. The leaf changes pool research behavior, not the design-prep implementation or timeout. The repair report describes this as a flake under suite load.

Evidence: `issues/open/satellite-proxies/satellite-research-counts/implementation/check-verify-1794954897879-744101.log` records the original timeout. The filtered retry in `check-f6-retry-1794955065759-1141360.log` passes in 1806ms, and `check-f6-full-file-1794955146731-1155238.log` passes all 63 tests, including the same sequence in 1818ms. The latest configured verify is the cheap lane, not a rerun of the full merge suite.

Learning: the retry evidence supports an inconsistent test outcome, not a proven suite-load cause. Keep that explanation as a hypothesis and leave the full merge check enforced. This is a judgment Nit with no new issue or fixed-text check.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.repair "A failing unit with no cause in the leaf's diff" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
