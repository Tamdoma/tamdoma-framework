# Lens Review Widget CSP Remediation

## Runtime Observation

Direct inspection of the shipped `https://lens.tamdoma.ai/widget.js`, `https://lens.tamdoma.ai/widget-runtime.js`, and its `widget.css` records the former Phase 2 and Phase 3 runtime work as observed complete:

- `widget.js` loads the external runtime from the Lens script origin.
- `widget-runtime.js` loads `widget.css` from `https://tamdoma-lens-widget-production.withered-silence-050f.workers.dev` and calls the API at `https://tamdoma-lens-api-production.withered-silence-050f.workers.dev`.
- Partner theming uses `CSSStyleSheet`, `replaceSync`, and `adoptedStyleSheets`; the inspected runtime has no inline style-attribute writes, `cssText` writes, `eval`, or `new Function` use.
- The inspected stylesheet has no `@font-face`, `url(...)`, or `@import` dependency.

These are framework-recorded observations of shipped bytes, not Lens-team sign-off, a browser support-floor decision, or a product guarantee.

## Framework Contract

The current request-kind and origin contract is maintained in [README.md](./README.md) and `review-csp-contract.ts`. The deploy-owned review wrapper reconciles the served enforced policy, and deploy plus connector proofs evaluate every final enforced policy independently.

Partner `session.logoUrl` branding remains optional and outside the fixed required-origin set. A blocked logo does not fail the core review CSP gate.

## Remaining Ownership

Any Lens product guarantee, supported-browser declaration, or Lens-owned documentation approval remains a Lens-team decision. This repository does not infer that sign-off from runtime inspection.
