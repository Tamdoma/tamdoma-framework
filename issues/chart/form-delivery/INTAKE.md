# Intake: form-delivery

## Scope

Every contact or lead form the framework ships (satellite and website lanes) delivers a submission in production: it has a real endpoint and method, the shipped CSP allows what the form contacts, the body uses the form service's accepted encoding, and a submit is exercised before handoff whatever route added or changed the form.

Grouped by A on 2026-11-12 from the 30 reports pulled that day, after the consultants' signposts notes (issues/chart/form-delivery/slots/signposts-{B,C,D}.md); one of eleven charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#581
- GitHub: Tamdoma/tamdoma-framework#587
- GitHub: Tamdoma/tamdoma-framework#609
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#581

# Satellite contact forms cannot be connected to Formspark: the renderer emits no action and SITE_PACKAGE_CONTACT_FORM rejects one, so live sites ship forms that submit nowhere

Source: Tamdoma/tamdoma-framework#581
URL: https://github.com/Tamdoma/tamdoma-framework/issues/581

Origin repo: MDConsultingNY/soris-pain-vascular-institute

Unverified intake.

## Observation

Network `soris-tinley-park-2026-q4` (blueprint `satellite-network-v2`, renderer 1.16.0) is live on 10 domains. The operator submitted the contact form on https://tinleyparkveinguide.com/contact and it did not send. All 10 built contact pages emit a form with no `action`, for example site-1:

```html
<form class="reply-form" method="post">
```

On site-2 the form also has no `method`. Every site has a `/contact/thank-you` page, but nothing posts or redirects to it. The operator has one Formspark form id per site ready and asked for them to be connected.

Adding the endpoint to the site package is refused. After `templates/contact.html` was edited to `action="https://submit-form.com/<id>"` with hidden `_redirect` and `_append` inputs, `bun .claude/skills/_shared/scripts/check-site-design.ts <site_root>` returned:

```
SITE_PACKAGE_EXTERNAL: templates/contact.html: https://submit-form.com/YFL67jRNv
SITE_PACKAGE_CONTACT_FORM: templates/contact.html: form must have no action attribute
SITE_PACKAGE_CONTACT_FORM: templates/contact.html: unexpected field _redirect
SITE_PACKAGE_CONTACT_FORM: templates/contact.html: unexpected field _append
```

No satellite config key, ledger field or phase input carries a form id. `satellite-network-config.json` has no forms or contact block, and nothing under `dev-render-satellite/scripts/` reads one.

## Location

- `.claude/skills/_shared/libraries/site-design.ts:531-532` (no `action` allowed on the contact form) and `:92` (`action` counted as an external attribute).
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts:326-338`. A comment says "The renderer emits the form action as <contact url>/thank-you", but the built pages carry no action at all.
- Blueprint `satellite-network-v2`, network-build and network-deploy.

## Reproduction

1. Build and deploy any `satellite-network-v2` network on renderer 1.16.0.
2. Open a site's contact page and submit the form.

Seen on 10 of 10 sites.

## Expected behavior

The operator can give each satellite site a Formspark form id. The renderer then emits `action="https://submit-form.com/<id>"`, `method="post"` and an absolute `_redirect` to that site's thank-you page, following `_shared/libraries/formspark/INDEX.md` (`endpoint-shape`, `static-post`, `control-fields`).

## Urgency

Every live satellite contact form takes input and delivers nothing, which reads as a broken site. There is no framework workaround, because the package check refuses the endpoint and a hand-patched `dist` no longer matches its build record's `dist_tree_hash`, which deploy checks.

## Suspected cause

Agent view. The satellite lane deliberately ships an unconnected form. Upstream `issues/closed/form-copy-stance/form-topic-silence/design.md` lists in its exclusions "no endpoint or delivery work (the unconnected-form contract stays)". The per-site Formspark option was analysed in `issues/closed/publisher-identity-contact/chart/slots/contact-route-C.md` (O1, form id on the site entry in `satellite-network-config.json`) and is not in the current renderer or schema. The `site-dist.ts` comment about a thank-you action is stale against the current output.
Files read: `_shared/libraries/site-design.ts`, `dev-render-satellite/scripts/site-dist.ts`, `site-package-render.ts` (grep), `_shared/libraries/formspark/INDEX.md`, the built `07-build/dist/contact/index.html` of all 10 sites, the network config keys. These are consumer copies installed by the snapshot updater, not the destination source. The two upstream design files were read from the GitHub repo.
Not inspected: whether a newer release than this snapshot (framework update 14a27eb08, 2026-11-06) adds form wiring.
Related reports: Tamdoma/tamdoma-framework#83 (closed: no contact page or form path for satellites, merged with contact pages only), #297 (closed: form sent nothing, copy claimed delivery), #549 (closed: copy said the form does nothing, fixed by form-topic-silence), #474 (closed: copy named Formspark). None asks for delivery. Searched Tamdoma/tamdoma-framework, all states: "contact form action" (limit 8), "formspark satellite" (limit 8), open issues "form" (limit 20). Also checked the filing account's reports since 2026-11-07.

## Source: Tamdoma/tamdoma-framework#587

# Formspark forms added through targeted apply-change shipped dead: CSP never granted the Botpoison and submit-form.com fetches, and the AJAX body was raw FormData

Source: Tamdoma/tamdoma-framework#587
URL: https://github.com/Tamdoma/tamdoma-framework/issues/587

Origin repo: Tamdoma/yale-pest-control

Unverified intake.

## Observation

The client reported that the lead forms on the production site (www.yalepest.com) "don't work". Both forms (homepage hero `HeroForm.astro` and `/contact/`) show "Something went wrong. Please try again or call us." on submit, and no lead is sent.

Confirmed in headless Chromium against the local build with the production CSP applied:

- The live `Content-Security-Policy` header has `connect-src 'self' https://www.google-analytics.com https://www.clarity.ms https://lens.tamdoma.ai https://*.workers.dev`. It does not include `https://api.botpoison.com` or `https://submit-form.com`.
- On submit, the form script calls `botpoison.challenge()` first. The browser refuses it: `Connecting to 'https://api.botpoison.com/challenge' violates the following Content Security Policy directive: "connect-src ..."`. The script's `catch` shows the error line. Zero requests reach `submit-form.com`.
- With `https://api.botpoison.com https://submit-form.com` added to `connect-src`, the same run succeeds: the challenge resolves and one POST reaches `submit-form.com` (intercepted, not delivered).

A second defect sits behind the first. Both forms send `fetch(form.action, { headers: { Accept: 'application/json' }, body: new FormData(form) })`. That is a raw `FormData` body (multipart). The framework's own `_shared/libraries/formspark/INDEX.md` rule `no-raw-formdata` says Formspark silently discards multipart AJAX bodies: it returns HTTP 200 with `formspark-status: empty` and records no submission. So once the CSP was fixed, the forms would have shown "Thanks" and still lost every lead.

The forms have most likely never delivered a lead since they were wired:

| Date | Commit / artifact | What happened |
|---|---|---|
| 2026-04-01 | `6f1af9cdd` | Site built with a `public/_headers` CSP. No `csp-policy.json` and no `deliverables/development/forms/forms.yaml` exist, so `write-policy.ts` never authored it. |
| 2026-04-01 | `20e2279f2`, `1979cb76b`, `7ca450c9f` | `_headers` hand-edited three times to add Lens origins. |
| 2026-07-14 | handoffs `wire-hero-form`, `wire-contact-form` (dev-build-astro, `targeted/apply-change`) | Orchestrator objectives pinned "progressive-enhancement AJAX ... POSTs the FormData to the form's action with header Accept: application/json via fetch". `connect-src` already blocked `submit-form.com` at this point. |
| 2026-07-14 | handoff `formspark-final-audit` (test-audit-deliverable) | Read-only static audit of action URL, fields, honeypot and AJAX handling. Passed. It checked neither CSP nor the body encoding. |
| 2026-07-21 | `d5fc45b40` | Botpoison added to both forms via `src/lib/botpoison.ts` (hardcoded public key, no `data-botpoison-public-key` attribute). `_headers` not touched. |

## Location

- Consumer: `website/public/_headers`, `website/src/components/form-elements/HeroForm.astro`, `website/src/pages/contact.astro`, `website/src/lib/botpoison.ts`
- Framework: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, `.claude/skills/_shared/libraries/csp/effective-policy.ts`, `.claude/skills/dev-build-astro/subroutines/phases/setup.md` (Pre-build CSP policy), `.claude/skills/_shared/subroutines/targeted/apply-change.md`, `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md`, `.claude/skills/_shared/subroutines/forms/formspark.md`, `.claude/skills/_shared/subroutines/validation/form-integration.md`, `.claude/skills/_shared/libraries/formspark/INDEX.md`, `.claude/skills/_shared/schemas/forms-config.md`

## Reproduction

1. Serve any page with `HeroForm` under the production `_headers` CSP.
2. Fill name and phone, submit.
3. Console shows the `connect-src` refusal for `https://api.botpoison.com/challenge`. The form shows the error line. No request to `submit-form.com`.

Every submit, every browser that enforces CSP.

## Expected behavior

A form the framework wires to Formspark delivers a submission in production. The shipped CSP grants every origin the form's runtime actually contacts, whatever route added the form, and the submit transport follows the formspark library rules. A verification step catches a blocked or discarded submission before handoff.

## Urgency

High. A client's only web lead path was dead in production for about four months with no signal. The client found it, not the framework. Fixed in the consumer by adding both origins to `connect-src` and sending `new URLSearchParams(formData)`. Any other consumer whose forms were added or edited through `targeted/apply-change`, or whose `_headers` predates `write-policy.ts`, may have the same silent failure.

## Suspected cause

Main condition: the CSP contribution model only sees forms declared in `forms.yaml` during the full build, and the forms here entered through a path that never touches it.

1. `write-policy.ts` runs only from `dev-build-astro/subroutines/phases/setup.md` ("on every static build"). Neither `targeted/apply-change.md` (shared or dev-build-astro) mentions CSP, `_headers`, `write-policy` or Formspark (0 matches). A bounded edit that adds a third-party runtime call never recompiles the policy, and the `csp-freshness` gate in `phases/post-build-gate` is not part of that route.
2. This site has no `forms.yaml`, so even a full `write-policy.ts` run would have contributed nothing for these forms. The orchestrator wired the forms by free-text objective instead of the `forms/formspark` subroutine and the forms manifest.
3. The model has no AJAX transport. In `write-policy.ts`, a `forms.yaml` `action` maps only to `form-action`. `forms-config.md` has no transport field. An AJAX form that `fetch`es its action needs `connect-src` for that origin, which the compiler never grants. `effective-policy.ts` also records a form `action` as request kind `form`, never `fetch`.
4. Botpoison detection depends on markup. `write-policy.ts` adds `connect-src https://api.botpoison.com` only for `spam_protection: botpoison` in `forms.yaml`. `effective-policy.ts` adds it only when the form carries `data-botpoison-public-key`. A form that loads Botpoison from a script module (as `src/lib/botpoison.ts` does here) is invisible to both.
5. The transport rules were not applied. `no-raw-formdata` lives in the formspark library, but the `targeted/apply-change` route does not load that library. The orchestrator's handoff objective explicitly asked for "POSTs the FormData", and the worker did exactly that.
6. Verification was static. `formspark-final-audit` was a read-only file review. `validation/form-integration.md` (which has Playwright fixtures with a Botpoison stub) was not run, and it has no CSP check (0 matches). Nothing exercised a submit under the shipped CSP.
7. `_headers` was also hand-edited outside the writer (Lens commits), so it was never a writer-owned artifact on this site.

Contributing: #246 and #175 fixed the same class (form and anti-bot origins missing from CSP) for the full-build and deploy paths. Neither covers targeted edits, AJAX transport, script-loaded Botpoison, or sites with no `forms.yaml`.

View: agent, from a reporter-supplied failure.
Files read: the consumer and framework files listed under Location, the 2026-07-14 handoff JSONs under `.spec/workspaces/website/orchestrator/handoffs/`, and `git log` for `_headers` and Botpoison (vendored framework copies in the consumer repo, not the destination source).
Not inspected: whether Formspark actually discards multipart in production today (taken from the library's `no-raw-formdata` rule, not tested with a live submission); other consumer repos; whether `getAttribute('data-botpoison-public-key') !== undefined` in `effective-policy.ts` behaves as intended for a missing attribute.
Related reports: Tamdoma/tamdoma-framework#246 (closed, fixed forms.yaml contributions for the Botpoison host on the build path), Tamdoma/tamdoma-framework#175 (closed, deploy CSP copied only from analytics-config), Tamdoma/tamdoma-framework#17 (closed, formspark contract and form-integration validation cannot detect conflicting submission modes). Searched Tamdoma/tamdoma-framework, queries "connect-src botpoison", "CSP form submit", "raw FormData formspark", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#609

# SITE_PACKAGE_CONTACT_FORM does not check the form method: a site-design contact form with no method="post" passes design check, build, review and deploy and would submit by GET

Source: Tamdoma/tamdoma-framework#609
URL: https://github.com/Tamdoma/tamdoma-framework/issues/609

Origin repo: MDConsultingNY/ankle-and-foot-surgery-llc

Unverified intake.

## Observation

On network `ankle-foot-elk-grove-il-2026-11` (2026-11-11), 9 of 10 site-design contact templates opened their form with `method="post"`. Site-2's `05-design-system/site-design/templates/contact.html` has `<form class="contact-form bg-surface-card text-role-body">`, with no method. It passed `check-site-design.ts`, the build audit, rendered review and deploy readiness. It was found only when the operator's Formspark patch was applied after deploy (gap #581). Without a method, the browser submits by GET, which puts the visitor's name, email and message in the URL.

## Location

- `.claude/skills/_shared/libraries/site-design.ts` lines 526-562, the `SITE_PACKAGE_CONTACT_FORM` checks: exactly one form, no `action`, profile fields present with their required state, no extra or duplicate fields
- Rule text at line 180 of the same file
- Workflow: `network-homepage-design` (package check) through `network-deploy`

## Reproduction

1. Save a site-design package whose `templates/contact.html` form has no `method` attribute.
2. Run `check-site-design.ts` on the package: no finding.
3. Build and deploy: the live form submits by GET.

Seen on 1 of 10 sites in this network.

## Expected behavior

The package check requires `method="post"` on the contact form, the same way it already requires the field profile and forbids `action`.

## Urgency

Low today, because forms submit nowhere until #581 is resolved. Once forms are connected to a form service, a GET form would leak submissions into URLs, server logs and browser history, or be rejected. Workaround: add `method="post"` when patching the form.

## Suspected cause

Agent view: the `SITE_PACKAGE_CONTACT_FORM` block checks form count, `action`, and named fields, but never reads the `method` attribute.

Files read: `.claude/skills/_shared/libraries/site-design.ts` (lines 170-185, 520-565), site-2 `templates/contact.html`.

Not inspected: whether the renderer could set the method itself regardless of the package.

Related reports:
- Tamdoma/tamdoma-framework#581: forms cannot carry an `action`, the same form contract.
- Searched Tamdoma/tamdoma-framework, all states, queries "form method", "method post", limit 3 to 4.

## Agent findings

Opening map 2026-11-12 (slots/map-A.md, map-B.md, map-C.md, map-D.md), at HEAD 07d7438ba6:
- #581 and #609 hold at HEAD: `site-design.ts` `checkContactForm` requires exactly one form, forbids `action`, never reads `method`; no renderer script writes a form tag; the `site-dist.ts` comment about a thank-you action is stale (A,B,C,D).
- Recurrence: `issues/closed/forms-wiring/satellite-no-inert-form` merged "renders no form" for #297; the later site-design package contract re-required a form with no endpoint (A).
- #587 holds for targeted edits: neither targeted `apply-change.md` reaches the CSP writer, freshness gate or form validation; no step submits a form under shipped headers (A,B,C,D). Its AJAX cause is off contract since `ajax-mode-retirement` (C,D). Its `getAttribute` suspicion is not a defect (B,C,D).
- The library's multipart-discard rule conflicts with the vendor's current troubleshooting page, which lists multipart as accepted (C,D).
- Satellites ship no CSP and packages forbid scripts (C,D).
