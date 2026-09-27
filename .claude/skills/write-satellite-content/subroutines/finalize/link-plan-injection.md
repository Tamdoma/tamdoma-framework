# Link Plan Injection

## Purpose

Materialize the singular planned `client_link` for one page. Injection is script-backed: `assemble-page.ts` runs it, never the session.

## Procedure

1. If `position` is `footer`, assembly appends the footer link line to the body.
2. If `position` is `body`, assembly counts `[[BODY_LINK_HOST]]` sentinels in the session body.
3. More than one sentinel is the finding `multiple_body_link_hosts`; the session removes the extras and reruns.
4. No sentinel surfaces as the `links` finding `no_natural_host`; the session rewrites a paragraph to host the anchor or records a refusal for that anchor and target in the evidence draft, and assembly then omits the link.
5. A sentinel replaced by the planned Markdown anchor is the only success path; the session's anchor judgment of the final body decides topical fit, not a probe call.

## Constraint

Never patch a new sentence into generated prose to host the anchor.
