# Merged: extension contributions (Q22)

Sources: ext-A.md, ext-B.md, ext-C.md. 2026-10-04, HEAD 89714d0ae.

## Findings

- M1 (A,B,C) Only `fixture-extension-proof` puts `subroutines` in a contribution (`extension.yaml:19-24`, entry `verify/invariant-adherence` into `fixture-final-check`). Every other hit under ~/Work is a copy of that fixture or a hook test fixture. No real extension uses the key. journey-strategy-buildout contributes `inputs` only (C: the route's subroutines react to `strategy_path`).
- M2 (A,B,C) The entry never runs. `fixture-final-check` has `route: fixture-final` = `[verify/render-coverage]` (`test-verify/SKILL.md:70-71`). `extension-registry.ts:307` parses the key and nothing else reads it.
- M3 (A,B,C) Docs disagree. `fixture-extension-proof/extension.md:64-71` and (B) `extension.schema.yaml:102-108` promise ordered append. `extension-composition.md:58,62-65` and `docs/extensions.md:39-45` say entries validate but do not run. `meta-create-extension/.../write-definition.md:43` still writes the key, and (B,C) its intent-normalization and sufficiency-analysis validate it as if it ran.
- M4 (A,B,C) `extension-verify-gates.test.ts:264-300` checks existence only. `:334-361` checks duplicates against `phase.subroutines`, a key 8a removes. (C) The checker lives inside the test file.
- M5 (B,C) No shipped code merges contributed `inputs` either. The orchestrator model does it from the runbook (`extension-composition.md:44-55`).
- M6 (B) `handoff.route` overrides the phase route (`inject-context.ts:104-109`), so any contribution-set route could be bypassed by a later override, replay or direct print.

## Q22 options

- Remove the key, contributions carry `inputs` only, extra work is an inserted phase with its own route (A 22a, C O1, B 1b as second choice).
- Replace the key with a contribution `route:` naming a complete route of the target skill, applied only when the extension is selected, base route kept as an exact prefix, different routes from two selected extensions halt (B 1a, recommended). A and C list it as later and compatible.
- Append at dispatch (all reject: lists outside named routes, size depends on selection).
- Keep as is (all reject: the silent class 5a removed).

## Disagreement

- D1 Remove (A,C) vs contribution route (B). B: removal loses the fixture's same-phase "invariant check after render coverage", and an inserted phase changes lifecycle and order (attach point is only after `fixture-setup`, so an inserted check would run before render coverage). A, C: no real user, YAGNI, can be added later without conflict.
- D2 (B, conditional on 1a) Q22b: a targeted `handoff.route` on a contributed phase must equal the effective route (2a), or keep the base route as prefix (2b), or stay free (2c).
- D3 The fixture's invariant check after O1: (C) drop it, or put it in `fixture-final` (then it runs without the extension too). (A) drop the claim or insert a phase. (B) keep equivalent positive and negative coverage under the new contract, not delete.

## Missing forks

- (C) Input merge and its collision rule have no shipped code (M5). Same class as a doc-only rule. Outside the size problem.
- (C) `redirect-continuity` phase-level `subroutines:` is 8a work, not this fork.
- (C) Stale consumer copies of the fixture: validator change and fixture update ship together.

## After rebuttals

Sources: ext-rebuttal-B.md, ext-rebuttal-C.md.

Agreed now:
- (A,B,C) D1: remove `subroutines` from contributions. B changed from contribution route. D2 falls away. Cost list adds `schemas/extension.schema.yaml:102-108` (B, C agrees), which also promises the append.
- (B,C, A agrees) An inserted phase at the fixture's only attach point (after `fixture-setup`) runs before `fixture-final-check`, so it does not replace the fixture's "after render coverage" order. A's 22a wording overstated this.
- (A,B,C) Input merge and its collision checker (inside `extension-verify-gates.test.ts:311-405`, walking the allowlist union, not the selected set) are their own issue. (C) Under remove the size check already sees contributed inputs, because they are in the handoff JSON the orchestrator writes. (B) Until that issue lands, the fixture must not claim to prove input merge.

Still split:
- S1 The fixture's invariant check. (C, A) drop it from the fixture: it has never run, nothing depends on it. Replace tests, not delete: one negative fixture where the validator rejects a contribution `subroutines` key (replaces `fail-subroutine` contribution half and three `fail-merge-subroutine-*`). Rewrite `extension.md:64-71` to claim only what is proven. (B) keep it: add an attach point after `fixture-final-check` and insert a phase there on the existing `invariant-adherence` route, so the check runs after render coverage only when the extension is selected.
