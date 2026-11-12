# Satellite form delivery

## Question

1. Who writes the satellite contact form's opening tag, and where does the per-site form id live?
2. What does a satellite site with no form id render?
3. What spam protection does a satellite form get?

### Carries

- Signposts (forks/signposts.md Taken): 3a one owner per fact, 4a producer before check, 5a recorded real replies, 6a fix forward with a proven path to built networks, 7a outside prerequisites checked early.
- Merged decision `issues/closed/forms-wiring/satellite-no-inert-form`: "a new renderer version renders no form" when nothing receives it (#297).
- `issues/chart/form-copy-stance`: contact copy stays silent about delivery.
- N4 row (operator decides changes to what blocks), N3 row (Formspark test form).

## Findings

Fork notes are the blind map returns (slots/map-A.md, map-B.md, map-C.md, map-D.md), which answered these exact questions independently; merged in slots/satellite-form-merged.md; rebuttals in slots/merged-rebuttal-{B,C,D}.md.

## Taken

Autopilot round 1, 2026-11-12, A's picks (full autopilot, operator words in INTAKE.md). Merged notes slots/satellite-form-merged.md, rebuttals slots/merged-rebuttal-{B,C,D}.md, proposed final shape slots/final-shape.md, focused checks slots/final-check-{B,C,D}.md. Corrections from the checks are marked **[check]**.

1. Tag owner (A,B,C,D). The renderer writes the opening tag of the package's single contact form: `action="https://submit-form.com/<form_id>"`, `method="post"`, and hidden fields `_redirect` (absolute thank-you URL), `_error` (absolute contact-page URL), `_append=false` and `page_url` (absolute URL of the contact page) **[check: D D2]**. Every absolute URL comes from the same site base URL the renderer uses for canonicals, so a domain change before purchase (#606) moves them together. The package keeps its appearance attributes. The package check is unchanged: exactly one form, no `action`, profile fields. #609 closes because the renderer writes `method`. Rejected: package writes action and method under a new check (two owners of one tag), a `{{{form_open}}}` binding (breaks every saved package), the model writing the action from a brief fact (a model owning an exact literal).
2. Form id (A,B,C,D). Optional `contact.form_id` on the site entry of `satellite-network-config.json` (`$defs.site`). STATUS.html reads the same key and shows "form connected" or "form not connected" per site. "Connected" means an id is configured, nothing more, and STATUS says so. Rejected: ledger (a derived record holding operator input), `.env` (a public id treated as a secret), required id (a new stop for networks without forms).
3. No id (A,B,C,D). The renderer omits the form element. A heading or wrapper the package drew around it may remain, which is this option's stated cost. Replaces the held leaf `issues/closed/forms-wiring/satellite-no-inert-form` and the unconnected-form contract (D R1).
4. Spam (A,B). No honeypot and no Botpoison. Formspark's automatic filter is on by default (issues/chart/formspark-api/proofs.md P7) and files suspected spam under Spam instead of rejecting it. Reason: a honeypot field becomes visible to visitors when the renderer, which owns no CSS, hides it wrongly (D S5), and Botpoison needs a script and a key on every satellite. Dissent: C and D picked a honeypot. B picked Botpoison through a renderer-injected SDK, so that any form id from the framework's provisioning (Botpoison always on, `forms/formspark.md` Step 2) would work.
5. Form settings **[check: B R8, C D2]**. A satellite form id must point at a form with Botpoison off and notification emails set to the client's lead address, or a static POST is rejected (P17: 403 spam, not recorded) or leads go to the agency admin (P7 default). The framework's provisioning path always turns Botpoison on, so satellite forms are created in the Formspark dashboard by the operator. A human-only step per network, recorded under the chart's Pending steps pattern: create one form per site with Challenge off, notification emails set to the client, agency spam words added. The rule is written once, in the `contact.form_id` schema description that the operator fills in. The leaf proof submits once through a rendered satellite page to a form set up this way (N3). Residual live harm, stated: a form set up wrong still loses leads silently until the operator reads the dashboard. Rejected: a settings read at render (a new block under N4 and a Formspark key in every satellite workspace), and Botpoison on satellites (above). Dissent: B and C want the settings checked by code.
6. Source fields **[check: B R9, C D1]**. Satellite forms send `page_url` only, written statically. The formspark-source-url destination is narrowed by name to website builds, and the same leaf scopes the two texts that enforce it: `formspark/INDEX.md` `source-fields` and `validation/form-integration.md` Step 3 `SOURCE_FIELDS_MISSING`, both naming website builds. Reason: satellites carry no scripts and their traffic is organic. Dissent: B (renderer-injected fill script), C (all seven fields emitted statically).
7. `_error` **[check: C D3]**. Kept as the contact page. With the automatic filter, spam is accepted into the Spam folder, so a rejection happens only on an exhausted allowance (402), an allowed-domains mismatch or a wrong form setting. The contact page still shows the site's phone and address, which is the visitor's fallback. Omitting `_error` is worse: it inherits `_redirect` (formspark/INDEX.md control-fields), so a rejected visitor would land on the thank-you page. The 402 cause is the operator's needs row N9. Stated cost: the typed message is lost on a rejection.
8. Thank-you copy **[check: D D1]**. The form-copy-stance silence rule stays for connected sites. The thank-you page says nothing about a message being sent, delivered, read or answered. The leaf states this beside the renderer-owned redirect in the rule text, so neither is "fixed" against the other.
9. Built networks (A,D). Fixes reach built networks through `renderer_upgrade_path` on `dev-render-satellite` `phases/run`, then republish. Proven on the fixture network: an id added to a built site's config renders after the upgrade with no replan.
10. Text cleanup (D S7). Skill and library text stating the unconnected-form contract, and the stale comment at `site-dist.ts:326`, are replaced in the same leaf.

Operator correction, 2026-11-12, door t3k (forks/signposts.md "Operator answers", verbatim): "n4a - they don't have to send at all. They're not sending anywhere" and, to Q1a (O1 remove the form from satellite pages, O2 leave the forms exactly as they are and close #581 and #609 as not a bug), "o2". Binding: satellite forms stay exactly as they are; every pick above is superseded; leaf `satellite-form-endpoint` is dropped; #581 and #609 were closed 2026-11-12 as not a defect.
