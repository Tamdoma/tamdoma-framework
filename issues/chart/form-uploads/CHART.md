# Chart: form-uploads

## Destination
A declared drawing field produces a working R2 upload whose links reach the real Formspark submission with bounded storage exposure, forms without it unchanged. Botpoison loads, submits and redirects under the generated CSP on every static site.

Route: lifecycle (debate no)

## Forks taken
- [botpoison csp](forks/botpoison-csp.md): floating unpkg SDK, connect-src adds api.botpoison.com, form-action 'self' with the fill script rewriting `_redirect` and `_error` to the current origin, checker learns both (#246)
- [deploy shape](forks/deploy-shape.md): upload handler inside the site Worker as a deploy capability, only for sites declaring a file field, exact upload paths Worker-first, plain sites unchanged
- [declaration](forks/declaration.md): one optional `file_upload_field` per form, carried from forms-provision to forms.yaml, framework-wide limits, always optional, and deploy prep records a generated `worker.uploads` bucket name
- [storage and abuse](forks/storage-abuse.md): random links without the file name, 30-day lifecycle rule with a download date check and an email footer notice, no deletion code, rate limit bindings with no bot check or secret, prototype type and size checks as shared constants
- [review composition](forks/review-composition.md): no uploads during Lens review, review config unchanged for every site, a pre-DNS upload probe on workers.dev at go-live, and two kit files (Worker and settings) copied into the site repo and byte-checked with `UPLOAD_KIT_MISMATCH`
- [upload scope](forks/emdash-scope.md): uploads on static create-mode sites only, `UPLOAD_SCOPE_UNSUPPORTED` for EmDash, offer-declared uploads and conversion at deploy, plain offers may join an upload hub with the kit check, EmDash later uses the same private bucket (never the media library) after EmDash forms exist
- [retention notice](forks/retention-notice.md): the 30-day notice is the email heading via `_email.template.title` on upload forms, one per form, since the footer field takes no text

## Open forks
None.

## Fog
None.

## Off route
- Satellite contact forms (send nowhere by lock, issues/closed/publisher-identity-contact/contact-page/design.md:8).

## Territory map
See browser-core-path/slots/map-merged.md and map-rebuttal-B.md.

Handed off 2026-10-15
