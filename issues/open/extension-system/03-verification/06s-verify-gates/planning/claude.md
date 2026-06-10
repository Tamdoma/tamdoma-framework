# Position

Split the four checks by their natural owners instead of forcing all four into one script: Phase Contracts coverage belongs inside `contracts-verify.ts`, which already owns blueprint phase-boundary contract coverage for `framework:verify`, while id-resolution, schema validity, and subroutine existence are registry-shaped checks that mirror what the browser-pack verification already does and fit one new focused sibling script (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/docs/browser-packs.md`, Verification).

# Recommended Direction

- Check (c) — extension Phase Contracts coverage: extend `contracts-verify.ts` so a selected-extension splice point contributes its phase boundaries to coverage; extension definitions carry their own Phase Contracts rows in `extension.md` and the verifier reads them the way it reads blueprint contract tables today.
- Checks (a), (b), (d) — new script `.claude/workflow/scripts/verify-extensions.ts` registered in `framework:verify`:
  - (a) every `extension_points:` `offers:` id resolves to a registry folder whose manifest `id` matches (the browser-pack id-resolution precedent), and every `after:` names an existing phase in the same blueprint;
  - (b) every `extension.yaml` validates against `extension.schema.yaml`;
  - (d) every `contributions[].append_subroutines` entry resolves to the target skill's on-disk `subroutines/<partition>/<name>.md`, reusing the exact rule mini-blueprint walking enforces for non-empty `subroutines:` (`.claude/workflow/orchestrator/mini-blueprint-plan.md`, Subroutine Validation).
- Fixtures: a dedicated fixture corpus (pass case + one mutated fail case per check) under the workflow fixtures convention; never source from live `issues/open/` (`.claude/docs/framework-overview.md`, Verification).
- All four checks blocking from day one (operator-locked decision 8); failure messages name the offending file, field, and id.

# Risks

- Extending `contracts-verify.ts` touches a verifier other surfaces depend on; its existing regression test (`.claude/hooks/tests/test-contracts-verify.ts`) must gain extension cases in the same change, or the splice lands untested.
- Check (d) reads consumer skill trees; a skill refactor that moves a subroutine partition will start failing extensions — that is the check working as intended, but the failure message must say which extension references the moved file or the operator will debug the wrong surface.
- Ordering: this leaf lands before the fixture extension exists; the fixture corpus inside this leaf must therefore be self-contained miniature definitions, with the integration leaf's real fixture re-proving the gates end to end.

# Simpler Alternative

All four checks in `contracts-verify.ts`. One registration, but it bloats a contract-coverage tool with registry/schema/filesystem concerns and makes its regression suite cover two unrelated domains. Rejected on single-purpose grounds; the two-owner split matches what each tool already does.

# Checklist

- [ ] `verify-extensions.ts` with checks (a), (b), (d), registered in `framework:verify`.
- [ ] `contracts-verify.ts` extended for check (c) with extension contract-table reading.
- [ ] `test-contracts-verify.ts` gains extension coverage cases.
- [ ] Fixture corpus: one pass + four named fail fixtures (unresolvable id, schema-invalid manifest, uncovered boundary, missing subroutine).
- [ ] No live `issues/open/` data consumed by any check.
- [ ] Failure codes/messages name file, field, and extension id.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-06-10: Independent Claude planning position written during series materialization.
