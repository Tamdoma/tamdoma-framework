# Retention notice, slot C view

Evidence base: Formspark notification-email docs (https://documentation.formspark.io/customization/notification-email.html, read 2026-10-15) and the recorded 2026-10-15 probes in `forks/storage-abuse.md` and `forks/botpoison-csp.md` Findings. The framework emits no `_email.*` field today (`.claude/skills/_shared/libraries/formspark/INDEX.md:89-92` only catalogues them), so every option below starts from a free slot. 1 of the grant's 4 submissions to fixture `DflCxYxDi` remains.

## Options

O1. `_email.template.title` carries the notice.
- Docs: "You can change the title of the notification email template" with a hidden input of that name; `false` removes it. The footer field by contrast is switch-only: "Set it to `false` to remove the footer and Formspark logo", and guests keep a short footer whatever it says.
- Changes: declaration rules none (a control field, like `_redirect`). Markup: one hidden input `_email.template.title` emitted by `forms/formspark` only when the form declares `file_upload_field`, its text built from the settings `retentionDays`, so the one-constant rule survives. Browser script: none. form-integration: expect this control field paired with a declared upload field, and only then.
- Could break later: the title replaces the default template heading for every submission from that form, including ones with no files. Keep the form's identity in the string (the emitter knows the entry name), for example "New quote request. Attached files are deleted after 30 days, save them now." If Formspark changes what the title does, the notice silently moves or vanishes; nothing else breaks.
- Proof status: mechanism documented, rendering unproven. No recorded probe set a title. Needs 1 live submission with screenshot read-back, which also shows what default heading was replaced.

O2. `_email.subject` carries the notice.
- Docs: a hidden input `_email.subject` changes the notification subject.
- Changes: same shape as O1 (one control input, no script, one pairing rule). The notice is visible in the inbox list before opening.
- Could break later: it replaces the whole default subject, which is what owners filter and search by. Composing a good subject needs the form name in it, and a long notice crowds out the useful part on mobile. Worse blast radius than O1 for the same part count.
- Proof status: mechanism documented and the effect (subject line) is not in doubt. No new submission strictly needed, but the composed wording would still want one visual check.

O3. A second named hidden input carries the notice as its value, for example `name="attachment_retention"`, value "Attached files are deleted after 30 days, save them now."
- Evidence: the P5 email shows the named hidden input `drawing_links` as its own row with the link as its value (`forks/botpoison-csp.md` Findings, operator screenshot). A second named hidden input renders the same way.
- Changes: declaration rules gain a reserved framework field name that a form's own inputs must not collide with, on top of the existing no-`_`, no-collision rules. Markup: one more hidden input beside the link field. Browser script: none if the value is static; if the script fills it only when a link succeeded, the script gains state to set and clear it alongside the links through mixed results and file removal. form-integration: whitelist and require the pairing, like the link field.
- Could break later: the notice becomes fake submission data forever. It lands in the Formspark dashboard, exports and any later integration as a junk field on every lead. The row label in the email is the raw field name (`drawing_links` was shown as-is), so it reads worse than O1's heading. The dynamic variant adds an unproven question: whether an empty-value row is omitted from the email.
- Proof status: static variant needs no new submission; the row-rendering mechanism is exactly what P5 proved. Dynamic variant needs the 1 remaining submission spent on a no-file submit to prove the empty row is omitted.

O4. Append the notice to the link field's value.
- Changes: script only; no new field. Breaks the value's shape: the field stops being only space-joined links, so copy-paste and any later parsing of that field (exports, webhooks) ingest notice text as a bogus token, and auto-linking in the email gets fragile. Rejected on merits. Proof status: rendering already proven by P5, no submission needed.

O5. A Formspark custom email template per upload form, set through the editor or API.
- Docs: custom templates exist and "a custom template is sent exactly as you designed it, with no footer for anyone" (same docs page). The fork Findings record that plan and per-form scope are not stated.
- Changes: declaration and forms-provision gain template state held in Formspark, outside the repo; the receipt must record it; provision needs API write scope on the run. The notice text then lives per form in Formspark, so the one-constant rule needs a re-render pass across live forms whenever retention changes, and a recreated form silently loses the notice. Most moving parts by a wide margin.
- Proof status: unproven and expensive. Template creation plus at least one submission to read back, and the template write itself sits outside the current submission grant. Rejected.

O6. No email notice; tell people elsewhere (text under the picker, the thank-you page, or the expired-download response).
- These reach the sender, who already has the files, or reach the owner only after a link has died. The person who must act inside 30 days is the email reader. Fails the question as the sole measure. The expired-download response body naming the 30 days is a free adjunct inside upload-kit, but it explains a loss, it does not prevent one. No Formspark behavior relied on, no submission needed.

## Recommendation

O1, `_email.template.title`. It is the fewest moving parts that still puts the notice in every notification email: one static hidden input, no browser-script change, no new field name in the declaration namespace, no fake submission data, and the retention days still read the one settings constant at emit time. Taken amendment needed: storage-abuse Q2's footer line becomes the title line, the L3 draft (brief What, done-criterion 3) swaps `_email.template.footer` for `_email.template.title`, and the INDEX control-fields entry gains one note that the footer field is a show/hide switch, so this misread does not recur.

Spend the last grant submission on it: one submission to `DflCxYxDi` from a form carrying `_email.template.title` with the retention text, operator screenshot read-back. Pass means the notice renders as the email heading with the form still identifiable. That single proof covers the only documented-but-unseen behavior O1 relies on, and no other option needs the submission more.
