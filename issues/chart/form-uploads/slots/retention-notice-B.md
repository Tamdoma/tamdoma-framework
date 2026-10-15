# Slot B: retention notice

Recommend an ordinary hidden text field beside the attachment-links field. It uses the email-row behavior already observed, needs no upload-script change and leaves the successful links untouched.

## O1 — Ordinary hidden notice field (recommended)

- **Declaration rules:** keep `file_upload_field` as the only per-form setting. Its presence also requires one framework-owned input named `attachment_retention_notice`. Reserve that name on upload forms and reject a collision with any existing input, including the declared links field. No new forms.yaml option is needed. This follows the existing collision rule in `forks/declaration.md:25-29`.
- **Markup:** replace the attempted footer control with `<input type="hidden" name="attachment_retention_notice" value="Attached files are deleted after 30 days.">`. Generate the days from the existing retention constant and the text in the form's language. Emit it on every upload form, including submissions with no selected file. This meets the “every notification” requirement without conditional state.
- **Browser script:** unchanged. It continues managing only the links and upload status. Partial failures keep successful URLs as settled. The notice remains in the ordinary URL-encoded form body.
- **Form-integration:** require exactly one notice input with the expected text/days on upload forms, reject collisions and missing/stale notices, and verify it appears in the submitted body alongside the successful links. Plain forms stay unchanged. The existing source-fields rule already requires framework-owned hidden fields (`.claude/skills/_shared/libraries/formspark/INDEX.md:97-106`).
- **Later cost:** one extra submission field appears in emails, exports and downstream mappings. A future custom email template would have to render it explicitly. It is a body row, not a footer.
- **Proof:** the underlying behavior is already proven. P5's email shows ordinary submitted text (`name`, `message`) and the hidden `drawing_links` field as email content (`forks/botpoison-csp.md:27`, operator screenshot, 2026-10-15). The exact new notice has not been observed, but no new Formspark feature is assumed. A local submitted-body test proves our new wiring. Use the remaining live submission only if the acceptance requires read-back of this exact sentence.

## O2 — Put the notice in `_email.template.title`

- **Declaration rules:** require the control for upload forms, without a new per-form setting. Define whether an existing title is retained with the notice appended or replaced, and forbid duplicate title controls.
- **Markup:** emit the title with the retention sentence derived from the constant. **Browser script:** unchanged. **Form-integration:** require one title control and the generated notice, including preservation of an existing title if that is the chosen rule.
- **Later cost:** replaces or lengthens the email heading and competes with site-specific titles. Formspark says title controls affect its default template, so moving to a custom template requires revisiting the notice.
- **Proof:** documented, not demonstrated by the recorded probes. Formspark documents custom text in `_email.template.title`, but the failed footer probe proves nothing about title rendering. This option needs the remaining live submission plus email read-back. Source: [notification-email documentation](https://documentation.formspark.io/customization/notification-email.html), read 2026-10-15, Template title and Template footer sections.

## O3 — Add the notice to `_email.subject`

- **Declaration rules:** require one composed subject for upload forms, retaining any existing subject. **Markup:** emit that subject plus the retention sentence. **Browser script:** unchanged. **Form-integration:** check composition, uniqueness and the days value.
- **Later cost:** makes the subject longer and can affect inbox rules or obscure the useful lead title. It does not place the notice beside the links in the message body. Those are reasons to prefer O1, not claims about a tested mail client.
- **Proof:** custom subjects are documented on the same [notification-email page](https://documentation.formspark.io/customization/notification-email.html). No recorded 2026-10-15 probe verifies this notice in a subject. Needs the remaining live submission and email read-back.

## O4 — Configure a custom notification template

- **Declaration rules:** add a per-form provisioning requirement that the configured template includes the generated retention notice. **Markup/browser:** attachment markup and script can remain unchanged if the template embeds the sentence. **Form-integration:** must verify external template configuration as well as the submitted links, introducing another source to inspect.
- **Later cost:** template provisioning, updates when the retention constant changes, and preservation of other submitted fields. It adds an external configuration owner for a single sentence.
- **Proof:** custom templates are documented via the visual editor and API on the [notification-email page](https://documentation.formspark.io/customization/notification-email.html). None of the recorded probes verifies this route. It needs template setup authorization as well as a live submission/read-back. The remaining submission grant alone does not authorize template mutation.

## Excluded shortcuts

Do not append prose to the attachment-links value. That would change the locked space-separated URL contract (`forks/declaration.md:29`) and make the browser's partial-success handling own notice text too. Do not rely on a visible page notice alone: it does not prove the email reader receives it. Do not retry custom text in `_email.template.footer`: the failed email read-back is recorded at `forks/storage-abuse.md:31`, and Formspark documents that control as a hide switch, not a text slot.

All repository evidence above is under `issues/chart/form-uploads/` unless an absolute skill path is given, read 2026-10-15. Probe observations are recorded operator evidence. Documentation is better-than-training primary evidence. The implementation changes and future costs are engineering judgments. No live submission was made for this review.
