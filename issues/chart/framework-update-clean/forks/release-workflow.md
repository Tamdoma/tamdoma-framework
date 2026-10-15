# Release workflow

## Question
Q1: Does the release snapshot stop shipping `.github/workflows/release-branch.yml`, amending the closed lock "Foreclosed: producer strip list beyond issues/"?
- Remove only release-branch.yml (B,C).
- Keep shipping it, and consumer pushes keep failing without the workflow token scope.

### Carries
- Closed lock: issues/closed/framework-update-snapshot/chart/forks/ownership.md line 10, ".github/ ship" and "Foreclosed: producer strip list beyond issues/".

## Findings
- `release-branch.yml:39` removes only `issues` from the release index (C).
- New evidence since that lock: consumer pushes fail without the GitHub workflow token scope, and deleting the file locally halts update with localEdits (#250).
- Installed copies retire through normal update ownership (`run-factory-update.ts:404-412`) (B,C). Map A's whole-.github variant is dropped (A spot-check).
