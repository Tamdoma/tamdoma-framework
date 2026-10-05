# Isolated green reruns do not establish failure cause

Case: test-verify-contradictions merge at 438fb1b892ebf7ca78b82f65ab5d81f0a6cf726d. The required framework:verify run completed red because a deployment regression received ECONNRESET fetching hero-1400.png instead of the expected route-comparison error.

Evidence: review-B.md records the full failing output and terminal result. A's isolated base and head deployment reruns each completed with 346 pass, 0 fail. Their logs are implementation/baserun/test-cf-workers-deploy-base.log and test-cf-workers-deploy-head-rerun.log. A reported observing five concurrent framework runs and inferred that concurrency caused the failure. Those observations do not establish the causal link.

Learning: a green isolated rerun establishes only that the failure did not recur in that run. Record a concurrency explanation as a hypothesis unless a controlled reproduction or trace establishes it. Keep the original mandatory aggregate check enforced.
