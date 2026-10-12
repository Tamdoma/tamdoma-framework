# What the hidden fields capture

## Question
Q1. Should the field hold only the URL of the page the form is on, or also the first page the visitor landed on?
- 1a two fields: `page_url` (full current URL) and `landing_url` (first URL opened in this tab, all parameters, kept in sessionStorage until the tab closes)
- 1b one field `page_url`, no browser storage
- 1c like 1a but landing URL kept in localStorage for weeks

Q2. Should the UTMs also get their own fields, or stay inside the URL?
- 2a URL fields only
- 2b also `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`

### Carries
None. Single slot.

## Findings
- practitioner · Conversion System, https://conversionsystem.com/blog/session-storage-first-touch-persistence and Form Attribution README https://cdn.jsdelivr.net/npm/form-attribution@2.5.1/README.md, read 2026-10-11: attribution drops when no hidden field exists, when it is filled after submit, or when the visitor converts on a second page. Both persist the landing URL client-side and write separate `utm_*` fields beside it.
- better-than-training · INDEX.md `named-inputs`: `_`-prefixed fields are hidden from dashboard and emails, so names carry no underscore.
- better-than-training · write-policy.ts:39 allows inline scripts.
- Challenge recorded: a strict CNIL reading puts sessionStorage under consent too. Door position: functional, sent only on the visitor's own submit, never read by a third party, cleared on tab close.

## Taken
Operator 2026-10-11: "1a, 2b"

Binding:
- Fields `page_url` (full `location.href` of the form page) and `landing_url` (first URL opened in the tab, all parameters, stored in sessionStorage, first write wins, never overwritten by later pages).
- Fields `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, filled from `landing_url`'s query.
- No field name starts with `_`. `_append=false` stays.
- Values are filled at page load, never on submit, so Botpoison SDK submission and slow devices carry them.
- Without JavaScript, `page_url` falls back to the build-time page URL (site_url + route), never blank. Other fields stay empty without JS.
- A visit with no parameters still records `landing_url` as that first URL.
Foreclosed: 1b (loses UTMs on contact-page conversions), 1c (long-lived storage needing consent), 2a (CRM sorting needs separate fields).
