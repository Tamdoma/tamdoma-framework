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
  SKILL.md keeps universal audit policy, severity model, startup, Direct Mode local planning, dispatcher/catalog, final report contract
  subroutines keep specific audit categories and unit procedures

meta-create-skill
  SKILL.md keeps generation contract, scope gates, startup, Direct Mode local planning/subroutine dispatch, final verification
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
- Direct Mode best-fit local planning from advertised audit subroutines;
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
- Direct Mode best-fit local planning from advertised meta/generation subroutines without requiring orchestrator skill-body reads.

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

The Direct Mode risk is hiding the available audit or generation targets. Both migrated skills need useful purpose/use-when catalog entries so the LLM can choose the right local subroutine plan after the orchestrator selects the skill.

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
- [ ] Preserve Direct Mode local planning behavior.
- [ ] Ensure SEO `SKILL.md` encourages best-fit advertised audit subroutine selection when `handoff.subroutine` is omitted.
- [ ] Move category-specific procedures into subroutines where appropriate.
- [ ] Verify SEO subroutine links and dispatcher.
- [ ] Read the current post-issue-02 `meta-create-skill/SKILL.md`.
- [ ] Inventory its subroutine files and templates.
- [ ] Preserve semantic description and naming rules.
- [ ] Preserve scope gates and generation boundaries.
- [ ] Preserve generated structure rules from issue 02.
- [ ] Preserve issue 02 Direct Mode local planning structure in `meta-create-skill`.
- [ ] Preserve context-loading metadata guidance if present.
- [ ] Move specific generation procedures to subroutines/templates where appropriate.
- [ ] Verify meta-skill dispatcher and links.
- [ ] Ensure meta `SKILL.md` encourages best-fit advertised generation subroutine selection when `handoff.subroutine` is omitted.
- [ ] Run skill-shape scanner.
- [ ] Run framework verification commands listed in the implementation plan.
- [ ] Run or document generated-artifact verification for `meta-create-skill`.
- [ ] Update scanner baseline entries.
- [ ] Avoid migrating unrelated test or meta skills.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Claude's position should mostly be adopted into synthesis. It turns my earlier higher-level migration stance into the execution-grade shape this issue needs.

The strongest correction is the explicit `phases/` partition. My original position said `SKILL.md` should retain universal contracts and that subroutines should hold category-specific or target-specific procedure, but it did not name the phase surfaces precisely enough. Claude's four SEO phase subroutines are the right unit because the current skill has four real operating modes: setup, crawl, planning, and validation. Those modes have distinct inputs, outputs, and stop conditions. Keeping them as separate `phases/whole-skill-*` files preserves Direct Mode without leaving the current oversized mode dispatcher in `SKILL.md`.

Claude is also right to make the plural `handoff.subroutines` cleanup explicit. My earlier checklist still contains two stale singular references in the Direct Mode bullets. The implementation plan should treat those as superseded by the issue 01 reversal and should require removal of singular `subroutine` residue from both target skills. Live evidence supports this: both current skill bodies still contain legacy `When invoked with subroutine: [partition]/[name]` dispatcher prose and `HALT: INVALID_HANDOFF: subroutine required` behavior.

For `meta-create-skill`, I agree with Claude's caution against turning the 13-step pipeline into 13 public targets. The safer planning decision is: always create `phases/whole-skill-default` for the complete generator flow, keep the two existing surgical subroutines, and create additional `prep/`, `build/`, `finalize/`, or extra `validation/` subroutines only when implementation finds a real addressable caller or independently reusable obligation. This preserves the generator's behavior while avoiding a catalog that looks precise but only mirrors a linear authoring script.

Claude's self-test requirement for `meta-create-skill` should be retained. Because this skill creates future skills, scanner/typecheck/framework verification alone is not enough. The implementation plan should require one whole-skill trial and one partitioned trial, confirm plural `subroutines` shape and catalog/dispatch behavior, then delete the trial folders before merge while recording the evidence.

I would slightly narrow one part of Claude's tracker mechanics. The tracker update imperative is mandatory whenever durable state, folder prefix, migration status, guardrail ownership, dependency edges, or done evidence changes. The implementation plan can still say the tracker rows move to `in-migration` first and `migrated` last, but it should not require artificial commit boundaries unless the user explicitly asks for a commit structure. The durable requirement is atomic file state by the end of each pass, not a prescribed number of commits.

I also recommend keeping the line-count target as a scanner/compliance gate rather than an independent hard acceptance rule. The goal should be "within the proven migrated shape, with all obligations preserved"; if preserving an obligation leaves a body slightly above a nice round target, the scanner and checklist should decide whether that is acceptable. That said, Claude's comparison to the design migrations is useful evidence and should remain as a target range.

Net: synthesis should merge Claude's concrete phase/catalog/tracker/self-test plan with Codex's original preservation guardrails. The winning plan is not a broader migration. It is still exactly the two named skills, with stricter relocation tables, plural dispatch cleanup, Direct Mode local planning, generated-artifact regression testing, and tracker/scanner evidence.

## Rebuttal of Rebuttal

Claude's rebuttal improves the plan in several places, and Codex should not fight the factual corrections. The synthesized plan should use `meta-create-skill/SKILL.md` at 646 lines, not 612, and every Direct Mode checklist item should say `handoff.subroutines`. It should also require the obligation relocation table, default-loaded library preservation, and post-issue-02 generator preflight Claude added.

The remaining disagreement is narrower than it first looks.

First, on migration order: Claude is right that SEO-first does not need to be a hard gate. The two skills do not share implementation files, and the meta self-test is the real regression boundary. Still, SEO-first remains the better default sequence for a single implementer because `test-audit-technical-seo` is mostly relocation over an already deep subroutine catalog, while `meta-create-skill` changes the generator that future work depends on. Synthesis should phrase this as "preferred order: SEO first, then meta; implementation may choose another order if each skill's verification gate stays independent." That preserves Claude's flexibility without losing Codex's risk posture.

Second, on `meta-create-skill` universal rules: Claude is correct that the 13-step generation process cannot stay in `SKILL.md`. Codex's earlier "some generation rules are universal" point was about invariants like scope fit, semantic-description quality, placeholder prohibition, output-path discipline, and generator boundaries with `meta-update-skill-subroutines`; it was not an argument to leave the authoring pipeline in the skill body. Synthesis should make that distinction explicit: universal generator invariants stay in `SKILL.md`; the runnable authoring procedure moves to `subroutines/phases/whole-skill-default.md`.

Third, on deferring `meta-create-skill`: Claude is right that deferral cannot be the normal simpler alternative because the issue scope names both skills. The only acceptable deferral path is a true blocker, such as discovering that issue 02 did not actually land the generator contract this issue depends on. In that case the plan should record `Status: Blocked`, name the blocker, and require tracker reconciliation before moving work elsewhere. It should not silently move meta into issue 08 as convenience scope.

The strongest synthesis is therefore mostly Claude's concrete plan, with Codex's preservation checks and risk sequencing language folded in. No user decision is needed on these points: the merged plan can choose plural cleanup, phase subroutines, relocation tables, self-tests, tracker updates, and both named skill migrations within issue 07.

## Addendum Log

- 2026-04-28: Added Codex second-round rebuttal against Claude's rebuttal addendum. Codex accepts Claude's factual corrections and narrows the remaining disagreements to preferred-not-mandatory migration order, universal-rule wording, and blocker-only meta deferral.
- 2026-04-28: Added Codex planning rebuttal against Claude's independent position. Codex accepts the phase-subroutine split, plural `subroutines` cleanup, tracker/scanner mechanics, and meta-skill self-test, with narrow cautions about commit-boundary prescription and line-count targets.
- Rewritten as a detailed independent planning position for the test/meta skill migrations subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Test/meta `SKILL.md` files should expose useful subroutine catalogs and encourage best-fit Direct Mode selection of one or multiple advertised audit/meta subroutines.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). Migrated test/meta `SKILL.md` local-planning instructions reference the plural field name. The next consult-issue pass should re-evaluate the migration plans under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
