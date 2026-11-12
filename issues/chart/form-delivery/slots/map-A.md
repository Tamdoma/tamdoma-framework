# Opening map, form-delivery, slot A

## Verified at HEAD (2026-11-12)

- #581 true. `site-design.ts` `checkContactForm` pushes `form must have no action attribute`; `EXTERNAL_ATTRIBUTES` lists `action`; the rule text says "no action attribute". `site-dist.ts` carries the comment "The renderer emits the form action as <contact url>/thank-you" but no renderer script emits any form action (grep of `dev-render-satellite/scripts/*.ts` for form action: only the comment). No config, ledger or phase input carries a form id.
- #609 true. `checkContactForm` reads form count, action and named fields, never `method`.
- #587 framework side true. `csp/scripts/write-policy.ts` derives `form-action` and Botpoison `connect-src` only from `forms.yaml` entries; `effective-policy.ts` evaluates markup-visible requests (Botpoison only via `data-botpoison-public-key`). `dev-build-astro/subroutines/phases/setup.md` runs the writer on full builds only; `csp-freshness` lives in `post-build-gate.md`; neither targeted `apply-change.md` mentions CSP. `validation/form-integration.md` has a static delivery gate, a consent-gated live probe and an optional browser mode; it is not reached from targeted edits.

## Mechanism

Both lanes decide "this form works" from declarations instead of from what the built page does. The satellite lane's contract forbids a working form outright (the package owns the form tag, the check bans an action, no form id exists). The website lane models CSP and transport from `forms.yaml` and markup, so a form added by a targeted edit, a script-loaded Botpoison or an AJAX fetch is invisible, and the only checks are static.

## Material forks

1. Who owns the satellite form tag? (a, pick) The renderer writes the form opening tag from a per-site form id: `action="https://submit-form.com/<id>"`, `method="post"`, absolute `_redirect` to the site's thank-you page; the package supplies only the fields. The package check keeps "no action" (the package never writes one) and #609 disappears because method is renderer-owned. (b) The package writes action and method and the check validates them; keeps two owners of one tag and needs a new rule. Later risk of (b): every package author can get it wrong again.
2. Where does the per-site form id live, and what happens without one? (a, pick) An optional per-site field in the network config read at render; a site without an id renders its contact page with no form (contact facts only) and STATUS shows "form not connected", so nothing ships a dead form. (b) Required id: blocks networks whose operator has no Formspark form yet (a new block, N4). (c) Keep the dead form when no id: the reported harm.
3. What proves a website form works, and where is it attached? (a, pick) One browser run over the built `dist` served with the shipped `_headers`: it fails on any CSP violation on the visited pages and submits each form with the provider endpoint intercepted, asserting the request leaves with an accepted body (urlencoded or JSON, never multipart). Attached at the step every route passes before production (the deploy preflight of the website deploy skill), so full builds, targeted edits and hand patches all pass it. (b) Teach `write-policy.ts` about AJAX, script-loaded Botpoison and targeted edits: more model, same blind spot for the next unmodeled call. (c) Add CSP steps to targeted apply-change only: misses hand patches.
4. Does the static `forms.yaml` CSP contribution stay? Open for the map merge: with fork 3a observing real violations, the per-provider contribution in `write-policy.ts` still writes the policy (a policy must be authored), so it stays; the static `formspark-final-audit` style review becomes redundant.
5. Live sites (6a): the satellite fix reaches built networks through a renderer pin bump and `admin-satellite-republish`; prove on the fixture network that a republish with a form id emits the form. Website consumers get the deploy check through `framework:update`.

## Practitioner questions and pitfalls

- Formspark multipart discard is `observed-behavior` in `formspark/INDEX.md` (`no-raw-formdata`); re-verify with one live submission (N3). Source: better-than-training, the index file, read 2026-11-12.
- Botpoison: the challenge call goes to `https://api.botpoison.com`; a browser run must either intercept it (no key needed) or use a test key pair (N3). The secret lives in the Formspark dashboard, never in site code.
- CSP report-only vs enforced: the run must apply the enforced header from `_headers`, not a meta tag.
- `_redirect` must be absolute (Formspark redirection docs, `control-fields`).
- Lens review builds add origins; the run checks the build that will be deployed.

## Proposed split

- L1 satellite-form-endpoint: renderer owns the form tag from an optional per-site form id; no id renders no form; package check text updated; republish path proven on the fixture network. Covers #581, #609.
- L2 website-form-runtime-check: browser run under shipped headers with intercepted submit, attached to the website deploy preflight; the static audit step it replaces goes. Covers #587.
- Independent; no blocked-by.

## Outside operations

- Formspark POST urlencoded and multipart to a test form (N3): proves acceptance and discard. Free on the operator's account, at most 6 submissions.
- Botpoison challenge (N3 key) or intercepted.

## Redundant with the fix

- The stale `site-dist.ts` comment; the "no action" rule's reason text; a static form audit that a runtime run supersedes.
