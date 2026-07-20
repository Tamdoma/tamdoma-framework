# Link Plan Injection

## Purpose

Materialize the singular planned `client_link` for one page.

## Procedure

1. If `position` is `footer`, place the link in the template footer.
2. If `position` is `body`, count `[[BODY_LINK_HOST]]` sentinels.
3. Halt with `MULTIPLE_BODY_LINK_HOSTS_EMITTED` when more than one sentinel exists.
4. If no sentinel exists, record a refusal with the planned anchor and reason.
5. When anchor probing is enabled, run the deterministic YES/NO probe and refuse on topical mismatch.
6. Replace the sentinel with the planned Markdown anchor only after probe success.

## Constraint

Never patch a new sentence into generated prose to host the anchor.
