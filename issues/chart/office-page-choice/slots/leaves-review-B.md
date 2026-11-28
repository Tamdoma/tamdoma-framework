# Leaf review (Slot B): office-page-choice

1. **Both briefs name a test file for new tests (`read-pages-from-plan/brief.md` criterion 1; `office-pages-list/brief.md` criterion 1).**
   - *Evidence*: Both criterion 1 lines specify `Proof: own test in .claude/hooks/tests/ia-spine.test.ts` (mirrored in both `design.md` `## Leaf architecture` owned-surface bullets).
   - *Consequence*: Pins test placement in the brief instead of letting the plan choose between `.claude/hooks/tests/ia-spine.test.ts` (already 7,056 lines) and a dedicated test file, and adds an unnecessary file-overlap surface between the two leaves. Drop the file path from both criteria (keep only the boundary and fixture requirement).

2. **Wrong code claims in `read-pages-from-plan/design.md` (`## Leaf architecture`).**
   - *Evidence*: Lists "`readHolding` (via `cityBand`, `suggestionsDue`, `entryProblems` `readsOf`), `homeReads`" as unchanged consumers in `.claude/skills/arch-create-ia/scripts/ia-plan.ts`:
     - `entryProblems` `readsOf` (`ia-plan.ts:468-469`) filters `inputs.okReads` directly rather than calling `readHolding` (`:207`).
     - `homeReads` (`ia-plan.ts:208-211`) is being deleted by the active open leaf `issues/open/geo-reads-leave-ia-plan/geo-reads-leave-ia-plan/brief.md` (`## What`).
   - *Consequence*: Misleads the planner/implementer about the call graph and names a helper that may no longer exist when this leaf runs. State `readHolding` (`cityBand`, `suggestionsDue`) and `entryProblems` `readsOf` directly on `inputs.okReads`, and omit `homeReads`.

3. **Wrong code claim in `office-pages-list/design.md` (`## Leaf architecture`).**
   - *Evidence*: Suggests "`localPlan` (or a `planPins`-style checker beside it) validates entries against `plan.offerings` and repeats...". In `.claude/skills/arch-research-keywords/scripts/keyword-research.ts:372, 381-426`, `localPlan` takes `PlanInput` without `overrides`; `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts:43-65` calls `buildPlan` first and only then reads `overrides.yaml` and runs `planMainKeywordPins` and `planPins` before the `writeAtomic` writes at `:68, 72-73`.
   - *Consequence*: Putting validation in `localPlan` would require threading overrides into `PlanInput` unnecessarily and split override checks across two places. Name only a `planPins`-style checker called in `plan-keywords.ts` beside `planPins` and `planMainKeywordPins` before any `writeAtomic`.

4. **Criterion 7 wording contradiction for `office_pages: []` (`office-pages-list/brief.md` criterion 7).**
   - *Evidence*: Criterion 7 requires "`plan-keywords.ts` exits 1 naming the entry ... for an `office_pages` entry that is not a plan offering, for a repeated entry, and for any present `office_pages` (`[]` included) on a business whose GBP offices sit in one distinct office city".
   - *Consequence*: An empty `office_pages: []` has no entry to name, so a strict check of "naming the entry" cannot be satisfied for `[]` on a one-city business. Split the wording: name the offending entry for unknown/repeated entries, and name `office_pages` (and the single-city condition) for the one-city refusal.
