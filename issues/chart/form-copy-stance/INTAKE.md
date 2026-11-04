# Intake: form-copy-stance

## Scope

Destination: framework. Satellite contact and thank-you pages tell readers the form sends, stores and delivers nothing, because the brief hands writers a reader-irrelevant implementation fact (#549, after #440); template form notes repeat it.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#549
- Operator: door pane t3k (herdr-app session infra), 2026-11-04T11:59Z

## Source: Tamdoma/tamdoma-framework#549

# Satellite contact and thank-you pages tell readers the form sends, stores and delivers nothing ("Zero messages sent or stored", "Read the thank-you literally") after #440; template form notes repeat it

Source: Tamdoma/tamdoma-framework#549
URL: https://github.com/Tamdoma/tamdoma-framework/issues/549

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On network ayang-pbn-2026-q4 (renderer 1.14.0, 10 sites), every contact page and 8 of 10 thank-you pages tell readers that the form does nothing. The operator rejected this before deploy because it reads as a broken site. Examples:

- site-5 `/schedule-online`: heading "Zero messages sent or stored", then "The form does not deliver messages. Nothing you type into it is sent or stored, and no reply will come from it." The meta description says "This page sends nothing and stores nothing, and no reply will come from it."
- site-10 `/schedule-a-consultation/thank-you`: heading "Read the thank-you literally", then "They do not show that a message left your browser or that anyone kept a copy. If you expected a message to be delivered, a thank-you screen is not evidence that one was."
- site-1 thank-you: "Nothing you typed was sent anywhere, so expect no reply."
- site-8 `/consultation-process`: "There is no form to fill in and no message to send". The page renders a form.

The same stance appears in text the design lane wrote into the site-design templates. Nine of ten `templates/contact.html` carry a note such as "This form sends nothing and stores nothing." Site-5 adds a list item, "No reply will come from this site." Three `templates/thank_you.html` carry "Nothing sent, nothing stored" or "Nothing was sent or stored. Your questions stay with you."

18 of 20 contact and thank-you meta descriptions carried the same wording. content-verify, network-rendered-review and network-review-verify all passed these pages.

## Location

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:967` writes `contact_form_fact: 'The page renders a contact form whose messages are not delivered.'` into every contact brief.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md` lists `contact_form_fact` as an input to splice and states the fact twice.
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-thank_you.md` Validation: "The confirmation claims no delivery, receipt, or reading".
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md:47` `SITE_PACKAGE_CONTACT_FORM` ("no action attribute").

Blueprint `satellite-network-v2`, phases content-writing, network-homepage-design and the rendered review. Framework release 8e87f3ad9b7ebaea7f81d44e797eda0889e08967.

## Reproduction

1. Run `satellite-network-v2` through network-build.
2. Open any site's contact page and thank-you page, or grep `07-build/dist` for "sends nothing", "sent or stored" or "no reply".

Seen on all 10 sites of one network.

## Expected behavior

Contact and thank-you copy, meta descriptions and template text say nothing about whether a message is sent, delivered, stored or answered. They do not claim delivery (#297) and do not claim the page has no form (#440). They also do not volunteer that the form is inert.

## Urgency

This blocks approval. Each site looks broken to a visitor, and the same "nothing is sent" idea repeated across a network is a shared footprint.

Workaround used, and it worked:
- Content: a content-review dispatch on `write-review-copy` covered all 20 contact and thank-you pages. Its objective was to remove every sentence, clause, heading and meta description about sending, storing, delivery, replies, "no form" or what a thank-you screen proves. It forbade claiming the opposite and kept every link. Then two content-verify repair rounds fixed the thank-you openings, which had converged on one shape. Verify passed, and the network rebuilt with `comparison=pass`.
- Design: the operator hand-edited the form notes out of `templates/contact.html` on sites 1, 3, 4, 5, 6, 7, 8, 9 and 10, and out of `templates/thank_you.html` on sites 3, 8 and 9.

## Suspected cause

The fix for #440 hands the writer a reader-irrelevant implementation fact as a page input. `prepare-briefs.ts` puts "messages are not delivered" into every contact brief as `contact_form_fact`. `page-kind-contact.md` then lists it under "Inputs to splice", so writers splice it into the copy and the meta description. The thank_you validation line "claims no delivery" points writers at the same topic, and they answer it by stating non-delivery outright.

Contributing condition: no rule in the writer, design or review lanes forbids telling readers the form is inert. The design lane gets only "no action attribute", and its workers add the same disclaimer to the templates on their own. The rendered-review checks did not flag it.

Whose view: both. The operator reported the copy. The agent traced it to the brief field and the page-kind instructions.

Files read: `prepare-briefs.ts` (around line 967), `page-kind-contact.md`, `page-kind-thank_you.md`, `site-design.md` (`SITE_PACKAGE_CONTACT_FORM`, contact_profile), the 20 contact and thank-you bodies and pages, 10 contact templates and 10 thank_you templates, and the built dist HTML.

Not inspected: the rendered-review P1 rule text, and why the design workers add the note. No design instruction containing "sends nothing" was found.

Related reports:
- Tamdoma/tamdoma-framework#297 (closed): copy claimed the message was received. This is the reverse.
- #440 (closed): copy said the page has no form. Its fix introduced `contact_form_fact`.
- None found covering readers being told the form is inert. Searched repo Tamdoma/tamdoma-framework, state all, limit 8, with the queries "contact_form_fact", "not delivered", "sends nothing" and "thank-you disclaimer", plus the filing account's reports since 2026-11-02.

## Source: operator door pane t3k 2026-11-04T11:59Z

I just pulled the latest issues. We're gonna do autopilot mode with auto signposts. Use slot b (codex) and slot c (claude code fable 5.1 high reasoning) consultants. This is the new herdr-app that I'm going to be updating. Please look at the herdr-app issue, and also Read ~/.config/herdr-app/AGENTS.md. We'll be moving to this architecture soon, but not right now.

Operator answers in the same pane, 2026-11-04: pane mode "Chart door (Recommended)"; handed work "All 19 seeds" (framework issues/seeds #506-#550).

## Agent findings

none yet
