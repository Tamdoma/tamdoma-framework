# Brief: manual-phase-close

## What
Every `skill: manual` blueprint phase is a checkpoint phase, so it closes on the operator's approval. project-init in the four website and landing-page blueprints becomes a checkpoint, and so do `fixture-setup`, `pr-final-review`, `consumption-finalize` and the three `seo-audit-call` phases. The framework's own tests refuse a manual phase that is not a checkpoint.

## Why
A manual phase with `checkpoint: false` has no close path: posttool matches only real skills, only manual checkpoints arm, and advance-phase needs a completed dispatch. A fresh walk never leaves project-init (#258), and the same trap sits at two final phases and three call phases.

## Done-criteria
1. A fresh walk of advertising-landing-page, ecommerce-website, local-business-website and national-brand-website enters project-init with its checkpoint armed, and the operator's approval moves it to info-gathering with no dispatch record for project-init.
2. project-init's prose asks for no command that already ran before blueprint entry and keeps its business-input setup.
3. The framework's own tests refuse any shipped blueprint with a `skill: manual` phase that is not `checkpoint: true`, reading every blueprint file, and a planted one makes them fail.
4. A walk at `pr-final-review` or `consumption-finalize` finishes on the operator's approval.
5. A website walk at `seo-audit-call` keeps its checkpoint armed while the seo workspace runs technical-seo-audit to its final step commit, and the operator's approval after that return moves the caller to its next phase. The call runbook says the approval comes only after the return.
6. When the operator declines the seo audit at `seo-audit-offer` or abandons the excursion, the operator's own checkpoint skip of the caller's armed `seo-audit-call` moves the caller to its next phase with a skipped outcome recorded. The call runbook tells the operator to give that skip, and the parent never gives it. (A,B)
7. fixture-extension-proof's `fixture-setup` closes on approval, and the walk then stands at `fixture-final-check`, the phase the attached extension contributes into, with no checkpoint armed. (A,B)
