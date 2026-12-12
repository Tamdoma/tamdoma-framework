# Directory proof scope can reach live tests

## Case

2026-12-06, deploy-trim-area F8. Replacing the explicit ten-file Workers package lane with its whole test directory reached the pre-existing live media-range test. The test spawned a real script and deployed `probe-20261206-mediarange-1` through five configurations despite this leaf having no live grant and requiring fixture-only proof. The embedded G3b label belonged to the old test and did not add authorization to this leaf.

## Evidence

Run `79a2bacf-fceb-4631-a2d3-4c6060ac9734` retained 408 pass / 1 fail, but its wrapper recorded exit 0. The local report identified a failed cold-cache MISS assertion and successful delete plus authenticated absence 404 / 10007. B retained the relevant report fields under the authoritative leaf and corrected the incident/command record without a fresh live call. The original ten-file proof had already passed all 408 cases.

See `issues/open/lean-tests/test-trim/deploy-trim-area/review-B.md` F8 and third repair; `implementation/b3-live-run-record.json`; `check-r2-workers-1796542834061-2502694.log`; `check-r2-workers-unit-1796542913410-2548224.log`.

## Learning

A folder root changes which operations a proof command reaches. Inspect the reached tests and compare their operations with the current leaf’s plan and grants before replacing an explicit lane. A legacy grant label in a test is not standing authorization for a different leaf. Keep the tested command’s status before shortening its log for display.

This is judgment guidance for proof-scope and operation selection, not a proposed classifier or new runtime gate. It requests no permanent test or seed issue. Left uncommitted in the registered checkout for the operator.

2026-12-12: rewritten against /home/ivan/.akrogon/releases/7959d93afcc4827774a0f64c76de12c897bef8d0/skills/lifecycle-rules.md § Grant reuse and paid sessions at release 7959d93afcc4827774a0f64c76de12c897bef8d0, approved by Ivan Juras: the installed step covers the lesson only in part (the grant comparison exists but does not say a folder root can reach unnamed live tests)
