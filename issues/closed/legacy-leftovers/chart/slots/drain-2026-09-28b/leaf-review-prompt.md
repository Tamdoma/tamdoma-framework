# Leaf draft review, drain 2026-09-28b

Review as the implementer who must satisfy these contracts. Read-only on the repo. Do not read the other slot's review.

Drafts (each has ISSUE.md and per-leaf brief.md, design.md, state.yaml):
- issues/chart/satellite-approval-gate/slots/leaf-draft/
- issues/chart/audit-prose-and-log/slots/leaf-draft/
- issues/chart/plain-fixes/slots/leaf-draft/
- issues/chart/route-source-map/slots/leaf-draft/
- issues/chart/cf-deploy-fixes/slots/leaf-draft/
- issues/chart/phase-commits/slots/leaf-draft/
- issues/chart/legacy-leftovers/slots/leaf-draft/

Operator decisions are in each chart's forks/ files and copied into each design. Do not reopen them.

Check each leaf against live code: every criterion is achievable inside the leaf's owned surfaces and dependencies, cited file:line claims are true, nothing names an `issues/` path as work, test commands exist in package.json, negative cases are real, blocked-by is an actual prerequisite, missed surfaces (callers, tests, checksums, docs) are named.

Write only disagreements and missing items, each with leaf, criterion number, evidence (file:line) and the exact replacement text you propose, to issues/chart/legacy-leftovers/slots/drain-2026-09-28b/leaf-review-<SLOT>.md. Under 80 lines. "No disagreements" for a leaf you accept.
