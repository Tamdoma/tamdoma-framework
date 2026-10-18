# Lens pull-asset

## Question
Q1: What happens to #249, the missing lens pull-asset command?
- Close it as not a framework defect (A).
- Hold it until the consumer supplies the source of commit 76b36b75f (B).
- Write pull-asset in the framework (C).

### Carries
None.

## Findings
- `integrations/lens/commands/pull-asset.ts` is absent on main, and `index.ts:12,32,40` registers no pull-asset (A,B,C).
- Commit 76b36b75f is absent from local history. A and C read it as consumer-local. B holds that absence does not prove where it came from (B rebuttal R3).
- Registering the command alone would import a missing file (B).

## Taken
2026-10-17, A's pick under autopilot (not an operator answer):
1. #249 is not a framework defect and goes under Off route. The framework repository has no commit `76b36b75f` (`gh api repos/Tamdoma/tamdoma-framework/commits/76b36b75f`, HTTP 422 "No commit found", 2026-10-17), and main never held `pull-asset.ts`. Closing the GitHub issue is offered to the operator at pass end, because nothing delivered it. The other path offered is to supply the command's source as a new seed to bring it into the framework.
- Rejected: write or register it now, because there is no source and registration alone imports a missing file (A,B). Hold, because a hold with nobody asked for the source has no outflow (A).
- Standing dissent (B, rebuttal R7): hold until the source and repository are known. The 422 shows only that the identifier does not resolve in the framework repository.
