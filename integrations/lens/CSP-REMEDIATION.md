# Lens Review Widget CSP Remediation

This document is the implementation handoff for making the Lens review widget compatible with strict Content Security Policy on consumer pages.

## What the framework already changed

- `integrations/lens/README.md` now documents the current CSP contract for Lens review mode.
- `.claude/skills/_shared/patterns/shadow-dom-shell.ts` now provides an additive `adoptStyles(css)` path for constructable stylesheets.

## Evidence Basis

This remediation plan is based on the original seed report's CSP violation symptoms and the framework-owned integration surfaces in this repository. It is not a direct audit of the Lens widget runtime. The runtime audit happens in Phase 3.

## Phase 2: Static CSS Extraction

**Scope**

Move static widget CSS out of inline `<style>` injection and serve it from the widget origin.

**Owner**

Lens team

**Steps**

- Inventory the static CSS currently injected into the review widget at runtime.
- Extract that CSS into an external `.css` asset served from the widget origin.
- Choose the runtime loading mechanism for that asset, preferring constructable stylesheets where practical and using `<link rel="stylesheet">` if that produces a safer or simpler widget runtime.
- Evaluate and address flash-of-unstyled-content risk in the selected loading path.

**Acceptance criteria**

Static widget CSS is served externally from the widget origin, and the widget renders correctly on a page that allows `style-src <widget-origin>` without relying on `'unsafe-inline'` for stylesheet delivery.

**CSP outcome**

`style-src <widget-origin>` replaces `'unsafe-inline'` for stylesheet loading, but `'unsafe-inline'` may still be required for remaining inline style operations until Phase 3 is complete.

## Phase 3: Inline Style Audit And Elimination

**Scope**

Find and remove the remaining runtime style operations that still trigger strict-CSP violations.

**Owner**

Lens team

**Steps**

- Preserve the consumer's original CSP violation evidence as the audit baseline.
- Audit the widget runtime for all CSSOM and DOM style writes that may trigger CSP violations.
- Distinguish between `setAttribute('style', ...)` or `cssText` writes and direct `element.style.prop` property writes, since CSP3 treats these categories differently.
- Replace verified CSP-triggering style operations with class-driven, attribute-driven, or other state-driven styling.
- Use nonce-backed `<style>` blocks only if dynamic style generation is unavoidable after the audit.
- Choose the final replacement mechanism based on the audit findings rather than pre-committing to one pattern in advance.

**Acceptance criteria**

The review widget passes browser verification on a strict-CSP page without requiring `'unsafe-inline'` in `style-src`, at minimum in Chromium and in Firefox or Safari where feasible for the Lens support floor.

**CSP outcome**

`script-src <widget-origin>; style-src <widget-origin>` with no `'unsafe-inline'` requirement for the review widget.

Strict-CSP compatibility for the review widget can only be claimed after this verification passes.

## Phase 4: Contract Formalization

**Scope**

Turn the verified runtime behavior into an explicit Lens embed contract.

**Owner**

Joint: Lens team and framework team

**Steps**

- Decide the Lens CSP guarantee level: product guarantee, best-effort support, or documented limitation.
- Document the minimum verified CSP requirements for each Lens feature surface, including review mode and any overlay or annotation-specific behavior.
- Align framework-owned docs and Lens-owned docs so they describe the same verified compatibility contract.
- Treat machine-checkable CSP guidance via `bun run integration lens doctor` as future work only if a reliable input surface emerges later.

**Acceptance criteria**

The Lens embed contract documents the exact verified CSP requirements by feature and states the support guarantee level clearly enough for consumer teams to adopt without reverse-engineering browser violations.

**CSP outcome**

Consumers have a documented, verified CSP contract for each Lens feature rather than an implied or trial-and-error requirement.
