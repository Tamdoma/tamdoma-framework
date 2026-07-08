# Planning Brief

Parent seed: `issues/open/diffusion-curve-capability.md`
Series: `issues/open/diffusion-curve-capability/`
Phase: `03-report-contract`
Issue root: `issues/open/diffusion-curve-capability/03-report-contract/03s-report-path-contract/`
Leaf seed: `issues/open/report-path-contract.md`

## User Intent Snapshot

Make the Journey Strategy report deliverable path a single-source contract across the producer subroutine, the phase handoff, and the promote leaf.

- **Requested change:** Make the report deliverable path a single-source contract so the report-building subroutine, the phase handoff, and the promote leaf all name the same location instead of each re-declaring a path shape that has drifted.
- **Outcome sought:** A producer writes the report where every downstream consumer expects it; no agent has to interpret "under run_path", record a tension, or choose between two contract statements to avoid a false HALT.
- **Why this matters now:** In a live journey-strategy-audit run, the same path mismatch was resolved by judgment twice — once by the report-build producer and once by the promote leaf — and both worked around it rather than executing a clean contract. Within this series, leaf 04 adds a new producer phase with its own deliverables; without this leaf, that phase inherits the same three-way path re-declaration defect on day one.
- **Constraints and exclusions:** The completed run's artifacts stay where they are (`report/report.md` under the run root, operator-approved and promoted); this leaf covers only the framework contract. No bespoke path-resolution layer or new schema version unless handoff-v1 cannot express the parity rule.
- **Decision trigger:** Operator directed seeding after the promote phase recorded the tension a second time, 2026-07-07; folded into the diffusion-curve-capability series on 2026-07-07.

## Observed Symptom

The same path mismatch was resolved by judgment twice in one run — producer and promote leaf both worked around a drifted literal.

Confirmed live this materialization pass: `report/build-report.md` declares `outputs_written[]: .spec/workspaces/strategy/deliverables/audit/journey-strategy/<client-slug>/report.md` and its body says "Write `report.md` under `run_path`" (procedure step 4, verification "report.md exists under the client run path"); `finalize/promote-deliverable.md` independently re-declares the literal in `HALT: REPORT_MISSING: [run_path]/report.md` and procedure step 3 "Confirm `report.md` exists under `run_path`". The run's operator-confirmed handoff carried `deliverable_path: <run_path>/report/` (a subdirectory), so the producer wrote `report/report.md` — satisfying neither literal exactly — and both the producer and the promote leaf recorded the tension and proceeded on interpretive readings.

## Expected Behavior

One authority defines a phase deliverable's path; every consumer derives from or validates against it; drift fails loudly at dispatch time.

One authority defines the deliverable path shape for a phase output, and every surface that mentions it — the producer subroutine's `outputs_written[]`, the handoff `outputs.deliverable_path` authored at dispatch, and any downstream subroutine's input validation or HALT condition — derives from or matches that authority. A downstream leaf validates the artifact where the upstream contract put it, not where a separately-authored string says it should be.

## Scope Of The Leaf

build-report outputs_written, promote-deliverable validation and HALT literals, validate-handoff-schema dispatch-time parity check, subroutine-catalog sweep for re-declared output literals.

Named surfaces:

- `.claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md` — the report path triple's design-time side (`outputs_written[]`, body step 4, verification list).
- `.claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md` — step 3 check + `REPORT_MISSING` HALT literal restated in contract terms.
- `.claude/hooks/validation/validate-handoff-schema.ts` — the existing dispatch-time hook (already validates `outputs.deliverable_path` XOR `outputs.deliverable_dir`, lines ~902–926) gains the parity check: a handoff's declared outputs must be consistent with the target subroutine's `outputs_written[]` (equal, or within its declared directory).
- The subroutine catalog of `test-audit-journey-strategy` (and sibling skills as a pattern audit): any downstream leaf naming an upstream output by re-declared literal.
- Decision surface: the report's actual home — `report.md` at the run root vs a `report/` subdirectory able to hold future assets (e.g. the HTML render) — decided once, all three surfaces aligned. Series note: leaf 04's curve phase will hold multiple per-market artifacts, which weighs toward directory-shaped deliverable homes being first-class.

## Non-Goals

- No bespoke path-resolution layer, no new schema version (handoff-v1 expressiveness first; escalate only with evidence).
- No retroactive artifact moves — the completed tamdoma run's layout and its two tension log entries are evidence, not scope.
- Excluded: the report's content contracts, the verify/review/promote phase semantics, shared-promotion infrastructure behavior (`shared-promotion.ts`).
- Not this leaf: authoring leaf 04's new phase contracts (it inherits the rule this leaf establishes).

## Deliverables

1. One canonical authority decision recorded: `outputs_written[]` is the design-time contract; the handoff's `deliverable_path` must satisfy it; downstream validators resolve through the handoff chain.
2. `build-report.md` and the report home decision aligned (file-at-root vs `report/` directory), stated once.
3. `promote-deliverable.md` HALT and validation restated in contract terms (`<path declared by the report-build handoff>`), tolerating/grandfathering the existing promoted layout.
4. `validate-handoff-schema.ts` parity check: dispatch fails loudly when a handoff's declared outputs are inconsistent with the target subroutine's `outputs_written[]`.
5. Subroutine-catalog sweep results: every re-declared output literal in a HALT/validation converted to the handoff-chain rule (or explicitly recorded as compliant).

## Inputs Reviewed

- Leaf seed `issues/open/report-path-contract.md` (all four Grounding Anchors re-resolved live this pass — every path exists).
- Parent seed `issues/open/diffusion-curve-capability.md` (series dependency: leaf 04's deliverable paths inherit this rule).
- Live surfaces: `build-report.md`, `promote-deliverable.md`, `validate-handoff-schema.ts` (deliverable_path XOR deliverable_dir contract confirmed at lines ~902–926), `journey-strategy-audit.md` Constraints §4 ("reuses the existing validate-handoff-schema hook for blocking handoff enforcement; no new hook").

## Findings

- Confirmed: the three-way re-declaration exists exactly as seeded — `build-report.md` `outputs_written[]` names `<client-slug>/report.md` at the run root; `promote-deliverable.md` step 3 and its `HALT: REPORT_MISSING: [run_path]/report.md` re-type the same literal independently.
- Confirmed: `validate-handoff-schema.ts` already enforces structural rules on `outputs.deliverable_path`/`deliverable_dir` (XOR, batch-contract rules) — the parity check is an extension of an existing enforcement site, not a new hook, which honors blueprint Constraint 4.
- The hook currently validates the handoff document shape; checking it against the *target subroutine's frontmatter* requires the hook to read the dispatched subroutine file — feasibility and cost of that read is a consultant-round question (the hook already receives the dispatch context).
- The blueprint's Phase Contracts table routes all 20 transitions through `validate-handoff-schema` — a dispatch-time parity check automatically covers every phase pair, including leaf 04's future curve-phase handoffs.

## Recommended Direction

outputs_written is the design-time contract, the handoff deliverable_path must satisfy it, downstream validators resolve through the handoff chain, and the validation hook enforces parity at dispatch.

Reasoning: the subroutine frontmatter is the only surface that exists before any run (design-time), so it is the natural authority; the handoff is the runtime carrier that must satisfy it; downstream HALT conditions restated in contract terms cannot disagree with a compliant upstream run by construction. Enforcement at dispatch (authoring time) moves the failure from "judgment call under HALT pressure two phases later" to "loud rejection at the moment the drift is authored" — the cheapest point to fail.

## Decision Framing

1. **Report home: `report.md` at run root vs `report/` subdirectory?** Open. Root-file matches today's frontmatter; directory matches the run that actually happened and holds future assets (HTML render; leaf 04's per-market curve artifacts strengthen the directory pattern). Whichever wins, all three surfaces align to it and the existing promoted layout is grandfathered.
2. **Parity check strictness: exact-match vs within-declared-directory?** The seed proposes "equal, or within its declared directory." Consultants should verify `outputs_written[]` path templating (`<client-slug>`) can be matched deterministically at dispatch.
3. **Sweep breadth: this skill only vs sibling skills?** Seed names the pattern audit across sibling skills; consultants should bound it (the backlink skill's `finalize/promote-deliverable` is the named comparison surface).
4. Inherited settled decision (not re-opened): no new schema version; tighten the existing hook.

## Detailed Checklist

### Workstream A — Canonical authority decision
- [ ] Decide the report home (fork 1) and record the decision in the brief.
- [ ] Align `build-report.md` frontmatter `outputs_written[]`, body step 4, and verification list to the decision.

### Workstream B — Downstream restatement
- [ ] `promote-deliverable.md` step 3: validate at the path declared by the report-build handoff (resolved through the handoff chain), not a re-typed literal.
- [ ] `HALT: REPORT_MISSING` restated in contract terms; grandfather clause tolerates the existing promoted tamdoma layout.

### Workstream C — Dispatch-time enforcement
- [ ] `validate-handoff-schema.ts`: parity check — declared `deliverable_path`/`deliverable_dir` must equal or fall within the target subroutine's `outputs_written[]`; structured error naming both sides on failure.
- [ ] Template resolution rule for `<client-slug>`-style placeholders documented in the check.
- [ ] Hook tests: pass case (compliant handoff), fail case (drifted subdirectory), batch/`deliverable_dir` case.

### Workstream D — Catalog sweep
- [ ] Sweep `test-audit-journey-strategy/subroutines/` for downstream literals naming upstream outputs; convert or record compliant.
- [ ] Bounded sibling-skill pattern audit (fork 3), findings recorded even if fixes are deferred to their own issues.

### Cross-cutting / regression
- [ ] Completed run artifacts unmoved; no retroactive HALT against the promoted layout.
- [ ] `bun` hook verification lane passes (`validate-handoff-schema` existing self-checks/tests).
- [ ] Blueprint Constraint 4 honored: no new hook introduced.

## Acceptance Criteria

A handoff whose deliverable_path is inconsistent with the target subroutine's outputs_written is rejected at dispatch; no subroutine names another phase's output by an independently-typed HALT literal.

- The report path is declared in exactly one authoritative place; the other two surfaces are derived from or validated against it.
- A run whose handoff-compliant report lands where the handoff declared it passes the promote leaf's validation with no tension recorded and no judgment call required.
- A handoff authored with a `deliverable_path` inconsistent with the target subroutine's `outputs_written[]` is rejected at dispatch time by the validation hook.
- No subroutine in the skill names another phase's output by an independently-typed path literal in a HALT condition.
- The completed tamdoma run's artifacts are not moved; the new contract tolerates or grandfathers the existing promoted layout.

## Constraints And Exclusions

No new schema version unless handoff-v1 cannot express the rule; completed run artifacts stay where they are; report content contracts excluded.

Inherited operator-locked series decisions binding this leaf: leaf 04's new curve phase declares its deliverables under the single-authority rule this leaf establishes (dependency barrier: this leaf lands before leaf 04's implementation authors phase contracts).

## Done Means

The report path has one authority, drift is rejected at dispatch, and no downstream HALT can contradict a handoff-compliant artifact.

## Grounding Anchors

- .claude/docs/reference-index.md (consulted, partial: journey-strategy and hook rows)
- .claude/skills/test-audit-journey-strategy/subroutines/report/build-report.md
- .claude/skills/test-audit-journey-strategy/subroutines/finalize/promote-deliverable.md
- .claude/hooks/validation/validate-handoff-schema.ts
- .claude/workspaces/strategy/blueprints/journey-strategy-audit.md
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- `build-report.md` `outputs_written[]` and body name `<client-slug>/report.md` at the run root, while the run's operator-confirmed handoff declared `deliverable_path: <run_path>/report/` — the artifact landed at `report/report.md`, satisfying neither literal exactly. (confirmed live: both frontmatter and body carry the run-root literal.)
- `promote-deliverable.md` `HALT: REPORT_MISSING: [run_path]/report.md` re-declares the run-root literal independently, so it can (and did) disagree with a handoff-compliant upstream artifact. (confirmed live.)
- `journey-strategy-audit.md` Constraint 4 mandates reusing `validate-handoff-schema` with "no new hook" — the parity check must extend the existing hook, constraining fork-free implementation shape. (confirmed live.)
- The subroutine frontmatter templates use angle-bracket hyphenated placeholders (`<client-slug>` in `build-report.md` and `promote-deliverable.md` `outputs_written[]`), but the framework's only template substituter resolves square-bracket handoff-input keys (`substituteTemplateSegments`, regex `\[([^\]]+)\]`, `.claude/hooks/infrastructure/shared-promotion.ts:67`) — today's placeholders are invisible to the machinery that consumes `outputs_written[]`, and ownership matching falls through to its single-entry fallback (`shared-promotion.ts:113`). (confirmed live during the 2026-07-08 strengthening pass; resolution: normalize frontmatter placeholders to the substitutable `[client_slug]` form as part of Workstream A.)

## Addendum Log

- 2026-07-07 — Materialized into series `diffusion-curve-capability` from leaf seed `issues/open/report-path-contract.md` per parent seed `issues/open/diffusion-curve-capability.md`; no grill round ran.
