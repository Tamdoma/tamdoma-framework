# owner — slot A notes (blind, 2026-11-08)

## Pick: 1a

No framework leaf. #571 is input to the future Shopify extension chart under the operator's 2026-10-03 lock. Close #571 on GitHub as not planned with a pointer only after operator yes (a wait, not A's call).

Reason: every checklist item is a Shopify admin setting produced only by the consumer-local shopify-headless-commerce blueprint in Tamdoma/flexadur. The framework has no Shopify blueprint, workspace or extension (`grep -rli shopify .claude/workspaces .claude/extensions` empty, 2026-11-08). The framework's own go-live (`ecommerce-website.md` Phase 6-go-live, dev-cf-workers-deploy go_live) is a Workers custom-domain cutover and names no commerce backend, so it has nowhere to send order email. Cost: the reported risk (orders with no owner notified) stays open for future Shopify stores until the extension chart runs. Flexadur itself is already fixed by hand (intake).

## Rejected

- 1b framework leaf adding the checklist to a framework go-live surface: no framework go-live sets up a store that takes orders; a Shopify checklist in ecommerce-website or dev-cf-workers-deploy would model the locked blueprint inside a framework skill, against the lock. Signpost 6a allows a checked operator checkpoint for Shopify admin, but only where a framework blueprint reaches that step.
- 1c framework leaf on a non-Shopify defect: none found. Sender-domain auth was #532 (closed, same lock). The CroFisc reply-to is intended per intake. The 2027 market-driven shipping note is a Shopify app concern.
- Keep #571 open unowned: the mirror would re-pull it each door open as intake; the two precedents closed with a pointer on operator yes.

## Evidence

- better-than-training · issues/chart/headless-shopify-search/forks/delivery-owner.md `## Answer` (operator words 2026-10-03) · lock: no framework leaf, future Shopify extension gets its own chart.
- better-than-training · shopify-launch-steps/forks/owner.md (#532, closed 2026-11-03 on operator yes) and workers-bindings-go-live/forks/owner.md (#540, closed 2026-11-05 on operator yes) · same shape, same outcome.
- better-than-training · .claude/workspaces/website/blueprints/ecommerce-website.md Phase 6-go-live (custom-domain cutover only), read 2026-11-08.
- better-than-training · `akrogon config` repos: Tamdoma/flexadur not registered, so no leaf could be handed there from this door.

## Pitfalls and removals

- P1 report detail lost when #571 closes: Taken carries the full checklist, the CroFisc correction (app reply-to need not equal store contact) and the 2027 shipping note to the future chart; INTAKE.md keeps the verbatim report.
- P2 closing without consent: close only on operator yes (wait line), matching precedent.
- P3 the checklist later copied verbatim into a contract: item 5 of the report ("reply-to matches the store contact") is contradicted by the intake's own CroFisc finding; the carry says "checked against the client's intended address".

## Question the fork does not ask

Should the operator be told now that the consumer blueprint in flexadur (and any other headless Shopify consumer) has no go-live email step, since no framework change will reach it? A step only the operator can take in the consumer repo; recorded, not a leaf.
