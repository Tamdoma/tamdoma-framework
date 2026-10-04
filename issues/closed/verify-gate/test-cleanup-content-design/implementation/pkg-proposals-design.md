# package.json proposals - W2-U5 design cluster

Owned script lines edited in-place (allowed per D8): `test:local-business-coverage`,
`test:canonical-section-coherence`, `test:token-contrast` (appended `&& bun test ./<aggregation test>`).

## Proposals

- add test:ecommerce-coverage - `bun .claude/skills/design-create-components/scripts/verify-ecommerce-coverage.ts`
  - Reason: a complete, green coverage verifier (verdicts EC-1..EC-9, all keep) guarding the e-commerce
    component-coverage contract in kit/contracts.md; runs in ~0.2 s but is not wired into any script.
  - Chain segment proposal (wiring unit owns chain membership): insert `&& bun run test:ecommerce-coverage`
    after `bun run test:local-business-coverage` in `framework:verify:core`.

- chain membership for existing test:stem-sampling
  - `test:stem-sampling` already exists (`bun .claude/skills/design-create-components/scripts/verify-stem-sampling.ts`)
    and passes, but is absent from `framework:verify:core`. Verdicts SS-1..SS-3 all keep.
  - Chain segment proposal: insert `&& bun run test:stem-sampling` after `bun run test:local-business-coverage`
    in `framework:verify:core`. Not an owned line so not edited here.

## Not proposed

- No script for `verify-satellite-tokens.mjs`: its consumer is `verification-gates.json`
  (gate `satellite-tokens-schema`) and it is exercised by `.claude/hooks/tests/verification-gates.test.ts`.
  A package.json entry would not make it run more often.
