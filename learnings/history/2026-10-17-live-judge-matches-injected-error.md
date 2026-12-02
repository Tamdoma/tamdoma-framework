# Live judge matches injected error

## Case

2026-10-17, execute-entry review B, head `ac386d87d8c29d18425538d4e9094e1597705e15`, finding F1 in `issues/open/analytics-apply-run/execute-entry/review-B.md`.

`run-execute-branch-live.ts` judges the apply session by searching the full child transcript for `DESIRED_STATE_MISMATCH`. The actual handoff objective and injected procedure already contain that token. Keeping only the recorded user entries, with every assistant action removed, still satisfies the predicate.

## Evidence

`check review-B-guard-proof: 0 issues/open/analytics-apply-run/execute-entry/implementation/check-review-B-guard-proof-1792252913817-2448279.log`, read through `akrogon log`. The committed apply transcript supplies the input. The real captured final response did halt correctly, but the judge cannot distinguish it from the requested behavior appearing only in input.

## Learning

Identify which agent-produced result proves the required outcome before testing transcript content. Instructions, tool-read documents and echoed inputs describe intended behavior and cannot establish that it happened. Demonstrate rejection when the observed result is removed or replaced. This is an evidence-judgment lesson, not a ban on transcript string searches or a requirement for fixed prose formatting.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/chart-issues/assets/standing-design.md § Standing design lines "A script decides only what has one right answer" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: standing-design lets a gate advance on product state, never on model wording; the line now judges the produced result instead of matching transcript text
