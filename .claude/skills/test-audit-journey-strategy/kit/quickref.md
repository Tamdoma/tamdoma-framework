---
version: "1.0.0"
skill: test-audit-journey-strategy
---

# Journey Strategy Audit Quick Reference

## Scope Dispatch

| Scope | Subroutine |
|---|---|
| intake | r0/record-intake |
| harvest | r0/harvest-surfaces |
| recon | r0/recon-category |
| sweep | r0/sweep-signals |
| keywords | r0/extract-keywords |
| substrate | r0/synthesize-substrate |
| diffusion-curve | phases/build-diffusion-curve |
| reach | phases/build-reach |
| relevance | phases/build-relevance |
| relatability | phases/build-relatability |
| manifesto | phases/build-manifesto |
| identity | phases/build-identity |
| nurture | phases/build-nurture |
| crm | phases/build-crm |
| reliance | phases/build-reliance |
| reality-pr | phases/build-reality-pr |
| reality-audit | phases/build-reality-audit |
| report | report/build-report |
| promote | finalize/promote-deliverable |
| distill | finalize/distill-business-strategy |

## Required Path

All producer scopes write under:

```text
.spec/workspaces/strategy/deliverables/audit/journey-strategy/[client_slug]/
```

`distill` reads that run directory and writes the consumables under `strategy_output_path` (default `.spec/workspaces/[workspace]/deliverables/audit/journey-strategy/[client_slug]/distilled/` built from the active workspace plus `client_slug`).

## Checks

| Check | Pass Condition |
|---|---|
| Blueprint scopes | 20 `test-audit-journey-strategy` scope tokens (19 blueprint producers plus `distill`) map to catalog rows. |
| Method source | Leaves read the shared Journey Strategy libraries instead of inlining methodology. |
| Promotion | `promote` declares shared ownership for `audit/journey-strategy`. |
| Verification | `test-verify` owns coverage scopes; this skill does not fabricate them. |
