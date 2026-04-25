# Position

Codex recommends treating this as a high-risk migration issue because both target skills protect framework quality. `test-audit-technical-seo` enforces audit behavior, and `meta-create-skill` creates future framework capabilities. Sloppy extraction here could weaken review gates or generate bad future skills.

The order matters:

1. Migrate `test-audit-technical-seo` first.
2. Verify audit and unit behavior.
3. Migrate `meta-create-skill` only after issue `02` has already updated what it generates.

`meta-create-skill` should not be migrated before its generation contract is corrected. Otherwise the migration may simply reorganize outdated instructions.

# Recommended Direction

For `test-audit-technical-seo`:

- Inventory current SKILL sections, libraries, unit execution fields, and subroutines.
- Keep universal audit discipline in `SKILL.md`:
  - evidence-first findings;
  - technical SEO quality bar;
  - logging contract;
  - HALT behavior;
  - output verification.
- Move specific crawl/planning/check/report procedures into subroutines based on existing structure.
- Preserve all current default-loaded libraries unless conditional context loading has been separately implemented.
- Preserve batch/unit execution contracts and verification gates.

For `meta-create-skill`:

- Confirm issue `02` changes are complete.
- Inventory process sections and kit templates.
- Keep universal meta-skill rules in `SKILL.md`:
  - scope gates;
  - generated artifact expectations;
  - naming rules;
  - handoff/log/HALT;
  - dispatcher table.
- Move specific creation flows into subroutines or kit docs:
  - single-skill generation;
  - partitioned-skill generation;
  - template writing;
  - validation/checking;
  - optional unit execution scaffolding.
- Verify generated artifacts still conform to the new skill-shape contract.

This issue should be especially conservative with wording changes. Preserve exact obligations when relocating them.

# Risks

1. Audit gate weakening.

If SEO audit checks become less explicit after extraction, downstream quality drops. Keep universal audit rules visible and subroutine verification strict.

2. Unit execution drift.

`test-audit-technical-seo` has unit execution behavior. Validate batch/unit inputs and parallel enforcement after migration.

3. Meta generation regression.

`meta-create-skill` is a framework factory. A broken migration can produce broken future skills. Verification should include a generated sample or at least a dry-run artifact inspection if available.

4. Template reference loss.

Moving instructions can break references to kit templates. Search all template names before and after migration.

5. Duplicating old and new guidance.

After issue `02`, stale old-shape guidance may still be present. Migration should remove contradictions, not keep both.

# Simpler Alternative

Migrate only `test-audit-technical-seo` in this issue and leave `meta-create-skill` for issue `08`. Codex supports that simplification if issue `02` substantially rewrites `meta-create-skill` and there is concern about changing it twice.

# Checklist

- [ ] Confirm issues `02`, `03`, and `04` are complete.
- [ ] Inventory `test-audit-technical-seo/SKILL.md`.
- [ ] Inventory SEO audit subroutines and libraries.
- [ ] Build SEO migration table.
- [ ] Move crawl/check/report procedures into subroutines.
- [ ] Preserve universal audit rules in SKILL.md.
- [ ] Preserve unit execution fields.
- [ ] Verify SEO registry manifest.
- [ ] Run unit/batch enforcement tests.
- [ ] Stop and inspect verification before `meta-create-skill`.
- [ ] Confirm issue `02` updated meta-create-skill generation behavior.
- [ ] Inventory `meta-create-skill/SKILL.md` and kit templates.
- [ ] Build meta-create-skill migration table.
- [ ] Move specific generation procedures into subroutines/kit.
- [ ] Preserve universal meta rules in SKILL.md.
- [ ] Verify generated skill shape against issue `02` contract.
- [ ] Update scanner baseline.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
