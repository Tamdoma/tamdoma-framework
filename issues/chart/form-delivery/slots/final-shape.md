# Proposed final shapes, chart form-delivery, autopilot round 1 (A's picks), for one focused check

Changes from the merged notes are marked **[new]**.

## Fork satellite-form

1. Renderer owns the opening tag of the package's single contact form: `action="https://submit-form.com/<form_id>"`, `method="post"`, and hidden control fields `_redirect` (absolute URL of the site's thank-you page) and `_error` (absolute URL of the site's contact page) **[new, from B R4]**, plus `_append=false`. Absolute URLs are built from the same site base URL the renderer uses for canonicals. The package's appearance attributes on the tag stay. The package check is unchanged: exactly one form, no `action`, profile fields **[new, from B R3: no "at most one" change]**. #609 is closed by the renderer writing `method`.
2. Form id: optional `contact.form_id` on the site entry of `satellite-network-config.json` (schema change in `$defs.site`). STATUS.html reads the same key to show "form connected" or "form not connected" per site, with no second derivation **[new, from D S1]**.
3. No form id: the renderer omits the form element from the contact page. A heading or wrapper the package drew around the form may remain; that is the option's cost, not checked mechanically **[stated cost, D S2]**.
4. Spam: no honeypot and no Botpoison **[new, A]**: Formspark's automatic spam filter is on by default (issues/chart/formspark-api/proofs.md P7 read-back `automaticSpamFilter true`), and the operator can add spam words per form in the dashboard. Reason: removes a field that becomes visible to visitors when the renderer, which owns no CSS, hides it wrongly (D S5), and needs no outside proof. Standing dissent: C and D picked a honeypot; B picked Botpoison through a renderer-injected SDK.
5. Source fields: the satellite lane emits `page_url` only, statically, and the formspark-source-url destination ("every Formspark form a framework build emits sends page_url, landing_url and the five utm_* fields") is narrowed by name to exclude satellite forms **[new, A]**. Reason: satellites carry no scripts, their traffic is organic, and a fill script adds JS to every satellite. Standing dissent: B (renderer-injected fill script), C (static emit of all seven).
6. Built networks: the fix reaches them through `renderer_upgrade_path` on `dev-render-satellite` `phases/run`, then republish (D S3); proven on the fixture network: an id added to a built site renders after the upgrade without a replan.
7. Skill or library text that states the unconnected-form contract is replaced in the same leaf (D S7).

## Fork website-proof

1. Transport: static POST with the Botpoison SDK as sole submitter, as today. No AJAX branch (B withdrew, R5).
2. One shared closing step for built website output **[new, from B R6, C, D W1]**: compile the CSP with `csp/scripts/write-policy.ts` from all inputs, run `csp-freshness`, then one headless Chromium run over the built `dist` served with the shipped `_headers`. The run visits every built page holding a `<form>` and submits each form it finds, declared or not **[new, from D W2]**; it fails on any `securitypolicyviolation` event on those pages and on a submit that does not produce exactly one POST to that form's own `action`. External hosts (unpkg SDK, `api.botpoison.com`, `submit-form.com`) are intercepted and served recorded replies, so the run needs no network and spends no quota (D W3, W4). The full-build post-build gate and the targeted `apply-change` route both end with this step. Not attached at deploy preflight: Workers Builds deploys on a git push with no preflight (D W1).
3. The run never submits live. Provider-side acceptance (spam filter, allowed domains, a Botpoison secret pairing) is outside its claim and is stated in its report (C).
4. `no-raw-formdata`: unchanged by this chart's leaves; nothing new asserts encoding. Re-observing multipart against today's Formspark waits for the operator's N3 row and is recorded under Off route (B R7, C, D).
5. Baseline `form-action 'self'` is not added: with no declaration, nothing blocks the form in production, so it delivers; with a declaration, the run catches an undeclared form the policy blocks. Standing dissent: C (provenance).
6. Lifetime: a Formspark workspace out of submissions answers 402 and drops leads; the per-account form cap. Added as an operator needs row (D S6).
