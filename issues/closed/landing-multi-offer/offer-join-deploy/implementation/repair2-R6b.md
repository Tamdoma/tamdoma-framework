# Repair2 R6b: delegated photo provisioning scope (B-F2 continued)

## 1. Goal

Thread the offer destination through the delegated `_shared` photo provisioning contracts so offer runs satisfy the scoped media rule end to end.

## 2. Numbered acceptance criteria

1. `_shared/subroutines/media/resolve-assets.md` gains optional `offer_slug`: when bound, resolved photo destinations and manifest values scope under `public/offers/<slug>/` (bytes) and `/offers/<slug>` (URLs); unbound behavior byte-identical.
2. `_shared/subroutines/prep/media-asset-preparation.md` gains optional `offer_slug`: when bound, the copy contract targets `<target_base_path>/public/offers/<slug>/images/<subdir>/` preserving source names; unbound contract byte-identical.
3. `phases/media-asset-integration.md` Steps 1A/1B forward the bound `offer_slug` to both delegated calls, and its verification steps check the scoped destinations when bound (shared destinations when unbound).
4. The `test/offer-scoping/` media case models the delegated provisioning (resolve → prepare with forwarded scope) instead of synthesizing scoped bytes directly, and still asserts hub bytes identical plus offer outputs placed. Plus doc-contract greps pinning the new sections in the two `_shared` docs.
5. All existing scoping cases plus `contracts:verify` green (additive optional inputs are shape-safe).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/subroutines/media/resolve-assets.md` (full: inputs, copy contract)
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md` (full: inputs, copy contract)
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` (Steps 1A/1B call sites, verification steps, R6's Offer-Scoped Outputs section to extend)
- `.claude/skills/dev-build-astro/test/offer-scoping/run-fixtures.ts` (media case + DOC_CONTRACTS pattern)
- Leaf `plan.md` check-fix notes round 2 B-F2 (binding rule copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none (R6 landed; this extends it). Wave 2.
Owns: the two `_shared` subroutine docs, `media-asset-integration.md`, `test/offer-scoping/`. No other file.
Consumes: R6's landed scoped sections. Produces: end-to-end scoped provisioning contract.

If existing tests reference these `_shared` docs beyond shape validation (only `validate-handoff-schema.test.ts` is known), keep them green; a surprising consumer is a mismatch, not an edit.

## 5. Do-not, reasons and exceptions

- Do not change unbound behavior in any of the three docs. Reason: shared procedures serve all flows. Exception: none.
- Do not touch the gate, deploy-core, reservation, or other fixtures. Reason: independent picks. Exception: none.
- Do not weaken existing fixture assertions. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Both `_shared` docs for criteria 1-2: optional `offer_slug` + scoped copy contracts.
2. `media-asset-integration.md` call sites + verification for criterion 3.
3. Fixture rework for criterion 4: delegated model red before the doc edits, green after; doc contracts added.
4. Full scoping runner plus section 7 command for criterion 5.

Advisory size: about 5 files and under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
