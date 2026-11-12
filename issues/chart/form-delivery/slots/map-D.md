# Opening map, form-delivery, slot D

Read 2026-11-12 at HEAD (renderer 1.17.2): the surfaces named in the brief by section or grep, CHART.md Destination and Forks taken of the five earlier charts, `forms-wiring/forks/satellite-form.md`, `closed/publisher-identity-contact/chart/slots/contact-route-C.md` (headings and O1), two Formspark doc pages. Not read: other slots' maps, the frozen renderer bundles, `network-plan.ts`, the pages-deploy asset config.

## 1. Verified at HEAD

- V1 #581 true. `site-design.ts:531-532` refuses `action`. `EXTERNAL_ATTRIBUTES` (`:91`) lists `action`. `dev-render-satellite/scripts/` contains no `<form`, and the package bindings are only body, client_link, display.lines, items, logo, nav, nav_links, page.title. The form tag is written per site by the design model. The config `$defs.site` is `additionalProperties: false` with no contact key. The comment at `site-dist.ts:326` is stale.
- V2 #581 is a decided state, not an accident, and three decisions disagree. `forms-wiring` took "a new renderer version renders no form" on 2026-10-17 (leaf `satellite-no-inert-form`, held). `form-copy-stance` kept "the unconnected-form contract". `contact-route-C` recommended O1, a renderer-owned Formspark form with one id per site. What ships is the one state all three rejected: a form that sends nothing.
- V3 #609 true. The `SITE_PACKAGE_CONTACT_FORM` block (`site-design.ts:526-562`) never reads `method`. The design unit text (`design-satellite-homepage/subroutines/units/site-design.md`, contact_profile paragraph) names fields only.
- V4 #587 partly outdated. The AJAX mode was removed (`closed/formspark-static-lead/ajax-mode-retirement`), so HEAD builds post statically and need `form-action`, not `connect-src`, for Formspark. `write-policy.ts:172-193` grants `form-action` for the action, plus unpkg `script-src` and `api.botpoison.com` `connect-src` when `forms.yaml` declares Botpoison.
- V5 #587 still true at HEAD:
  - Both `targeted/apply-change.md` files mention no CSP, forms or closing gate. The route's library list in `dev-build-astro/SKILL.md:261` has no formspark library.
  - `csp-freshness` passes a site with no CSP inputs and no recorded block (`post-build-gate.md`), so a form with no `forms.yaml` is never seen.
  - `effective-policy.ts:348-353` reads markup only. A request made by a script is invisible to it.
  - Nothing submits. `form-integration.md` Step 5 skips the probe for every Botpoison form ("delivery-unverified", WARN), and Botpoison is the default on every form (`formspark-api` fork form-settings). Step 6a says not to submit live.
- V6 The report's doubt about `getAttribute(...) !== undefined` is not a defect: `node-html-parser` returns undefined for a missing attribute.
- V7 Satellites ship no CSP today (no policy string in `dev-render-satellite` or `dev-cf-pages-deploy` outside the pitch route). CSP is a website-lane risk only.

## 2. Mechanism

Delivery is nobody's output. Every existing check compares form markup to a declaration, and none observes a submission leaving the page or arriving. On satellites the form tag is model-written under a rule that covers fields only, and the one decided contract (no endpoint) was never reconciled with what operators need. On websites the CSP grant and the transport rules hang on the full-build route and on `forms.yaml`, so a form that arrives by another route gets neither.

## 3. Material forks

- F1 Satellite form: connected, absent, or inert?
  - O1a A form renders only when the site has a form id. No id means no form element on the page.
  - O1b Every site must have a form id, checked at setup.
  - O1c Keep the inert form as an allowed state.
  - O1a could break: contact layouts designed around a form. O1b invites: a setup stop for networks that want no forms, and 10 to 15 dashboard forms per network. O1c keeps #581.
  - Pick O1a. It removes the inert state itself and settles V2 in one rule.
- F2 Who writes the form tag?
  - O2a The renderer rewrites the package's `<form>` opening tag (sets action and `method="post"`, drops anything else) and appends the control fields.
  - O2b A new binding such as `{{{form_open}}}`.
  - O2c The design model writes the action from a brief fact.
  - O2b breaks every saved package and forces a `PACKAGE_MIN_RENDERER` bump. O2c keeps a model in charge of a literal that must be exact.
  - Pick O2a. Saved packages keep working, so a built network gets the fix through a renderer upgrade plus republish. The package rule "no action" stays, and #609 needs no new check.
- F3 Where does the form id live?
  - O3a Optional `contact.form_id` on the site entry in `satellite-network-config.json`.
  - O3b The ledger.
  - O3c `.env`.
  - Pick O3a. A form id is public, config is the operator's input file, and O1 of contact-route-C already named it. Risk: changing config after build may trip plan-drift gates. The leaf must show an id added to a built network renders without a replan.
- F4 Spam protection on satellite forms?
  - O4a Formspark's automatic filter only (on by default) plus a `_honeypot` field.
  - O4b Botpoison, as on website builds.
  - O4b needs an unpkg script on every site, which `SITE_PACKAGE_EXTERNAL` forbids, and it puts the same third-party script on every site of a network. O4a invites spam in the operator's inbox, and Formspark says honeypots are "not the most effective".
  - Pick O4a. No script, no key pair per site, no new external reference. The operator can add spam words or allowed domains in the dashboard without a framework change.
- F5 Website lane: what does a side route owe?
  - O5a The browser run attaches to the built site. Any route that changes the project and leads to a handoff runs it.
  - O5b The targeted route refuses form and third-party edits and sends them to `forms/formspark`.
  - O5b needs a classifier for "is this a form edit", which will miss cases. O5a makes a targeted edit slower by one build and one browser run.
  - Pick O5a. One check, route-independent, and it also catches scripts the static reader cannot see.
- F6 How does the standing check prove a submit without spending quota?
  - O6a Intercept the POST in the browser: assert it left the page, its content type, zero `securitypolicyviolation` events, and for a static form that the navigation started.
  - O6b A real labeled submission every run.
  - O6b uses plan quota and sends an email per run. Formspark also ignores an exact copy from the same visitor within 60 seconds, so repeated runs can look like loss.
  - Pick O6a as the standing check, with O6b only once inside the leaf proof (N3). To confirm in the leaf: Chromium applies CSP before the interception point, so a blocked request never reaches the handler.
- F7 Does a Botpoison form stay unprobed?
  - O7a Keep Step 5's skip, and let F6 cover the page side (challenge request allowed, POST leaves).
  - O7b Send real Botpoison submissions.
  - Pick O7a. The arrival side for Botpoison forms stays the operator's dashboard read, stated plainly in the report.

## 4. Practitioner questions and pitfalls

- P1 The library says multipart is silently dropped (`formspark/INDEX.md` no-raw-formdata, status-header: repo library, pinned from two shipped sites, read 2026-11-12). The vendor page now lists multipart as accepted in its 415 text: "send JSON, URL-encoded or multipart form data" (vendor doc, https://documentation.formspark.io/troubleshooting/common-issues.html, read 2026-11-12). The N3 urlencoded-against-multipart test settles which is true today. Do not build a check on the library claim before that.
- P3 A workspace out of submissions answers 402 and drops leads (same vendor page). One agency workspace across many networks makes this a lifetime risk no build check sees. Question for the operator: who watches the allowance?
- P4 `_redirect` and `_error` must be absolute URLs (`INDEX.md` control-fields). On satellites the planned domain can change before purchase (#606), so the renderer must build them from the same base URL as the canonicals.
- P5 Spam options and defaults: automatic filter on by default, honeypot `_honeypot` or `_gotcha` needs no script, Botpoison needs the `@botpoison/browser` script and a dashboard secret (vendor doc, https://documentation.formspark.io/setup/spam-protection.html, read 2026-11-12).
- P6 "Allowed domains" rejects submissions from unlisted origins and needs an `Origin` header for server-side posts (same page). If the operator turns it on, a direct HTTP probe without `Origin` fails while the real form works.

## 5. Proposed split

- L1 satellite-form-endpoint: a site with `contact.form_id` renders a form whose tag the renderer wrote (action, post, absolute redirect), and a site without one renders no form. Covers #581 and #609. Checkable on a fixture network of two sites.
- L2 built-site-submit-run: one browser run of built website pages under the shipped headers fails on any CSP violation and proves one intercepted submit per form, from the full build and from the targeted route. Covers #587.
- L3 formspark-transport-fact: record the real Formspark replies for urlencoded and multipart bodies, then correct or keep `no-raw-formdata`. Depends on N3. L2 does not depend on it under O6a.
- No dependency between L1 and L2. They touch different lanes and files.

## 6. Outside operations and the smallest proof

- X1 Formspark POST to a throwaway form (N3): two direct POSTs, urlencoded and multipart, reading `formspark-status` and then the dashboard. Proves P1. Space them over 60 seconds or vary the body.
- X2 Static form post from a rendered satellite page to the same form: one browser submit, land on the thank-you URL. Proves L1 end to end. One submission.
- X3 Botpoison challenge: free part is the intercepted run showing the request to `api.botpoison.com` is allowed. A real challenge needs the N3 key pair and is optional under O7a.
- X4 CSP enforcement: free, local. Serve `dist` with its `_headers` and run headless Chromium. No outside call.

## 7. Redundant parts that can go

- R1 The held leaf `satellite-no-inert-form` and the "unconnected-form contract" wording: O1a replaces both.
- R3 No AJAX transport field or `connect-src` grant for Formspark in `write-policy.ts` or `forms-config`: the mode is retired, so report cause 3 needs no code.
- R4 No script-loaded Botpoison detection in `effective-policy.ts`: the browser run sees it, a markup reader never will.
- R5 `form-integration.md` Step 6a's "do not submit live" and the fallback-mode split, once the intercepted submit exists. Check what else reads the fallback verdict before removing it.
