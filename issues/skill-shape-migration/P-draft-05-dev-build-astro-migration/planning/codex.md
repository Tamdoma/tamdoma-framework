# Position

Codex's planning position is that `dev-build-astro` is the right proof-case migration, but only after the earlier contract, generator, validation, and scanner issues exist.

It is the right proof case because it is the largest skill in the live inventory:

```text
dev-build-astro/SKILL.md      2136 lines
subroutine files                 20
default-loaded libraries         12
parallel_mode                    internal
```

It is also high risk. This skill is not just long prose. It carries framework-critical behavior: Astro implementation rules, content separation, mockup-to-component behavior, performance checks, SEO/schema obligations, Tailwind rules, testing setup, view transitions, media handling, and internal phase sequencing. A migration that simply cuts lines out of `SKILL.md` would be a regression.

The goal should be extraction, not rewriting. Preserve behavior first; improve shape second.

The target shape should be:

```text
dev-build-astro/SKILL.md
  universal Astro rules
  startup and handoff validation
  Direct Mode best-fit local planning from advertised dev subroutines
  internal sequencing overview
  dispatcher/catalog table with purpose/use-when detail
  links to exact subroutines
  final verification and log contract

dev-build-astro/subroutines/
  exact procedures for narrow phases or targets
  target-specific inputs, outputs, HALT, verification
```

Direct Mode must still work without making the orchestrator read the full skill to pick subroutines. If the user asks for Astro build work and the handoff omits `subroutine`, the spawned skill should inspect its advertised catalog and choose the best helpful subroutine or ordered subroutine set. If the orchestrator has an exact target like `targeted/apply-change`, it should target that subroutine through the handoff.

# Recommended Direction

The implementation plan should require a migration inventory before editing. The implementer should first map the current skill into categories:

```text
Keep in SKILL.md:
  frontmatter and input manifest
  universal architecture and safety rules
  content separation invariants
  startup/handoff validation
  Direct Mode local planning guidance
  dispatcher/catalog table with purpose/use-when detail
  final verification/logging obligations

Move to subroutines:
  target-specific execution procedures
  phase-specific checklists
  mockup analysis procedure
  component/page assembly procedure
  media preparation procedure
  targeted change procedure
  analytics/config procedure
  final build verification procedure when it is a distinct target

Keep as libraries:
  deep references that are intentionally loaded by context rules
```

The plan should not invent new behavior or new target names without checking current subroutine files. The live skill already has 20 subroutine files. Implementation should inspect those first, then decide whether to reuse, rename, split, or leave them.

Likely migration targets to verify against the current tree include:

- `targeted/apply-change`
- mockup/component translation targets
- page or route assembly targets
- media asset preparation targets
- analytics/config targets
- final verification targets

Those names are planning hypotheses, not final names. The implementation must use the real current file paths.

The migration should create a before/after obligation table:

```text
Current obligation | Current location | New location | Verification evidence
```

No section should be removed unless it is duplicated or obsolete and the plan says why.

The final `SKILL.md` does not have to be tiny in one pass, but it should move toward the agreed shape and ideally below the scanner threshold unless preserving behavior requires a temporary exception. If it remains above threshold, the scanner baseline must record the reason and follow-up.

The verification should include more than line count:

- scanner passes or updates expected exception;
- subroutine target validation passes;
- existing framework verification passes;
- a representative Direct Mode handoff with no `subroutine` selects and logs a best-fit advertised dev subroutine plan or the documented whole/default path;
- a representative targeted handoff still maps to the exact subroutine;
- library/context behavior is unchanged unless a separate context-loading contract explicitly changes it.

# Risks

The main risk is behavior loss. `dev-build-astro` likely contains many hard-earned rules. A line-count-only migration would delete important obligations.

The second risk is breaking internal sequencing. The skill has `parallel_mode: internal`, which means it manages mixed sequential and parallel work itself. Subroutines must not accidentally turn internal phase sequencing into external blueprint sequencing unless the contract explicitly calls for that.

The third risk is breaking Direct Mode. The migrated skill must still know what to do when no subroutine is selected, and it should prefer useful advertised subroutines where they help rather than forcing the orchestrator to pick them.

The fourth risk is over-splitting. Too many tiny subroutines would increase internal complexity and make the dispatcher harder to reason about. Split by coherent execution target, not by every paragraph heading.

The fifth risk is changing context loading accidentally. This skill currently has 12 default-loaded libraries. Unless the context-loading issue has already changed the contract, this migration should preserve library declarations and loading behavior.

The sixth risk is stale references. Any moved procedure must leave a correct pointer from `SKILL.md`, the subroutine table, or relevant docs. Broken links would make the new shape worse than the old one.

# Simpler Alternative

The simpler alternative is to leave `dev-build-astro` as an oversized exception and migrate a smaller skill first.

That is safer but less useful. The purpose of this subissue is to prove the shape on the largest representative skill. I recommend proceeding only after issues 01 through 04 are ready. If they are not ready, this issue should stay blocked rather than choose a weaker proof.

Within the issue, the simpler implementation is to migrate only the clearest existing target, such as a targeted-change path, and leave the rest baselined. That may be acceptable if the plan records it as partial proof, but the preferred outcome is a complete shape migration for this skill.

# Checklist

- [ ] Confirm issues 01 through 04 are ready enough to guide this migration.
- [ ] Read the current `dev-build-astro/SKILL.md`.
- [ ] Inventory all 20 current subroutine files.
- [ ] Inventory all 12 required/default-loaded libraries.
- [ ] Build a before/after obligation table.
- [ ] Identify universal rules that must remain in `SKILL.md`.
- [ ] Identify target-specific procedures to move.
- [ ] Preserve frontmatter and input manifest behavior.
- [ ] Preserve `parallel_mode: internal` behavior.
- [ ] Preserve Direct Mode local planning from the advertised subroutine catalog.
- [ ] Ensure Direct Mode can choose and log one or multiple helpful dev subroutines when omitted from the handoff.
- [ ] Preserve targeted execution such as `targeted/apply-change`.
- [ ] Preserve content separation rules.
- [ ] Preserve mockup-to-component obligations.
- [ ] Preserve media handling obligations.
- [ ] Preserve performance, SEO, security, and testing obligations.
- [ ] Update subroutine table/dispatcher links.
- [ ] Add purpose/use-when detail to the subroutine catalog.
- [ ] Avoid inventing target names without checking existing files.
- [ ] Avoid changing library-loading behavior unless a separate context-loading contract requires it.
- [ ] Run the skill-shape scanner.
- [ ] Run target validation tests or equivalent verification.
- [ ] Run framework verification commands listed by the implementation plan.
- [ ] Remove or update the scanner baseline entry only when justified.
- [ ] Record any deferred oversized residue explicitly.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Rewritten as a detailed independent planning position for the dev-build-astro migration subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. `dev-build-astro/SKILL.md` should encourage best-fit selection of one or multiple advertised dev subroutines when Direct Mode handoffs omit `subroutine`.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). Migrated `dev-build-astro/SKILL.md` local-planning instructions reference the plural field name. Any blueprints that target this skill use `subroutines:` (plural ordered array). The next consult-issue pass should re-evaluate the migration plan under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
