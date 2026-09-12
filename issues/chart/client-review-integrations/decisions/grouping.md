# How is the portal work grouped?

## Question
One issue `portal-integration-bridge` with leaves split on the key-kind boundary: skeleton + doctor; push commands (client key); pull and catalog commands (partner key plus vault); activation. Or fewer leaves?

### Carries
- Tests live in `integrations/tests/`, run by `test:integrations`; no collision with hook-test-consolidation.
- Write guard is `--agent-acknowledged-write true` (`integrations/_runner.ts:57-59`); the seed's flag name is wrong.

## Findings
See ../slots/map-merged.md F9 and ../slots/map-rebuttal-B.md.
- (A) Three leaves plus activation; push and pull run in parallel behind the skeleton. (B, conceded) Three leaves map onto the key-kind boundary.

## Resolution
Operator 2026-09-12: "5a". One issue `portal-integration-bridge`, four leaves: `portal-skeleton-doctor`; `portal-push-commands` and `portal-pull-and-catalog` in parallel behind it; `portal-activation` behind all three. Foreclosed: two-leaf serial split.
