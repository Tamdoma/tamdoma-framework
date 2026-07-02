# Seeded Issue

## User Intent Snapshot

The operator is productizing blueprint extensions (first real consumer: a strategy extension contributing a `strategy_path` input and subroutines into five phases across three website blueprints) and wants the extension system hardened so that any statically detectable extension-to-host incompatibility fails at verification time, for every registry extension and every offering blueprint, not mid-walk at runtime.

## Observed Symptom

An extension whose contribution merge would fail — a contributed `inputs` key colliding with the target phase's own `inputs` (or with another selected extension's contribution), or a contributed subroutine duplicating a target phase's own `subroutines[]` entry (or another selected extension's) — passes `framework:verify` cleanly. The failure only surfaces at runtime, when the orchestrator drafts the target phase handoff and the composition merge rules halt on the duplicate entry or key collision. By then the operator has selected the extension and the blueprint walk is already underway, potentially many phases deep.

## Expected Behavior

Extension verification catches statically knowable merge conflicts before any run: for each registry extension, for each blueprint whose `extension_points[]` allowlist offers it, and for each allowlisted extension combination at the same attach surface, the verifier detects contributed `inputs` keys that collide with the target phase's declared `inputs` or with another offered extension's contribution to the same phase, and contributed `subroutines` entries that duplicate the target phase's own array or another offered extension's contribution. Findings are blocking, like the existing attach-point and `target_phase` findings.

## Violated Intent

Extensions are declarative composition units precisely so their compatibility with host blueprints can be judged from manifests alone. The composition runbook's forward-verification contract explicitly assigns "duplicate final `subroutines` entries after contribution merge" and "contributed `inputs` key collisions" to the verification lane. Selecting an extension is an operator commitment; a statically foreseeable halt firing mid-walk instead of at verify time breaks the fail-early promise the rest of the verification lane keeps.

## Why This Is Systemic

The gap applies to every current and future registry extension against every offering blueprint — it is a missing check class in the shared verification lane, not a defect in any single extension or blueprint. It compounds combinatorially: a single extension can be clean against one host and conflicting against another, and two individually clean extensions offered at the same attach point can conflict with each other. No author of any one extension can guard this locally.

## Broken Systemic Contract

The extension composition runbook promises a forward-verification set that includes duplicate merged-subroutine detection and contributed-inputs collision detection; the live extension verification lane implements the rest of that set (attach-point semantics, schema validation, Phase Contracts coverage, `target_phase` existence in attaching blueprints, contribution-subroutine on-disk resolution) but not these two checks. The runtime merge rules remain the only enforcement, which makes them a runtime-only contract for a statically decidable property.

## Scope Of The Problem

- The extension verification lane (`framework:verify` extension gates and their finding model).
- All registry extensions under the extension registry, evaluated against every blueprint that offers them, including multi-extension combinations allowlisted at the same attach point.
- Runtime merge behavior stays authoritative and unchanged; the verification lane gains parity for the statically decidable subset.

## Recommended Direction

Extend the existing extension verification lane — the same finding model and fixture-driven pattern used for attach-point and contribution checks — rather than adding any new mechanism. For each extension × offering blueprint pair, and for each allowlisted extension combination per attach surface, statically simulate the documented merge order and emit blocking findings for: contributed `inputs` key colliding with the target phase's declared `inputs`; contributed `inputs` key colliding with another offered extension's contribution to the same target phase; contributed subroutine equal to an entry already in the target phase's `subroutines[]`; contributed subroutine duplicating another offered extension's contribution to the same target phase. Add red/green fixtures for each finding class alongside the existing extension-verify fixture corpus. Keep the runtime halts in place as the last line of defense.

## Acceptance Criteria

- A fixture extension contributing an `inputs` key that a target phase already declares produces a blocking verification finding naming the extension, blueprint, phase, and key.
- Two fixture extensions allowlisted at the same attach point contributing the same `inputs` key to the same target phase produce a blocking finding.
- A fixture extension contributing a subroutine already present in the target phase's `subroutines[]` produces a blocking finding; likewise for two extensions contributing the same subroutine to the same phase.
- All existing green extension fixtures still pass; the real registry passes against all offering blueprints.
- Runtime merge halts remain unchanged.

## Constraints And Exclusions

- No new hook, schema field, manifest field, or activation mode; this is verification-lane parity only.
- Do not relax or alter the runtime merge rules; verification duplicates their decision statically, it does not replace them.
- Conditional or per-host contribution variance (making contributions differ by blueprint) is out of scope; v1 declarative semantics stay as they are.
- The strategy extension itself (the consumer that surfaced this) is a separate issue and excluded here.

## Sanitized Evidence Summary

While planning a multi-blueprint extension that contributes one input key into five identically named phases across three blueprints, a review of the verification lane showed that attach-point, schema, coverage, `target_phase` existence, and subroutine-resolution checks all run statically, while the two merge-conflict checks the composition runbook assigns to forward verification (inputs key collision, duplicate merged subroutine) exist only as runtime halts during handoff drafting.

## Grounding Anchors

- `.claude/docs/extensions.md`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/schemas/extension.schema.yaml`
- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `.claude/hooks/infrastructure/extension-registry.ts`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`

## Doc/Code Tensions

- `extension-composition.md` (Forward Verification Handoff) lists "duplicate final `subroutines` entries after contribution merge" and "contributed `inputs` key collisions" as checks the verification wave should encode; `test-extension-verify-gates.ts` implements the other listed checks (attach points, dangling ids, unresolved selections, `target_phase` existence, contribution-subroutine resolution) but not these two — the delta this seed names.
- The originally suspected gap (dangling contribution `target_phase` silently no-oping) is in fact covered: the live verifier emits a blocking finding when a contribution's `target_phase` does not exist in an attaching blueprint.
