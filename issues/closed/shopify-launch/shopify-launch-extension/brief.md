# Brief: shopify-launch-extension

## What

Add the opt-in extension `shopify-launch` to the framework extension registry (`.claude/extensions/shopify-launch/extension.yaml` and `extension.md`) and offer it in `.claude/workspaces/website/blueprints/ecommerce-website.md`. Selecting it inserts one manual checkpoint phase, `shopify-store-facts`, right after `info-gathering`, where the store's operating facts are recorded once. At `deployment-go-live` the blueprint then requires the order matrix and handover checks from `extension.md` before the operator is asked to confirm cutover intent. No Shopify API code, no storefront build, no new skill.

## Why

Tamdoma/tamdoma-framework#1011: on a headless Shopify launch no phase owned the store side after the checkout redirect. Shipping, payment methods, confirmation emails, fiscal receipts, carrier booking, quantity limits and the billing entity were configured and checked by nobody, so the client and paying customers found five gaps after launch, and shipping rules changed four times as facts arrived one at a time. The framework has no Shopify phase or extension today (`ecommerce-website.md` analytics input `ecommerce_platform: custom`). Giving that work an owner, collected early and checked before cutover, removes the cause.

## Done-criteria

1. With `shopify-launch` selected for an `ecommerce-website` run, the effective phase sequence holds `shopify-store-facts` (`skill: manual`, `checkpoint: true`) directly after `info-gathering`; with no extension selected the sequence is unchanged from the base. Proof: a recorded run at the worktree head that reads the real registry with the framework's `readExtensionRegistry` (no finding for `shopify-launch`) and composes the real blueprint's phases and `extension_points` with `composeEffectivePhases`, once with `["shopify-launch"]` and once with `[]`, quoting the registry findings, the phases around `info-gathering` and both counts; red before (the id is unregistered and not offered on the base).
2. `extension.md` holds `## Store facts`, `## Launch matrix` and `## Handover checks` carrying every item of the design's binding decision items 4-6 as amended by corrections C1-C7 (record path and fields, unknown and stale handling, legal-copy separation, row fields and verdicts, payment-evidence rule, boundary quantity and packing checks, untestable-row handling, isolation, page comparison, readiness rule, handover list, billing-profile check, post-transfer recheck). Proof: model-choice reading by the reviewing seat against the design's binding decision.
3. `ecommerce-website.md` carries an extension-point paragraph for `shopify-launch` beside the existing ones and, in the `deployment-go-live` section beside the `emdash-cms` line, the conditional instruction of binding decision item 3 as amended by correction C6; `deployment-go-live` keeps `checkpoint: false` and its other fields. Proof: reviewing seat reading, plus criterion 1's run for the `extension_points` entry.
