# Contact method

## Question

Q5. Where does each satellite contact page get a working contact method (form provider, mailto, or phone from intake)?

### Carries

- K15; seed #409.

## Findings

- Seed #409: none of the 5 built satellite contact pages has a `<form>` or `mailto:`. The #297 fix removed a form that sent nothing and added a no-reply note (`write-satellite-content/subroutines/targeted/page-kind-contact.md:19-22`). (A, inspected 2026-10-26)
- Formspark is wired for main websites (`_shared/libraries/formspark/INDEX.md`, verified against Formspark docs 2026-07-02) and not for satellites. (A)
- Operator, 2026-10-26: "1 - whatever is the case right now." This is ambiguous between the current satellite state (no contact method) and the current main-site state (Formspark form). Clarification asked.

## Taken

Operator, 2026-10-26: "1c" (after clarification: keep what satellite sites do now).

Satellite contact pages keep no form and no email. The contact page kind stays and gets its own designed template like every other kind. The page's line saying it cannot send messages is removed (`write-satellite-content/subroutines/targeted/page-kind-contact.md:19-22` no-reply note). No contact method is a need, so the needs sheet carries nothing for this fork.

Correction, operator, 2026-10-26: "In fact, create a normal form and we'll connect it to the email. Just make sure tom create forms, and that have no action for now, and we'll figure it out on a per build basis."

Binding (replaces the 1c answer above): every satellite contact page carries a real designed form with named fields and no `action` for now. The form endpoint is connected per build later. The no-reply line stays removed. Open: what happens if a site would go live while its form still has no action (asked 2026-10-26).

Operator, 2026-10-26: "1b". A site may go live with its contact form still unconnected. Going live does not check the form's action. Accepted cost: messages sent before the form is connected are lost.
