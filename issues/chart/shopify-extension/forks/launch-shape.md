# Launch shape

## Question

Decision record under Full autopilot (A's, not operator words). Four questions presented together, because each answer fixes the others' surface.

Q1 Scope: what does selecting the Shopify extension promise?
- a: launch assurance for a Shopify-backed storefront that its integration owner supplies: store facts before setup and copy, an order matrix and handover checks before cutover, no Shopify API code and no storefront build in the framework. Reason: the defect in #1011 is that no phase owns the store side after the checkout redirect; owners and records remove it. Cost: the checks stay operator work; the extension cannot be sold as storefront generation.
- b: promote Flexadur's 13-phase consumer blueprint into a framework extension. Reason: one selection would build and launch a Shopify store. Cost: large, one consumer, the extension schema refuses its pinned subroutines (`.claude/schemas/extension.schema.yaml:79-113`), Shopify API code with no second user.
- c: no framework change. Reason: no framework code is broken. Cost: #1011's gaps stay unowned for the next Shopify launch.

Q2 Placement: how does one selection collect facts early and check late?
- a: a new extension point after `info-gathering` holding one manual checkpoint phase for the store facts; one conditional line at `deployment-go-live` (the emdash-cms precedent at `ecommerce-website.md:1280`) requiring the matrix and handover checks before cutover is requested. Reason: selection is final once `info-gathering` completes (`admin-select-extensions` refuses add and remove after the boundary, `.claude/skills/admin-select-extensions/SKILL.md:57-72`), so the late line cannot be skipped by a late selection. Cost: the late half is blueprint text, not a phase.
- b: conditional text inside the existing `info-gathering` interview plus a late insertion. Cost: a selection made after `info-gathering` skips the facts.
- c: two extensions. Cost: partial activation.
- d: one late insertion running the intake too. Cost: shipping and terms pages are written before the facts exist, the #1011 pattern.

Q3 Gate: what stops opening sales on an incomplete matrix?
- a: the go-live checkpoint shows the matrix record; a written readiness rule says ready only when every expected pair is verified on the target store or excluded with the offer disabled and rechecked; the operator approves. Reason: readiness is a judgment over evidence, owned by the person who approves the cutover. Cost: a careless approval passes.
- b: `approval_required: true` or a new checker that refuses. Cost: `approval_required` on `deployment-go-live` changes every unselected run; a checker on model-written rows has no one-right-answer source beyond row presence, and adds code the operator asked not to grow.
- c: reuse `test-audit-deliverable`. Cost: it needs a target skill and grades findings; it does not fit a manual producer (B rebuttal R3).

Q4 Checklist home: where does the procedure text live?
- a: `extension.md` of the extension, with sections the blueprint text names. Reason: one file, the existing two-file layout, journey-strategy's `extension.md` already holds phase procedure. Cost: `extension.md` reads as rationale plus procedure.
- b: a third file in the extension folder. Cost: a new layout convention.
- c: inline in `ecommerce-website.md`. Cost: grows the largest blueprint with text only selected runs use.

### Carries

- Operator 2026-10-03 (headless-shopify-search delivery-owner Answer): "this is not something we can do right now, we should actually create a full chart for the extension That integrates Shopify stores, am I correct? So let's not do anything about it for now. Just close this issue and let's move on."
- Operator 2026-12-13: "n7 yes".
- Signposts 1a 2a 3a 4a (A's picks): fix causes with what exists, add no new tests where a current check catches the defect.
- Operator standing words: "Can we use less code than needed, and can we actually remove redundant code"; "I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."

## Findings

The map batch answered these questions blind from both seats, with one rebuttal: slots/merged/map.md (points P1-P22, rebuttal section R1-R7). A's reading: the map notes and rebuttal serve as this fork's notes and rebuttal; the proposed final shape goes to B for one focused check (slots/launch-shape-final-check-1-B.md).

- P1, P2 (A,B): cause and destination agree.
- P3, R1 (B): facts before setup and copy; working integration required at proof, not at intake.
- P12, P13, R2 (A,B): placement Q2a; selection boundary checked at `.claude/skills/admin-select-extensions/SKILL.md:57-72`.
- P14, P15, R3 (A,B): Q3c dropped; Q3 is procedural sign-off versus hard refusal.
- R4 (B): rows that cannot be proven on the target store (client transfer stores bar manual-payment test orders; COD and bank transfer start unpaid) take separate authorized evidence, disable-and-recheck, or stay blocked.
- R5 (B): a storefront with a custom Worker entry or bindings is unsupported; the facts step records it and stops before deployment prep.
- R6 (B): outstanding outcomes get owner, due trigger and closure evidence; final handover checks named.
- Primary sources for Shopify behaviour: slots/map-B.md S1-S8 (read 2026-12-13).

## Charting proofs

- 2026-12-13, framework 5da5558ba7, identity: local user, no credentials. Command: `akrogon run-check --holder <chart>/direct --name shopify-ext-probe -- bun /tmp/claude-1000/s/504028557939/scratchpad/probe/shopify-ext-probe.ts` (script imports the framework's `readExtensionRegistry` and `composeEffectivePhases`, writes a throwaway registry with `shopify-launch` holding one phase `shopify-store-facts`, `skill: manual`, `checkpoint: true`, `actor: user`, and composes the real `ecommerce-website.md` phases with an extension point after `info-gathering`). Result: `registry findings: []`, `registered ids: ["shopify-launch"]`; selected: `first4=["project-init","info-gathering","shopify-store-facts","info-gathering-research"] count=52 baseline=51`; empty selection: `count=51`, order unchanged. Cleanup: temp root removed, `absent`. Log: direct/check-shopify-ext-probe-1797153441421-1692530.log. Limits: proves the manifest shape validates and composes; does not prove the orchestrator shows checklist text for the phase (blueprint text names it, model-read), and does not cover `framework:verify` as a whole.
- 2026-12-13, inspection: `.claude/skills/admin-select-extensions/SKILL.md:57-72` refuses add and remove once the attach point's `after_phase` is phase-complete. Limits: skill text, model-executed; no run.
- No Shopify operation is in the contract, so N8 and N9 are not consumed by this chart.

## Findings (final check, 2026-12-13)

Batch `launch-shape-final-check-1`, one return, relabelling skipped: slots/launch-shape-final-check-1-B.md (seat B, address t67j). A checked each repository claim at the cited lines.

- F1 (B): `deployment-go-live` has `checkpoint: false` (`ecommerce-website.md:285-289`); the operator confirms cutover intent as Action 2 (`:1271-1275`). The late line attaches to that confirmation. Adopted.
- F2 (B): an inserted user phase after `info-gathering` cannot write under `/.spec/shared/business/` (`.claude/hooks/validation/business-write-gate.ts:259-265,383-406`); paths outside it are `not-business` and allowed. Adopted: the record lives in the workspace deliverables.
- F3 (B): the legal writer reads `legal/<unit_id>.md` (`.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:188-194`), not a policies record. Adopted: the record is internal; approved customer-facing terms come from the operator as `legal/terms.md`; live pages are compared to the record before release.
- F4 (B): proof of payment per row; manual settlement is legitimate with dated collection evidence; a paid flag alone never counts. Adopted.
- F5 (B): boundary quantity and packing examples belong in the cart and quote checks; the billing profile is checked once on the final owner account. Adopted.

## Taken

A's pick under Full autopilot, 2026-12-13, not operator words: Q1a, Q2a, Q3a, Q4a, with the final-check corrections F1-F5.

Reason: Q1a by the operator's standing words against bloat and by evidence (the cause is ownership, P1); Q2a by evidence (the selection boundary, `admin-select-extensions/SKILL.md:57-72`, and the charting proof); Q3a by the standing value function over form (readiness is a judgment over evidence; no one-right-answer source beyond row presence supports a checker); Q4a by simplicity (one file, existing layout). Rejected: Q1b (bloat, schema refuses pinned subroutines), Q1c (leaves #1011 unowned), Q2b (late selection skips the facts), Q2c (partial activation), Q2d (pages written before facts, the #1011 pattern), Q3b (changes unselected runs or adds a checker with no source), Q3c (does not fit a manual producer), Q4b (new layout), Q4c (grows the blueprint for unselected runs). F1-F5 correct paths and procedure inside the same mechanism and add none, so no second check (A's reading).

Final shape:

1. One framework leaf adds `.claude/extensions/shopify-launch/` (`extension.yaml`, `extension.md`) and edits `.claude/workspaces/website/blueprints/ecommerce-website.md` only.
2. Manifest: `id: shopify-launch`, one phase `shopify-store-facts`, `skill: manual`, `checkpoint: true`, `actor: user`, `contributions: []`. Blueprint `extension_points` gains `after_phase: info-gathering` with `shopify-launch`.
3. Blueprint text: an extension-point paragraph beside the existing ones naming the inserted phase and `extension.md` `## Store facts`; at `deployment-go-live`, beside the emdash-cms line: when `shopify-launch` is selected, run `## Launch matrix` and `## Handover checks` before Action 2, show their results immediately before the operator is asked to confirm cutover intent, and do not ask for that confirmation while the matrix is not ready. The phase stays `checkpoint: false` and otherwise unchanged.
4. `## Store facts`: the main session writes one internal record at `/.spec/workspaces/[workspace]/deliverables/launch/shopify-launch/store-operations.md` from the operator's answers, or reviews an existing record instead of asking again. Fields as proposed (markets, delivery rules and rate source, packed-unit worked examples, pickup and free zones, payment methods per market and their instructions, confirmation email per method, per-variant quantity limits against the largest normal order, VAT invoice and fiscal sale and reversal behaviour, billing legal entity, terms matching payments, integration owner, custom Worker entry or bindings as an unsupported stop before deployment prep). Each field is a value, "not offered" in the merchant's words, or "unknown" with an owner; an unknown feeding shipping, payment or terms blocks those pages and setup; a change marks dependent matrix rows stale. The record is never legal copy: approved customer-facing terms are supplied by the operator as `/.spec/shared/business/legal/terms.md` (and other `legal/<unit_id>.md` files) where applicable.
5. `## Launch matrix`: rows as proposed (every payment x delivery x market pair including excluded ones; expected and observed totals per stage including return-from-checkout and re-entry; confirmation, staff alert, invoice or fiscal receipt with VAT, reversal VAT matching the sale, booking or expected non-booking, cleanup, outstanding outcomes with owner, due trigger and closure evidence; one verdict: verified on target, excluded with the offer disabled and rechecked, failed, blocked, simulated). Orders go through the real storefront and hosted checkout; a row needs dated evidence of successful payment or of actual manual collection for its amount and currency, and a paid flag alone never counts; uncollected rows stay blocked. Cart and quote checks use the largest normal quantity and the worked packing examples, comparing requested with accepted units and expected with actual shipment counts and rates. Rows the target store cannot test take merchant-authorized evidence, disable-and-recheck, or stay blocked. Isolation of fiscal and carrier integrations is checked before the first order. Live shipping, returns, terms and payment-instruction pages are compared to the record. Ready only when every expected row is verified on target or excluded with the offer disabled and rechecked.
6. `## Handover checks`: as proposed (sender domain SPF/DKIM and DMARC, client-domain contact, notification language, branding and links, reply-to per sending app, all-order staff alert to the final owner, developer recipients removed, client access to existing GA4 and GTM, transfer and client plan, what keeps sales closed), plus the Shopify billing profile checked once against the approved entity on the final owner account, transfer or not. After transfer or plan change, rows touching rates, carrier service, billing entity and recipients are rechecked before sales open. Unresolved mismatches block release.
7. Off route as proposed (slots/launch-shape-final-check-1-task.md step 6).
8. Proof: the leaf's recorded run composes the real blueprint with and without `shopify-launch` through the framework's registry and composition code, plus the repository's existing extension verification. No new kept test. Procedure text is read by the reviewing seat.

Correction 2026-12-13 (A, under Full autopilot, from leaf review 1, slots/leaf-review-1-B.md F1-F7; it replaces only the parts it names):

- C1 (F1): the record path is `/.spec/workspaces/[workspace]/user/shopify-launch/store-operations.md`, not under `deliverables/`. The main session writes the workspace `user/` lane without a skill output window (`.claude/hooks/tests/validate-orchestrator-work.test.ts`, user-lane execution-plan case); a `deliverables/` artifact path is refused in a manual user phase.
- C2 (F2): the `shopify-store-facts` checkpoint is not approved while any of these is unknown: markets and currencies, delivery methods with rules and rate source, payment methods per market, returns and terms sources, storefront integration owner, and the storefront runtime. A custom Worker entry or bindings stops the run at this checkpoint, before any deployment prep. Every other field may stay unknown with an owner and is due before the launch matrix starts.
- C3 (F3): the record references the approved shipping and returns policies already collected at `info-gathering` under `/.spec/shared/business/policies/`, and lists which `legal/<unit_id>.md` files exist for the IA's legal units; a legal unit without its file is written as standard content. At the launch matrix the main session compares the candidate storefront's shipping, returns, terms and payment-instruction pages to the record and those policy and legal files.
- C4 (F4): before the first order the record holds, in the operator's words: who may spend, collect, refund and reverse on the target store; controlled customer and staff recipients for the test orders; how sales stay closed to the public; fiscal and carrier isolation; and who owns cleanup and reversals. No order is placed before these are recorded.
- C5 (F5): the record names the target store by its `myshopify.com` domain. Each executed row links its order number on that store and its own evidence for payment or collection, notifications, invoice or receipt, booking and reversal; one piece of evidence clears one row only. An excluded row links the disabled-offer recheck, not an order. Merchant authorization never turns a simulation or another store's transaction into "verified on target".
- C6 (F6): a row is "verified on target" only when its payment or collection evidence and, where the row includes one, its reversal with VAT are closed; any other outstanding outcome keeps the row unverified unless it happens after launch by design, with owner, due trigger and closure evidence. The cutover question (Action 2) is asked only when the current matrix is ready and every pre-cutover handover check passes. Checks that need the client domain or the final owner (links on the real domain, transfer, client plan, billing profile on the final owner account, post-transfer rechecks) run after Action 3, and sales stay closed until they pass.
- C7 (F7): the matrix runs on the candidate storefront named in the record (the `workers.dev` bring-up URL or another candidate URL) and its linked Shopify checkout, never on the old site; rows the candidate cannot exercise stay blocked.
