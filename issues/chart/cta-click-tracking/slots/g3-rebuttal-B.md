# G3 rebuttal B

Evidence tiers used here: T1 = binding operator instruction, T2 = current repository implementation, T3 = inference from those sources. Repository observations dated 2026-10-25.

## R1 — Q2 O1 changes a binding decision without authorization

Evidence: T1, `issues/chart/cta-click-tracking/INTAKE.md`, Scope and operator corrections, 2026-10-25. Taken decisions remain binding except the manual-import correction. T1, `issues/chart/analytics-setup/forks/click-targets.md`, Taken, operator 2026-10-06: 3a requires website and landing acceptance wiring, census, representative activations, consent coverage and real-container evidence. The same section already records external access as pending. Neither pending access nor “fix and close” explicitly replaces that requirement.

Change: distinguish implementing the 3a acceptance flow from executing its pending live proof. Implement the required flow within this work, substitute manual import for API apply, and retain the explicit pending proof. Local serializer and DOM tests support the implementation but do not satisfy 3a. Do not close the whole binding scope by silently moving it to a held chart. A narrower closure needs an explicit operator scope change.

## R2 — Q3's paid-build claim is unsupported

Evidence: T2, `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`, “2. Add Custom Event Handlers”, observed 2026-10-25: the executable handler is already a fenced script snippet. T3: that script can be extracted from the actual source and executed in the proposed local browser fixture with representative serialized bindings and a recording `gtag`. No paid model run is inherently required to test that source.

Change: remove “a doc snippet cannot be tested without a paid build run.” Keep the existing delivery form unless another requirement needs a committed runtime file. Test the actual revised snippet, including its binding injection, rather than a separately rewritten equivalent. Record that this proves the supplied template, while generated-site acceptance remains covered by 3a.

## Q1 — Missing decision: what local evidence supports “once per activation”?

Evidence: T1, `click-targets.md`, Taken, operator 2026-10-06: keyboard activation, repeated clicks, label forwarding and each distinct child hit target are explicit requirements. T2, `g3-merged.md`, Q2 O1 and Q3 O1, observed 2026-10-25: the proposed browser checks cover selector matching and one child click, not those activation cases.

Change: state whether these cases are covered by local tests or only by pending 3a proof. Include representative keyboard, repeat-click and label-forwarding cases in local handler tests where feasible. Do not describe one child-click assertion as evidence of the broader once-per-activation contract.
