# Retention notice

## Question
Q1: How does a lead email from an upload form tell its reader that attached files are deleted after 30 days, now that `_email.template.footer` cannot carry text?

### Carries
- [storage and abuse](storage-abuse.md) Taken Q2, 2a (2026-10-15): "Every notification email from an upload form carries a footer, via the Formspark control field `_email.template.footer`, saying attachments are deleted after 30 days." and "The retention days, the lifecycle rule, the download check and the footer text read one framework constant." The first line is not deliverable as written.
- [storage and abuse](storage-abuse.md) Findings: the footer proof failed on 2026-10-15 (custom text absent, Formspark's standard footer shown), and the Formspark notification-email docs say the footer field is a show/hide switch.
- [declaration](declaration.md) Taken Q1, 1a: one optional `file_upload_field` per form, links joined with spaces in one named hidden input, `named-inputs` exception for one unnamed `input[type=file]`, field names must not start with `_` or collide with other inputs including source fields.
- [botpoison csp](botpoison-csp.md) Findings: the P5 email shows the named hidden input `drawing_links` as its own row with the link as its value (operator screenshot 2026-10-15).
- Formspark submissions to retained fixture `DflCxYxDi` under the deploy-shape proof grant: 3 of 4 allowed are used.
- Leaf drafts that carry the footer today: upload-form-declaration (brief What, done-criterion 3, design), upload-kit settings (`retentionDays`).

## Findings
- better-than-training · Formspark notification-email docs, read 2026-10-15 (https://documentation.formspark.io/customization/notification-email.html): `_email.template.title` "You can change the title of the notification email template", `false` removes it. `_email.template.footer` "Set it to `false` to remove the footer and Formspark logo". `_email.subject` sets the subject. Custom templates exist, with plan and per-form scope not stated.
- repo: no form emits any `_email.*` field today. `_shared/libraries/formspark/INDEX.md:89-92` only lists them (grep of `.claude/skills`, 2026-10-15).
- Peer views: [B](../slots/retention-notice-B.md) recommended a static named hidden notice field, already proven by the P5 `drawing_links` row. [C](../slots/retention-notice-C.md) recommended `_email.template.title`, with no new name and no fixed text stored on every lead. Merged in [slots/retention-notice-merged.md](../slots/retention-notice-merged.md). B's rebuttal: a form may already carry a title, so the rule needs one title input and a uniqueness check. Checked, none does today. C: no rebuttal.
- T1 title submission 2026-10-15, 20:30 UTC (22:30 local), seat A, approved by the operator's "1a |" to a round stating one more test send to `DflCxYxDi`, the last of the 4 the deploy-shape proof grant allows. The S5 probe page, copied, with the footer input replaced by `<input type="hidden" name="_email.template.title" value="New submission. Attached files are deleted after 30 days.">`, served on a local Bun server, Playwright 1.63.0 headless Chromium. `_redirect` and `_error` rewritten to the local origin, Botpoison challenge and session 200, Formspark 302 to `/thanks/`, zero CSP violations. Server stopped and page copy removed. A first attempt timed out loading the page before any submission. Email read-back 2026-10-15, operator screenshot of the notification: the heading reads "New submission. Attached files are deleted after 30 days.", the next line "Form: akrogon-proof-20261010-4" still names the form, then the name, message and empty drawing_links rows and Formspark's standard footer. Passed.

## Taken
Operator 2026-10-15: "1a |"

Q1, 1a: the retention notice is the email heading, set by `_email.template.title`. It's one hidden setting, it puts no fixed text into every lead's stored data, and it adds no name to the form's inputs. Binding:
- `forms/formspark` emits one hidden `_email.template.title` input only on a form that declares `file_upload_field`. Its text is built from `retentionDays` in `kit/upload-settings.json`, for example "New submission. Attached files are deleted after 30 days."
- An upload form carries exactly one `_email.template.title` input, the framework's. form-integration fails a second one, and fails the input on a form without `file_upload_field`. (B rebuttal)
- No browser-script change. `_email.template.footer` is not emitted, and `formspark/INDEX.md` notes that it is a show/hide switch.
- Required probe: the T1 submission above, with the operator's email read-back.
- Foreclosed: a named notice field, the subject, a custom Formspark template, notice text in the links value, text in `_email.template.footer`.
