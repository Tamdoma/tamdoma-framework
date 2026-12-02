# Live gate evidence must establish route completion

Date: 2026-10-07
Case: internal-gate-function, initial slot B review of `01b4a0b00`.

Evidence: the committed pre-page child transcript says analytics halted with `INVALID_CONFIG` and the pre-page gate did not run as a route entry. The driver recognized only lines starting with `HALT`, then accepted its own successful verifier rerun. Its manifest marked the run non-blocking, and all 11 recording replay tests passed.

Learning: a passing diagnostic verifier is not evidence that the live agent completed the intended gate. Confirm reached/completed route outcomes from the live evidence. Judge halt reports by meaning rather than exact wording or line position. Replays should preserve that distinction.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/chart-issues/assets/standing-design.md § Standing design lines "A slow or live-run leaf fixes another leaf's bug in-branch" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
