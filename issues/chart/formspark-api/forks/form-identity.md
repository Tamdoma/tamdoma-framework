# Fork: form identity

## Question
Q1. What makes one Formspark form: the whole site, each offer, each form purpose (contact, quote, ...), or each page? This sets the logical key in formspark.yaml, how many of the 100 workspace slots a client uses, and what a rerun reuses.

## Carries
- provenance Taken (1a | 2a): one formspark.yaml per client, entries keyed by logical form key; pages wire only their exact ready entry; per-offer isolation kept (page-assembly.md:92-104).
- account binding reshaped: operator sets FORMSPARK_WORKSPACE_ID per client; agent halts at the 100-form cap.
- coverage Taken (1a): two-offer rerun creates no duplicates; no-form control makes zero calls.
- spam-protection Taken (1a): each protected form needs one dashboard paste, so form count = paste count.
- Today: one shared site intake ID plus one ID per offer (offer-reservation.md, page-assembly.md:92-108); forms/formspark derives form-key from form_name for the thank-you redirect only (formspark.md:68-75); finalize merges by (action, source) (forms-declaration.md:97).

## Findings
- Merged: slots/form-identity-merged.md (A: slots/form-identity-A.md, B: slots/form-identity-B.md).
- B rebuttal (slots/form-identity-rebuttal-B.md): M2 is today's single-purpose case, not a one-form-per-offer cap; an offer may declare two purposes. Accepted. M7: route-rename cleanup must be settled or explicitly deferred before handoff; asked as Q2.
- A: stale declaration after a route rename is existing finalize behavior (forms-declaration.md:62-64), not caused by the API change.

## Taken
2026-10-08, operator: "1a | 2a |".
- Q1 (1a): one Formspark form per declared purpose within a scope (site, or one offer). Placements, pages and variants of one purpose reuse its ID. An offer may declare several purposes; offers never share an entry. Only purposes the build actually renders get forms. Explicit persisted keys (e.g. `site/contact`, `offer/<slug>/lead`) chosen once in prep and saved in formspark.yaml; name or route edits never create a new form. Leaf must align forms-config/validator matching to route + action and check the selected entry (forms-config.md:68-71, form-integration.md:70-76).
- Q2 (2a): stale forms.yaml line after a route rename is existing finalize behavior; off route.

## Amendment: form purpose source
2026-10-09, operator (verbatim): "One thing I forgot to add that inside of the info gathering process which would not be coupled in any way to the form building, but there will be the main goals and the metrics that already exist on the website, so check it. After you check it, this is how many forms in general we will need. o I just want to make sure that the main agent will be aware of that and then it will be actually handing it off to the subroutine properly. So the goals will be written in the info gathering phase or inside of the business shared business folders, right? Information, and then this is the how many forms will need to be used."
Recorded with B final-shape check (slots/form-source-final-check-B.md):
- Build prep reads `/.spec/shared/business/goals/conversion.md` (written in info gathering, free text, also the analytics goal source). It reads the whole file, not only CTA headings, and lists the purposes that are real website forms. Outbound booking tools (Calendly, Tebra, EMR), PDFs and phone CTAs are not forms. The analytics keyword table is not reused for this.
- Prep checks that list against the forms the build actually renders. Only confirmed Formspark purposes are created. An unclear purpose halts before any form is created. A rendered form with no listed purpose halts.
- Offers: shared goals give intent only. Each offer picks its purposes from its own campaign brief, copy and field mapping; keys stay `offer/<slug>/<purpose>`.
- The chosen keys are handed by the main agent to provisioning, then to page assembly and forms/formspark.
- A lead notification address in conversion.md feeds the form settings fork only when explicitly stated; never taken from a field list or "from" address.

## Amendment 2026-10-10: form names
Operator (verbatim): "we need to create a naming convention for these forms ... Make that an elegant change that the agent always picks up. Client - Where - What" (example "Above N Beyond Office Cleaning - Website - Lead Form"), then "6 - yes".
- The provisioning input carries three required parts per form: client (business name from /.spec/shared/business/business/), where (`Website` for site scope, the offer's name from its campaign brief for offer scope), what (purpose label, e.g. Lead Form). The integration builds `<client> - <where> - <what>` and refuses an empty part or a name over 128 chars before any POST. The agent never writes the name string.
- The name is set at creation only. It is not part of drift checks, and a name change never creates a form. Proof fixtures keep akrogon-proof names.
