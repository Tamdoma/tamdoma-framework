# Brief: source-fields

## What
Every Formspark form a framework build emits carries seven hidden named fields, `page_url`, `landing_url`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content`, filled by a small inline script at page load. One library rule in `_shared/libraries/formspark/INDEX.md` defines the fields and the canonical snippet; `forms/formspark` emits it on every form, and `validation/form-integration` refuses a rendered Formspark form without it.

## Why
Leads arrive with no record of which ad or page brought them. UTMs exist only in the visitor's address bar, and on multi-page sites they are gone by the time the visitor reaches the contact page. The team needs the source on every lead.

## Done-criteria
1. A visitor who lands on a page whose URL carries `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` and another parameter (for example `gclid`), then moves to a second page and submits a static Formspark form there, sends `page_url` equal to the second page's full URL, `landing_url` equal to the full landing URL with every parameter, and each `utm_*` field equal to its landing value.
2. In the same tab, a later page view with different UTMs leaves `landing_url` and the `utm_*` fields at the first landing values. A new tab starts from its own first page.
3. A visit whose first page has no parameters sends `landing_url` equal to that first page's URL and empty `utm_*` fields, and the form still submits.
4. With JavaScript disabled, the form submits with `page_url` equal to the page's build-time URL (site URL plus route), never blank.
5. A Botpoison-protected static form, submitted by the Botpoison SDK, sends all seven fields with the values of criterion 1.
6. When session storage cannot be read or written, `landing_url` equals the current page URL and the `utm_*` fields come from it, and the form still submits.
7. `forms/formspark` instructs emission of the library's source-fields wiring on every Formspark form it wires, including offer pages and Botpoison forms, so a build following it cannot emit a Formspark form without the seven fields.
8. `validation/form-integration` defines an always-on static inspection that reports FAIL `SOURCE_FIELDS_MISSING` with file and form when a rendered Formspark form lacks any of the seven named inputs or the fill script.
