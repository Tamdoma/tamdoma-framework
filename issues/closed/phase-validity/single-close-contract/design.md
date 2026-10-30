# Design: single-close-contract

## Binding decisions, verbatim

Source fork: issues/chart/phase-validity/forks/phase-history.md (A's picks under autopilot, 2026-10-29). The Correction below is binding over the Taken line it changes.

- Q4 = 4a: remove `parallelizable: true` from `development-render-verify` in `national-brand-website.md` and `ecommerce-website.md`; a phase declaring both `parallelizable` and `repairs_with` is refused at the existing effective-phase resolution boundary (named, no silent drop); delete the dual-flag-only branches in `advance-phase.ts` and their tests. Reason: test-verify gates, it produces no unit outcomes; the combination is unclosable without an unrelated generation round. Rejected: flags only (trap stays representable), repair records as coverage (weakens coverage; untouched units stay unfinished), full page rerun (B), unit-lane rule for every parallelizable phase (C's question; no declared lane model to check against). Dissent: none.
- Correction, Q4 refusal home (C; replaces "at the existing effective-phase resolution boundary"): `composeEffectivePhases` checks the composed phase list, after extension insertions, and returns the existing `invalid-selection` status with a phase-shape failure naming the phase and both flags; `formatInvalidSelection` prints it. Open for the plan: the failure's literal type within `EffectivePhasesResult`.

Excluded binding decisions: Q1 (refusal-no-break), Q2 (closed-phase-history), Q3 (phase-leave-retention). #493's manifest-sync voiding is closed-phase-history's criterion 2, not this leaf's.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md: the bug fix shows its failing close on the base first (criterion 3); proofs are the leaf's own tests at the real boundaries (`composeEffectivePhases` / `parseEffectivePhases`, `advance-phase.ts` `decide`) over scratch workspace state and blueprints, and a sweep that reads every shipped blueprint from the tree rather than a copied list; the deliberate dual-close tests in `phase-advance-decisions.test.ts` are deleted with their reason, while generation-manifest and gate-envelope refusal tests stay as regression guards for criterion 4.

## Leaf architecture

Owned surfaces: `.claude/workspaces/website/blueprints/national-brand-website.md` and `ecommerce-website.md` (the two phase declarations, plus any prose in those files that calls the phase parallelizable); `.claude/hooks/infrastructure/phase-actor.ts` (`composeEffectivePhases`, the `invalid-selection` failure union, `formatInvalidSelection`); `.claude/workflow/scripts/advance-phase.ts` (`decide`'s `needsGate && needsManifest` branch, and `checkManifestRule`'s no-unit-obligation branch where it serves only a gate attempt in a dual-flag phase); `.claude/hooks/tests/phase-advance-decisions.test.ts` dual-close cases.

State relied on: `posttool-core.ts` stops auto-advance for `repairs_with` phases on its own, so dropping `parallelizable` keeps render-verify closing through `advance-phase.ts`. `checkGateRule` already checks the latest admitted record, completion, supersession or acceptance of failed records, and a repairs envelope bound to the gate handoff with no live repairs. Repair-batch dispatch records in the phase are not generation records. `invalid-selection` consumers (`advance-phase.ts`, `readResidueFreshness`, others the plan lists) already refuse or fall back on that status.

Open for the plan: whether `checkManifestRule`'s units-length-0 branch also serves non-dual phases (for example a gate-like record in a plain parallelizable phase); delete it only if it serves the dual case alone. Also open: every consumer that discriminates `InvalidSelectionFailure` fields and needs the new variant handled.

Extension phases (C): `extension-registry.ts` `coercePhase` carries no `repairs_with`, so an extension cannot insert a dual-flag phase today; the composed-list check covers insertions by construction and no extension case is claimed.

Excluded: a unit-lane rule for every parallelizable phase (C's question, recorded only); test-verify skill changes (none).
