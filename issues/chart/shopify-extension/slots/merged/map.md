# Merged map: shopify-extension

Batch `map`, one consultant return, relabelling skipped. Returns: slots/map-A.md (A's own note), slots/map-B.md (seat B, address t67j, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T09-04-17-906Z_791560bb-25b4-4d66-9fcc-7c224519062e.jsonl, collected 2026-12-13T09:12:31Z). Tags are seat letters, provenance only.

## Points

P1 (A,B) Cause: nothing owns the store side after the checkout redirect. Flexadur's consumer-local blueprint accepts a gateway and tokens and stops verification at the redirect (H:132,154-156); the framework has no Shopify phase or extension (`ecommerce-website.md:155` `ecommerce_platform: custom`, `.claude/extensions/`).

P2 (A,B) Destination is an opt-in extension for ecommerce-website that owns three things: one store-operations record collected once, one pre-launch order matrix per payment x delivery pair, and the #532/#571 handover and mail steps.

P3 (B) Scope is launch assurance on a supplied, already integrated storefront, with a named integration owner and an explicit stop when no working cart and hosted checkout exist; not generation of a Shopify storefront.

P4 (A,B) Copying Flexadur's 13-phase blueprint is out: one consumer, and the extension schema rejects pinned subroutines (B: `.claude/schemas/extension.schema.yaml:79-113`); (A) operator standing words against bloat.

P5 (A,B) Consumer scripts, rate tables, Croatian tax assumptions and live store repairs stay out (X2).

P6 (A,B) Admin-created orders (`orderCreate`, `orderMarkAsPaid`) bypass checkout and are not the decision under test (B S5; A model-knowledge, now superseded by B's primary source).

P7 (B) Matrix rows: the client's expected grid including methods not offered, each pair with eligibility by market, instructions, status sequence, recipient, fiscal trigger, delivery action; per pair one verdict from approved exclusion, failed, blocked, simulated, verified on target. COD and manual methods need evidence through collection.

P8 (B) Totals are compared per stage (accepted quantity, discounts, goods, shipping, tax, final payment), exercising back-from-checkout and re-entry; quotes and bookings checked against independent merchant/carrier worked examples, not against each other.

P9 (A,B) Fiscal storno and carrier booking are separate triggers from payment; a Shopify cancellation is not a carrier void or a fiscal reversal; a test card can still trigger a real fiscal document or booking, so isolation is verified per integration (B F4, S4).

P10 (B) Handover order: transfer and client plan can change rates, carrier service and billing; recheck affected rows after transfer, before opening sales (S2, S6).

P11 (A,B) Facts arrive one at a time without an owner (four shipping changes 28.11-01.12): removed by one intake with explicit unknowns, never turning "unknown" into "not offered" (B).

P12 (B) Placement: one selection must collect facts early and stop late. One manifest splices all its phases at one point (`.claude/docs/extensions.md:36-59`). B prefers conditional instructions inside the existing manual `info-gathering` checkpoint plus one late insertion before `deployment-go-live`; alternative: an early insertion contributing its record path to a later enforcing owner. Two independently selectable halves invite partial activation.

P13 (A) Fact found while merging: `admin-select-extensions` adds an extension any time before its attach point (`.claude/skills/admin-select-extensions/SKILL.md:5`). A conditional line in `info-gathering` is skipped when the extension is selected after info-gathering; B named this risk ("ensure selection is settled at intake or require catch-up").

P14 (B) A checkpoint prevents SKIP, not a bad approval: decide whether an evidence check must refuse an incomplete matrix even on approval.

P15 (A) Existing owner for a completeness check: `test-audit-deliverable` validates deliverables against their specification (skill description), so a matrix record with a blank verdict can be refused without a new checker. Unverified whether its routes accept a record defined in an extension.

P16 (B) Q3 #540 worker bindings: refuse an unsupported bound Worker before prep. Flexadur's deployment shape is excluded unless separately supported.

P17 (A,B) Storefront events (#112 begin_checkout, checkout-event-owner) stay out with the existing dated open item (B Q7, `open-event-items.ts`).

P18 (A,B) Headless search and Merchant Center (#114) stay out (B Q8), reopen evidence a second Shopify client (A).

P19 (B) #557 cart-action allowlist: no new marker; a working cart is the proof (X1).

P20 (A,B) N8/N9: they block only store-dependent proofs. (A) Under a contract with no live operation they are not consumed. (B) N9 covers only test orders on a dev store, never fulfilment, carrier, fiscal, DNS, transfer, real funds or client store.

P21 (B) Lifetime owner: who re-runs affected pairs after rates, units, app triggers, gateway, plan or Markets change; who reconciles abandoned orders, delayed mail, duplicate webhooks and outstanding reversals; when developer access and evidence retire (A2).

P22 (A) Checklist text needs one owner file the orchestrator shows the operator; a plain manual phase inside an extension has no precedent (journey-strategy uses `skill: manual` only with `invokes_blueprint`).

## Options

Q1 Scope. a (A,B): manual-phase extension on a supplied integration, no Shopify API code; cost: checks stay operator work, the store must already exist. b (A,B rejected): promote Flexadur's blueprint; cost: large, one consumer, schema refuses pinned subroutines. c (A rejected): no framework change; breaks the operator's 2026-10-03 and N7 words, and Flexadur is not a registered repo.

Q2 Placement. a (B): conditional text in `info-gathering` plus one late insertion; cost: late selection skips the facts step (P13). b (A,B): early insertion holding the intake, its record path contributed to the late phase; cost: needs a late owner that consumes it. c (A): two extensions; cost: partial activation (B). d (A): one late insertion that also runs the intake; cost: shipping and terms pages may already be written from missing facts.

Q3 Gate. a (B): an evidence check refuses an incomplete matrix even on approval; cost: a check to own. b (A): reuse `test-audit-deliverable` for completeness (P15); cost: unverified fit. c: checkpoint approval only; cost: approval can pass a blank row.

Q4 Execution. a (A,B): operator-run buyer checkout on the real candidate store plus merchant and app evidence, no framework store calls; cost: time, delayed outcomes missed unless linked to the order. b (B noted): browser automation; cost: maintenance across hosted UI and providers. c: Admin-created orders; rejected (P6).

## Pitfalls and their removal

- Facts arriving one at a time: one record with explicit unknowns before setup (P11).
- Quote and booking approving the same wrong inputs: independent worked examples (P8).
- Real fiscal document or booking from a test card: isolation verified per integration, reversal steps in each row (P9).
- Rates changing at transfer: recheck after transfer before opening (P10).
- Late selection skipping intake: placement that does not depend on selection time (P13).

## A's current leaning

Q1a with P3's prerequisite stop. Q2b if a late phase can consume the record path, otherwise Q2d. Q3b if `test-audit-deliverable` accepts it, otherwise Q3c with the record's blank-row rule in the checklist. Q4a. N8/N9 not consumed. P16 out: the chart supplies no deployment change and #540 closed with no leaf (workers-bindings-go-live, Closed 2026-11-05).

## Not carried

- P12 option a (B): ground P13, late selection skips it.
- P16 (B): ground: the chart's outcome needs no deployment change; #540 closed by operator yes with no leaf.
- P21 lifetime owner as its own phase (B): ground: extra moving part; carried only as one recheck line in the checklist.
- Q4b browser automation (B noted): ground: maintenance cost across hosted checkout, operator standing words against bloat.

## Open questions

- Can an extension's plain manual phase carry checklist text the orchestrator shows (P22)?
- Does `test-audit-deliverable` accept an extension-defined record (P15)?

## Where positions differ

- P3 prerequisite stop: B makes it explicit; A's map assumed it.
- Q2: B prefers conditional `info-gathering` text; A prefers an early insertion.
- Q3: B wants a refusing check; A wants an existing owner or none.

## Rebuttal map-rebuttal, 2026-12-13

Batch `map-rebuttal`, one consultant return, relabelling skipped: slots/map-rebuttal-B.md (seat B, address t67j, session /home/ivan/.pi/agent/sessions/--home-ivan-Work-infra-tamdoma-framework--/2026-12-13T09-04-17-906Z_791560bb-25b4-4d66-9fcc-7c224519062e.jsonl, 2026-12-13T09:2xZ). Each defence by seat letter B.

- R1 defends P11 against Q1a/Q2d: facts are collected before setup and copy; the working integration is required at proof, not at intake; unresolved facts get an owner and invalidate dependent results on change; adds named acceptance cases (variant limit vs quantities added and updated, packed units vs boundary examples, payment terms vs instructions, reversal VAT vs original sale, bill-to vs client entity). Outcome: carried. Q2d dropped (late-only intake recreates the defect).
- R2 defends P12 with an option the merge omitted: attach right after `info-gathering`; selection is final once the anchor completes (admin-select-extensions refuses add and remove after the boundary, checked at `.claude/skills/admin-select-extensions/SKILL.md:57-72`); the go-live decision explicitly requires the selected run's evidence; blueprint text must name the checklist because a manual phase shows nothing on its own. Outcome: carried; A checked the boundary rule and the emdash-cms conditional go-live line at `ecommerce-website.md:1280` as precedent.
- R3 defends P14 against Q3b: `test-audit-deliverable` needs a target skill and grades findings; it does not fit a manual producer, and a report verdict is not a refusal. A blank-cell rule passes a "failed" row or a missing method; compare expected pairs to observed rows. Outcome: carried; Q3b dropped. The choice is procedural sign-off or a hard refusal.
- R4 defends P7 against Q4a as a universal default: client transfer stores bar manual-payment test orders, COD and bank transfer start unpaid, `orderMarkAsPaid` creates nothing; unsupported rows need separate authorized evidence, disable-and-recheck, or stay blocked; operator-run orders still need isolation and cleanup; N8/N9 cannot authorize candidate-store actions. Outcome: carried into the row rules.
- R5 defends P16: a supplied storefront may carry a custom Worker that deployment prep replaces; require a supported runtime or stop before prep. Outcome: carried as one intake field and stop, no deployment change.
- R6 defends P21 against the one-line recheck: each outstanding outcome gets an owner, due trigger and closure evidence in the record; the final handover checks are listed by name. Outcome: carried as row fields and the handover list, not as a phase.
- R7 corrects grounds: #114 reopen evidence is a first supported deployment exposing a duplicate shop domain or broken notification links, not a second client; Q1c is rejected because it leaves #1011's gaps unowned, not because N7 mandated code. Outcome: grounds corrected.
