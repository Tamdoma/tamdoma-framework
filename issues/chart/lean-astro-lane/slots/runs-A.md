# runs, notes A

Q1 Pick: built-output gates bind `build-verify` only; `page-assembly-finalize` route drops `phases/build-verify` and `phases/post-build-gate`. Evidence: declare-forms reads no build (E3). Cost: an assembly defect surfaces one phase later with the same repair owner. Pitfall: the `forms.yaml` / CSP prose conflict (E3): the leaf traces it and fixes the prose.

Q2 Pick: emdash gates bind route `convert`; one execution through the shared runner before export, a missing kept script fails (no skip). `run-gates.ts` becomes a thin call of the shared executor or goes. Evidence: binding matches no phase (B, C, D), `run-gates.ts` skips missing scripts. Probe: a missing kept script and a planted P11 leak each refuse before any export package exists.

Q3 Pick: no stop callable only from prose. Surviving fact checks of the pre-page architecture call and the fidelity gate are registered on their routes (`page-assembly-prep`, `component-build`) or deleted. `one-gate-path.test.ts` changes in the same leaf.

Q4 Pick: one authoritative run on the final build (D). The skill text keeps "fix and rerun" without a number; the stuck case already exits through walk control (advance refuses, operator accept). Reason: 3 has no source; a cap can halt a near-fixed build. Hand cross-attempt reuse to lean-walk-control.
