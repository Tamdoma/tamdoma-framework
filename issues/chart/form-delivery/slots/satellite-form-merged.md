# Merged notes: satellite-form (from the blind map returns map-A/B/C/D.md, which answered these questions)

Recurrence found by A: the leaf `issues/closed/forms-wiring/satellite-no-inert-form` merged "a new renderer version renders no form" for #297. The later site-design package contract then required one: `site-design.ts` `checkContactForm` demands exactly one form matching the contact field profile and forbids `action`. The current check mandates a dead form. A decision was undone by a later contract that never cited it.

## Q1 Who writes the form tag, and where does the form id live?
- Renderer rewrites the package's form opening tag: `action="https://submit-form.com/<id>"`, `method="post"`, absolute `_redirect` to the site's thank-you URL, `_append=false`; package supplies fields and appearance only; package "no action" rule stays (A,B,C,D). Reason: one owner of the tag; #609 needs no check. Cost: renderer version bump and fixture re-pins. B: keep the package's appearance attributes when rewriting.
- New binding `{{{form_open}}}` (D rejects: breaks every saved package). Model writes action from a brief (D rejects). Package carries endpoint with a check exception (C rejects). Patch dist after render (C rejects: breaks dist hash).
- Form id: optional `contact.form_id` on the site entry in `satellite-network-config.json` (C,D; A said "network config"; B "explicit per-site public binding supplied at setup"). Ledger or `.env` rejected (D): the id is public operator input.
- Pitfall: `_redirect` must be absolute and built from the same base URL as canonicals, since the planned domain can change before purchase (#606) (D). Removed by deriving it in the renderer from the site URL it already uses.
- Pitfall: adding an id to a built network may trip plan-drift gates (D). Removed by a done-criterion: an id added to a built fixture network renders on republish without a replan.

## Q2 A site with no form id?
- No form element on the contact page; contact facts only; STATUS shows "form not connected" (A,D). Reason: removes the inert state with no new block; matches the merged #297 decision.
- Render halts naming the site (C). Reason: no silent no-form; the id is asked at setup. Cost: a new block (N4) and 10-15 dashboard forms before any build.
- Missing binding reported before deployment (B), between the two.
- Practical effect: the package check's "exactly one form" requirement becomes "at most one form, and the renderer drops it when the site has no id" (A).

## Q3 Spam protection on satellite forms?
- Formspark's server-side automatic filter (on by default) plus a `_honeypot` field the renderer adds; no Botpoison (C,D; A silent; B silent). Reason: packages forbid `<script>` and external references; Botpoison needs a key pair per site and an unpkg script. Cost: more spam in the inbox; Formspark rates honeypots low.
- Botpoison per site (rejected by C,D).
- Source fields: form-integration's SOURCE_FIELDS_MISSING expects a fill script, so the satellite lane needs static `page_url` only or an explicit lane exemption (C).

## Where slots differ
- Q2: halt (C) against no form (A,D) against report-before-deploy (B).
- Setup-time id collection: C proposes a companion leaf asking for ids at network setup; A and D leave the id optional, so nothing is asked.
