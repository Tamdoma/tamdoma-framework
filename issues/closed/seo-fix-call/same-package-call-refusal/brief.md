# Brief: same-package-call-refusal

## What

Remove the `seo-fix-call` phase from `website/local-business-website`, `website/ecommerce-website` and `website/national-brand-website`, so `url-indexing` follows `seo-audit-call`. State in the call protocol that a callee in the caller's own package is not a call and runs as its own walk after the caller completes. Make the blueprint call-reference check refuse a same-package target, for blueprint phases and for extension-inserted call phases. Each builder's `url-indexing` checkpoint tells the operator to start `website/technical-seo-fix` next when the audit ran, and to resubmit changed URLs through `dev-index-urls` Direct Mode after the fixes are live.

## Why

`seo-fix-call` calls `website/technical-seo-fix` from a `website` builder. Caller and callee share one workspace package, so they share one orchestrator state set. Activating the callee resets the caller's tuple, deletes its dispatch records and checkpoint gate, and the September progression guard refuses the hand-written restore the protocol relies on. The caller cannot return, and the walk loses its progress (Tamdoma/tamdoma-framework#332). Removing same-package calls removes this failure class with no new state code.

## Done-criteria

1. In the three website builders, no phase invokes `website/technical-seo-fix`, `url-indexing` is the phase after `seo-audit-call`, the decline path from `seo-audit-offer` still reaches `url-indexing`, and the builders' contract rows classify every phase they keep. (B,C)
2. The blueprint call-reference check refuses, with a same-package reason, a blueprint phase whose `invokes_blueprint` target is in the caller's package, and an extension phase whose target is in the package of any blueprint offering that extension. A synthetic same-package blueprint call and a synthetic same-package extension call each fail the check, a cross-package call passes, and the shipped tree passes.
3. In the website builders, approving the `seo-audit-call` checkpoint after the audit returns, skipping it after an abort, and declining at `seo-audit-offer` each advance the walk to `url-indexing`, with no checkpoint gate armed there until the indexing worker completes. (A,B,C)
4. `blueprint-call.md` states the same-package rule, and each builder's `url-indexing` checkpoint presentation names `website/technical-seo-fix` as the next walk when the audit ran and the `dev-index-urls` Direct Mode resubmit after its fixes are live.
