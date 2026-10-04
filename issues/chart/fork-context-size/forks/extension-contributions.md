# Fork: extension contributions (Z1)

## Question
Q22 An extension's `contributions[]` entry may list `subroutines` for a target phase. Those entries are validated but never reach the fork (`extension-composition.md:58`, `docs/extensions.md:39-45`, `extension-registry.ts:307`). How may a contribution change what the target phase runs, now that routes are static named lists in the skill?

## Carries
- 5a/8a (routeless-phases): every blueprint and extension phase names `route:`. Inserted phases moved `subroutines:` to `route:`. Contributions left open and blocking: do not delete them until a route carries that work (routeless-merged Y5).
- 20a/21a (direct-mode-route): routes are the only dispatch unit, refusal lists routes with their subroutines.
- overflow 12a: size checked at handoff validation from the resolved route.

## Round (2026-10-04)

Views: slots/ext-A.md, ext-B.md, ext-C.md. Merge and rebuttals: slots/ext-merged.md, ext-rebuttal-B.md, ext-rebuttal-C.md.

Presented: Q22 (22a remove the key, contributions carry `inputs` only, extra work is an inserted phase; 22b contribution `route:`; 22c append at dispatch; 22d keep). Q23 fixture's invariant check (23a drop it, one negative test, docs claim only what is proven; 23b second attach point after `fixture-final-check` with an inserted phase on route `invariant-adherence`). Input merge code proposed as its own issue.

## Answer (2026-10-04)

Operator: "22a | 23a".

- 22a: remove `subroutines` from contributions. A contribution carries `target_phase` and `inputs` only. Extra work is an inserted phase with its own route. The extension validator rejects the key in a contribution. Remove or fix: `extension-registry.ts:47,307`, `schemas/extension.schema.yaml:102-108`, `extension-composition.md:58,61-66,165`, `docs/extensions.md:35,39-45,105`, meta-create-extension (`write-definition.md:43`, `intent-normalization.md`, `sufficiency-analysis.md:52-74`). The fixture manifest and its consumer copies ship in the same release as the validator change.
- 23a: drop `verify/invariant-adherence` from the fixture contribution, keep its `inputs`. Rewrite `fixture-extension-proof/extension.md:64-71` to claim only what is proven (inserted phases with routes). One negative fixture: a contribution carrying `subroutines` is rejected. It replaces the contribution half of `fail-subroutine` and the three `fail-merge-subroutine-*` fixtures. The duplicate check against `phase.subroutines` (`extension-verify-gates.test.ts:334-361`) is deleted, not ported.
- Reason: no real extension uses the key, and the entry never ran.
- Input merge in code: its own issue (Off route).
