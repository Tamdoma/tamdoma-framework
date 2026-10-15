# Retention notice: merged views (A, B, C)

Sources: slots/retention-notice-B.md, slots/retention-notice-C.md, A's own reading of the Formspark notification-email docs (read 2026-10-15) and the P5 screenshot.

## Options
- Title: one static hidden `_email.template.title` input on upload forms only, text built from `retentionDays`, no browser-script change, no new name in the form's namespace, form-integration requires it only when `file_upload_field` is declared. Replaces the default "New submission" heading on every email from that form. Documented, never rendered in a probe: needs the last grant submission plus an operator screenshot. Recommended (A,C).
- Notice field: one static named hidden input, `attachment_retention_notice`, on upload forms only, a reserved framework name with collision checks, no browser-script change. Shows as its own row in the email, the same mechanism P5 proved with `drawing_links`, so no new submission is needed. Also lands in the dashboard, exports and later integrations on every lead, labeled with the raw field name. Recommended (B).
- Subject: `_email.subject` replaces the default subject, which owners filter and search by. Not recommended (B,C).
- Custom template per form: external template state, write scope and a re-render when retention changes. Rejected (B,C).
- Excluded: notice text appended to the links value (breaks the locked space-joined links), a retry of `_email.template.footer` text, a page-only notice. (B,C)

## A's view
Title. Both leading options are one static hidden input with no script change. Title adds no reserved name and no fake data to every lead. The notice field reaches handoff without another live test. The tie-breaker is that the notice field leaves a row of fixed text in every lead's stored data forever, while the title costs one test email now.

## Rebuttal request
Disagreements only, on this merged note. Write "No rebuttal." if none.
- slot B: issues/chart/form-uploads/slots/retention-notice-rebuttal-B.md
- slot C: issues/chart/form-uploads/slots/retention-notice-rebuttal-C.md
