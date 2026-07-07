# Position

The defect is real, live, and exactly three-headed as seeded. `build-report.md` declares the run-root literal twice (frontmatter `outputs_written[]: …/<client-slug>/report.md` and body "Write `report.md` under `run_path`"), and `promote-deliverable.md` re-types it a third time in both procedure step 3 and `HALT: REPORT_MISSING: [run_path]/report.md` (`.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md`, `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md`). Nothing derives any of the three from any other, so the first real run drifted and two agents absorbed it by judgment.

The brief's canonical-side choice is right, and it is worth stating *why* it is right rather than merely plausible: `outputs_written[]` is the only one of the three surfaces that exists before a run and is already machine-read by framework infrastructure — shared promotion derives deliverable roots from it (`.claude/hooks/infrastructure/shared-promotion.ts` per the blueprint's constraint 5). Making it the authority does not invent a new contract; it promotes an existing machine-consumed field to its natural rank. The handoff is the runtime carrier that must satisfy it; downstream leaves resolve through the handoff chain. And the enforcement point is dispatch, because that is where the drift is *authored* — every one of the blueprint's 20 transitions already flows through `validate-handoff-schema` (blueprint Constraint 4, Phase Contracts PCC-JSA-001…020, `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`), and the hook already enforces structural output rules (`deliverable_path` XOR `deliverable_dir`, batch rules) at exactly the right place (`.claude/hooks/validation/validate-handoff-schema.ts`). The parity check is an extension of an existing enforcement site, not new machinery.

Series context sharpens the urgency: leaf 04 adds a new producer phase with multi-artifact, per-market deliverables. Landing this leaf first means that phase is born under the single-authority rule instead of becoming re-declaration site number four.

# Recommended Direction

1. **Fork 1 (report home): choose the `report/` directory, not the run-root file.** Three pieces of evidence: (a) the only real run already landed at `report/report.md`, operator-approved and promoted — grandfathering a directory contract is a no-op, grandfathering a root-file contract requires a permanent exception; (b) the report is explicitly headed toward sibling assets (the HTML render named in the seed; report-structure's inline-SVG chart discipline implies future asset files); (c) leaf 04's curve phase produces per-market artifact sets, so directory-shaped deliverable homes are about to become the norm — `deliverable_dir` is already first-class in the hook. Align `build-report.md` frontmatter to the directory (an `outputs_written[]` directory path containing `report.md`), body step 4 and verification to match.
2. **Fork 2 (strictness): equal-or-within, with template resolution defined once.** The rule: a handoff `deliverable_path` must equal the target's `outputs_written[]` entry after placeholder substitution, or fall within it when the entry is directory-shaped. `<client-slug>`-style placeholders resolve from the handoff's own inputs (the hook already sees `client_slug` as a handoff input key) — substitution must be total; an unresolvable placeholder is itself a dispatch failure, not a skipped check.
3. **Restate the promote leaf in contract terms.** Step 3 and the HALT resolve the report location from the report-build handoff's declared output, carried through the handoff chain (`report-review → promote` already receives the approved run context). The HALT text names the *contract* ("report missing at the path declared by the report-build handoff: <resolved>") so it cannot disagree with a compliant upstream by construction.
4. **Fork 3 (sweep breadth): full sweep of this skill's subroutine catalog; bounded pattern-audit of the backlink skill's finalize pair only, findings recorded, fixes deferred.** The backlink skill has its own bespoke transactional promote contract (per `.claude/docs/reference-index.md` row for `test-audit-backlink-portfolio`); rewriting it here would be scope creep. Record; don't fix.
5. **Hook tests ship with the check**: compliant pass, drifted-subdirectory fail, directory-shaped pass, unresolvable-placeholder fail — following the hook's existing test conventions under the hooks verification lane.

# Risks

- **Placeholder-substitution ambiguity is the real design risk.** If `outputs_written[]` templates and handoff values can diverge in shape (trailing slash, `<client-slug>` vs literal slug, absolute vs repo-relative), the parity check produces false rejections that train operators to bypass it. Normalize both sides (separator, trailing slash, placeholder table) before comparison, and make every rejection message print both normalized forms.
- **Grandfathering scope.** "Tolerate the existing promoted layout" must mean the *promote-side validation*, not a permanent hole in the dispatch check. New runs conform; only the already-promoted tamdoma artifacts get the exception, and only where a check would actually re-visit them.
- **Hook blast radius.** `validate-handoff-schema` guards every blueprint in the framework, not just journey-strategy. The parity check must no-op gracefully for dispatches whose target subroutine declares no `outputs_written[]` (or is not resolvable), otherwise this leaf breaks unrelated workspaces. Fail only on demonstrable inconsistency, never on absence of declaration.
- **Reading the target subroutine at dispatch adds an I/O dependency** (hook → skill file). If the hook cannot cheaply resolve the dispatched subroutine's file, the parity check degrades; that feasibility question should be answered in the first implementation spike, and the fallback (validate against a registry or skip-with-warning) chosen deliberately, not silently.

# Simpler Alternative

Fix only the promote leaf's HALT to resolve through the handoff chain and align the three report literals by hand, skipping the hook change. This genuinely removes the observed failure — but it fixes one instance of a generic defect the seed explicitly names as systemic ("any producer … paired with any downstream leaf … reproduces it"). Without dispatch-time parity, the next drift is again discovered two phases late under HALT pressure. The hook extension is the smallest change that converts the failure class, not the instance; and since the hook site already exists, the true added complexity is one comparison function plus tests. Take the full direction.

# Checklist

- [ ] Decide + record: `report/` directory home; align `build-report.md` frontmatter, body, verification.
- [ ] `promote-deliverable.md`: step 3 + `REPORT_MISSING` HALT restated to resolve via the report-build handoff's declared output; grandfather note for the promoted tamdoma layout.
- [ ] `validate-handoff-schema.ts`: equal-or-within parity check with total placeholder substitution and normalized comparison; structured error naming both sides; graceful no-op when the target declares no outputs.
- [ ] Hook tests: pass/fail/directory/unresolvable-placeholder cases in the existing test lane.
- [ ] Sweep `test-audit-journey-strategy/subroutines/` for re-declared upstream-output literals; convert or record compliant.
- [ ] Bounded backlink-skill pattern audit; findings recorded only.
- [ ] Regression: all 20 existing PCC-JSA transitions still validate; hooks verification lane passes; no new hook, no schema version bump.

## Rebuttal Addendum

Pending rebuttal against Codex's independent position.

## Addendum Log

- 2026-07-07 — Independent planning position written at series materialization from `planning/plan.md`, the leaf seed, and the live subroutine/hook/blueprint surfaces; codex.md not read.
