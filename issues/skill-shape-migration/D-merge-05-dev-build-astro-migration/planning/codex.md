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

Claude's position usefully turns the broad "extract, do not rewrite" recommendation into an execution-grade migration path. I agree with the core framing: this issue should be treated as reductive relocation, not re-architecture, and the implementation should reconcile current `SKILL.md` obligations against existing subroutines before deleting detailed procedure from the skill body.

The strongest addition is Workstream A. My original position required a before/after obligation table, but Claude makes the sequencing more explicit: subroutine bodies must be made at least as authoritative as the current `SKILL.md` before matching `SKILL.md` prose is removed. That should become mandatory in synthesis because it directly addresses the highest-risk failure mode: silent behavior loss while chasing scanner shape.

I also accept Claude's frontmatter cleanup point. My position noted the contract reversal from singular `subroutine` to plural `subroutines`, but Claude identifies a concrete scanner blind spot: frontmatter and variant predicates may keep legacy singular residue even when fenced examples and `handoff.subroutine` text are clean. The plan should explicitly require replacing optional `subroutine: <string>` input declarations and `variants[].when.subroutine` predicates with plural `subroutines` forms, while preserving the rest of the frontmatter, especially `parallel_mode: internal`.

Where I would narrow Claude's recommendation is around new subroutine creation. Claude proposes a hybrid path that may create discrete subroutines for callable orphan phases and a `phases/whole-skill-default.md` DAG for the full flow. That is plausible, but it should remain a decision after the inventory, not a pre-committed shape. The issue's constraint is minimal migration with preserved behavior. If an orphan phase is only meaningful inside the full Astro build flow, bundling it into a whole-skill/default procedure is lower complexity than creating another advertised leaf. If an orphan phase has a real independent caller or maps cleanly to Direct Mode local planning, then splitting it is justified. The synthesis should phrase this as a decision rule: create new subroutine files only when the inventory proves a coherent standalone execution target.

I would also avoid requiring one-shot generation of the catalog unless the implementation already has an established helper or the generator is thrown away after use. Claude says a small generator could help avoid typing ids by hand; that is fine as an implementation tactic, but it should not become a new maintained tool unless another issue asks for it. The durable requirement is exact catalog surjection against on-disk subroutine ids, not the mechanism used to write the table.

One point needs careful wording: Claude's Workstream D says the tracker `## Subissue Status` row 05 moves from `P-draft` to `D-merge` only when implementation finishes and check is clean. The tracker absolutely must be updated whenever durable state changes, but this planning phase should not imply a direct jump from `P-draft` to `D-merge`. The issue-root workflow still has planning synthesis, implementation planning, execution, checking, and merge gates. The synthesized planning brief should require tracker synchronization at each real gate, not collapse the state model.

My final rebuttal recommendation is therefore a merged path:

- adopt Claude's A through D workstream structure as the basis of the planning synthesis;
- keep my original "prove the shape, preserve behavior first" guardrail as the judging principle;
- make reconciliation-before-deletion, plural frontmatter cleanup, Direct Mode local-planning logging, catalog surjection, cross-reference repair, and tracker synchronization explicit acceptance criteria;
- leave the number of new subroutines to the inventory-backed implementation decision rule;
- preserve `parallel_mode: internal` and existing library-loading behavior unless a separate contract issue changes them.

That produces a stronger plan than either position alone: Claude supplies concrete migration mechanics and scanner-aware hazards, while Codex's position keeps the implementation from turning the proof-case migration into a broader redesign.

### User-Requested Rebuttal of Claude's Rebuttal

Claude's rebuttal sharpens several real synthesis requirements, but it also risks moving too much implementation discovery into the planning phase. The right synthesis should distinguish between decisions that are contract facts and decisions that must be inventory-backed before they become file edits.

On the phase-to-subroutine map, I agree the planning brief should name the known current mappings as a starting matrix. That matrix should be framed as "expected destination to verify", not as an unconditional final map. Claude's own evidence says some SKILL.md prose is richer than corresponding subroutines and not byte-identical. That means the implementation still needs to reconcile content before deciding whether a section is a duplicate, a missing subroutine obligation, or a rule that belongs in `SKILL.md` or a library. The synthesis should require a mapping table, but it should keep the table evidence-driven: current section, expected destination, reconciliation action, and verification evidence.

On orphan phases, I disagree that planning must commit to the exact new files before the inventory. The user asked for a minimal proof-case migration that preserves Direct Mode behavior, not a maximally pre-split catalog. Creating new subroutines is itself a structural change; it should happen only when a phase is a coherent standalone execution target or is needed for local planning. A hybrid posture is likely, but the planning brief should set the decision rule rather than hard-code filenames before the implementer compares the current SKILL.md body, existing subroutines, and library surfaces. The safer contract is: default to bundling orphan procedure under a whole-skill/default path unless the inventory proves a standalone target.

On singular-to-plural frontmatter, Claude is right. "Preserve frontmatter behavior" was too broad after issue 01's reversal. The synthesis should explicitly require replacing dispatch-related singular surfaces with plural `subroutines` forms and preserving all non-dispatch frontmatter fields as a closed set, including `parallelizable`, `parallel_mode`, `parallel_notes`, libraries, kit, MCP tools, allowed tools, and model-invocation settings.

On Direct Mode dispatch wording, Claude is also right to demand contract-exact language. Local planning is only for omitted or empty `handoff.subroutines`. A non-empty array is controller intent and must be executed in order with no substitution. Codex's "prefer useful advertised subroutines" language should be rewritten in synthesis so it cannot be read as permission to override explicit targets.

On the success bar, I would tighten but not overstate. `migrated -` should be the intended acceptance bar for this proof case. However, the plan should not pretend that behavior preservation is subordinate to line count. If implementation proves that a temporary exception is necessary to avoid behavior loss, the issue should block or record a follow-up rather than fake success. The synthesis should say: complete planning targets `migrated -`; any inability to reach that state is a blocker or explicit follow-up, not a normal successful exit.

On local-planning log shape, Claude is right again. This is a contract-required behavior addition and should be a concrete deliverable. The plan should include the expected execution-log fields for chosen `subroutines`, rationale, and whole-skill/default empty-plan cases.

On preserving the 12 default-loaded libraries and `targeted/apply-change`, I agree. Those are high-signal regression lenses and should be promoted into the implementation checklist and acceptance criteria.

The remaining disagreement is narrow but important: synthesis should not convert every plausible migration target into a mandatory new file before reconciliation. That would trade one risk for another: avoiding under-specification by over-specifying structure the inventory has not yet justified. The winning plan should combine Claude's contract precision with Codex's minimal-change rule:

- name all known mappings and orphan phases in the planning brief;
- require the implementer to verify and reconcile each destination before deletion;
- mandate plural dispatch surfaces, exact Direct Mode semantics, local-plan logging, `migrated -` as the target, tracker synchronization, library preservation, and `targeted/apply-change` preservation;
- choose new subroutine files only when the inventory proves standalone execution value or Direct Mode planning value.

That keeps the proof case hard enough to validate the framework shape without turning planning into a speculative file-layout design exercise.

## Addendum Log

- Rewritten as a detailed independent planning position for the dev-build-astro migration subissue.
- 2026-04-27: Added user-requested rebuttal of Claude's rebuttal. Accepted Claude's contract-tightening points while preserving an inventory-backed decision rule for creating new subroutine files.
- 2026-04-27: Added Codex rebuttal addendum responding to Claude's independent planning position. Accepted the workstream structure and frontmatter cleanup requirement, narrowed new-subroutine creation to an inventory-backed decision rule, and corrected tracker-state wording to preserve workflow gates.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. `dev-build-astro/SKILL.md` should encourage best-fit selection of one or multiple advertised dev subroutines when Direct Mode handoffs omit `subroutine`.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). Migrated `dev-build-astro/SKILL.md` local-planning instructions reference the plural field name. Any blueprints that target this skill use `subroutines:` (plural ordered array). The next consult-issue pass should re-evaluate the migration plan under plural-on-handoff. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
