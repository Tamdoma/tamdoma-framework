# Position

Codex's planning position is that this issue is riskier than it looks because one target audits framework outputs and the other creates future skills.

The live inventory shows:

```text
test-audit-technical-seo/SKILL.md    639 lines, 17 subroutine files, 8 default-loaded libraries
meta-create-skill/SKILL.md           612 lines, 2 subroutine files, 2 default-loaded libraries
```

These should be migrated after the development and design migrations have proven the pattern. The reason is simple: if `meta-create-skill` is migrated incorrectly, every future skill can inherit the mistake. If `test-audit-technical-seo` is migrated incorrectly, the framework's audit quality can quietly degrade.

The planning goal is:

```text
test-audit-technical-seo
  SKILL.md keeps universal audit policy, severity model, startup, Direct Mode, dispatcher, final report contract
  subroutines keep specific audit categories and unit procedures

meta-create-skill
  SKILL.md keeps generation contract, scope gates, startup, Direct Mode/subroutine dispatch, final verification
  subroutines/templates keep specific generation procedures
```

This issue must preserve behavior before reducing size. In particular, it must preserve the generation changes from issue 02. If issue 02 updated `meta-create-skill` to enforce the new shape, this migration must not undo that work.

# Recommended Direction

The implementation plan should migrate `test-audit-technical-seo` first, then `meta-create-skill`.

`test-audit-technical-seo` has many default-loaded audit libraries:

- severity classification;
- crawling/indexation;
- international SEO;
- mobile indexing;
- on-page elements;
- schema/structured data;
- security/technical;
- site architecture.

Unless the context-loading issue has already created a proven conditional contract, those libraries should remain loaded. This issue should not silently underload audit methodology.

For `test-audit-technical-seo`, the implementer should preserve:

- severity model;
- audit category coverage;
- evidence requirements;
- output/report format;
- unit execution behavior;
- HALT conditions;
- Direct Mode behavior;
- final verification.

The subroutines should own category-specific audit steps or unit-specific execution, not the global audit contract.

For `meta-create-skill`, the implementer must preserve:

- semantic description rules;
- scope fit gates;
- skill naming/frontmatter expectations;
- generated file structure;
- subroutine generation choices;
- context-loading metadata if present;
- verification checklist for generated artifacts;
- delegation boundaries with `meta-update-skill-subroutines`;
- Direct Mode or targeted subroutine dispatch behavior as currently contracted.

Because issue 02 also updates meta-skill generation behavior, this issue should start by comparing the current `meta-create-skill` against the issue 02 result. Do not assume the original 612-line version is still the source of truth.

The migration should produce an obligation table for each skill:

```text
Obligation | Source section | New location | Verification
```

Verification for `meta-create-skill` should include a generated-artifact sanity check if the repo has one. If no automated generation test exists, the implementation plan should require at least scanner/schema verification and a manual checklist of generated structure.

# Risks

The main risk is breaking future skill creation. `meta-create-skill` is both a migration target and a generator. Any lost instruction can multiply across future framework work.

The second risk is reducing audit coverage. `test-audit-technical-seo` has category libraries for a reason. Moving category procedures into subroutines is fine; losing category obligations is not.

The third risk is conflict with issue 02. If issue 02 updated `meta-create-skill`, this issue must migrate that updated form, not resurrect older guidance.

The fourth risk is changing context loading accidentally. Both named skills have default-loaded libraries. Preserve current behavior unless a separate context-loading contract says otherwise.

The fifth risk is over-splitting meta procedures. Some generation rules are universal and belong in `SKILL.md`; only target-specific writing/updating procedures belong in subroutines or templates.

# Simpler Alternative

The simpler alternative is to migrate only `test-audit-technical-seo` here and leave `meta-create-skill` to final cleanup after issue 02 has settled.

That is a reasonable fallback if issue 02 made extensive changes to `meta-create-skill`. The preferred plan keeps both named migrations together because both are above threshold and both are important, but the implementation plan should allow splitting if conflict risk is high.

The smallest acceptable scope is: migrate SEO audit fully, then either migrate `meta-create-skill` or record a specific blocker and move it to issue 08 with a baseline exception.

# Checklist

- [ ] Confirm issues 05 and 06 have validated the migration pattern.
- [ ] Confirm issue 02 changes to `meta-create-skill` are present before migrating it.
- [ ] Read `test-audit-technical-seo/SKILL.md`.
- [ ] Inventory its 17 subroutine files.
- [ ] Inventory its 8 default-loaded libraries.
- [ ] Preserve current audit library loading behavior.
- [ ] Build SEO audit obligation relocation table.
- [ ] Preserve severity classification rules.
- [ ] Preserve category coverage.
- [ ] Preserve evidence and report format obligations.
- [ ] Preserve unit execution behavior.
- [ ] Preserve Direct Mode behavior.
- [ ] Move category-specific procedures into subroutines where appropriate.
- [ ] Verify SEO subroutine links and dispatcher.
- [ ] Read the current post-issue-02 `meta-create-skill/SKILL.md`.
- [ ] Inventory its subroutine files and templates.
- [ ] Preserve semantic description and naming rules.
- [ ] Preserve scope gates and generation boundaries.
- [ ] Preserve generated structure rules from issue 02.
- [ ] Preserve context-loading metadata guidance if present.
- [ ] Move specific generation procedures to subroutines/templates where appropriate.
- [ ] Verify meta-skill dispatcher and links.
- [ ] Run skill-shape scanner.
- [ ] Run framework verification commands listed in the implementation plan.
- [ ] Run or document generated-artifact verification for `meta-create-skill`.
- [ ] Update scanner baseline entries.
- [ ] Avoid migrating unrelated test or meta skills.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Rewritten as a detailed independent planning position for the test/meta skill migrations subissue.
