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
