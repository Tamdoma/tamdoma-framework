# Design: botpoison-csp-origins

## Binding decisions, verbatim
Source chart: issues/chart/form-uploads (CHART.md, INTAKE.md). Each fork's Taken section that touches this leaf follows verbatim. Taken lines that call a probe "pending" or "required before handoff" ran on 2026-10-15. Their records are in the fork Findings and in deploy-shape Proofs, linked from readiness.yaml `proofs`. The operator dropped the custom-domain host of the proof grant ("1a", botpoison-csp Findings).

Exclusions for this leaf: the upload declaration's `connect-src 'self'`, the upload script and the `_email.template.title` input belong to upload-form-declaration (issue drawing-uploads). No already-built client site is rebuilt or edited.

### Fork: botpoison-csp (issues/chart/form-uploads/forks/botpoison-csp.md)

#### Taken
Operator 2026-10-15: "1a | 2a |"

Q1, 1a: keep the floating unpkg SDK URL that the Botpoison and Formspark docs show. The SDK refuses to run after Botpoison rotates its challenge algorithm ("Upgrade @botpoison/browser"), so a pinned copy would break every site at once until each is rebuilt. Binding:
- script-src keeps `https://unpkg.com`, connect-src adds `https://api.botpoison.com` and drops `https://unpkg.com`.
- The static CSP checker treats a form with `data-botpoison-public-key` as a fetch to `https://api.botpoison.com` (`effective-policy.ts:297-352`), so a policy without that grant fails before deploy, proven by a red test.
- Foreclosed: SRI pin to 1.1.0, self-hosting the SDK.

Q2, 2a: every declared form gets form-action `'self'` beside its Formspark origin, and the existing load-time fill script (`formspark/INDEX.md:96-106`, `source-fields.html:29-35`), which today fills only source fields, gains a step that rewrites the origin of `_redirect` and `_error` to `location.origin`, keeping absolute URLs (`formspark/INDEX.md:94`). The same build works on the workers.dev review host and production with no domain in the policy. Binding:
- The checker reads `_redirect` and `_error` targets as form-action requests (`effective-policy.ts:347-349`).
- The browser proof answers the Formspark POST with a real 302 to the rewritten target, never a 200 stub.
- A real submit through Formspark with Botpoison on a review host and a production-like host is a required probe before handoff.
- Foreclosed: path-only return links (`_error` path handling undocumented, depends on the Referer), the production domain in the policy (sends review visitors to the live site).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- Writer and checker share one rule: the Botpoison API origin is one exported constant beside the SDK origin in `write-policy.ts`, imported by the checker. Tests keep their own expected literal values.
- The checker change fixes a proven bug (#246), so each done-criterion 2 test is shown failing on the base revision before it passes.
- The browser proof (done-criterion 3) uses Playwright headless Chromium with trace on, in the existing Formspark fixture `_shared/subroutines/validation/fixtures/formspark/` (`@playwright/test` 1.63.0), reusing its Botpoison SDK stub. A route answers the Formspark POST with a 302 to the rewritten `_redirect`. The live path through real Botpoison and Formspark was proven at charting (P4 and P5), so the leaf makes no live submission.
- No live deploy, account or credential is used.

## Leaf architecture
Owned surfaces:
- `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`, `formsContributions`: today one `BOTPOISON_ORIGIN = 'https://unpkg.com'` feeds both script-src and connect-src. It splits into the SDK origin (script-src) and the API origin `https://api.botpoison.com` (connect-src). Every form entry also contributes form-action `'self'` beside `urlOrigin(action)`. The comment citing "INTAKE F7" goes.
- `.claude/skills/_shared/libraries/csp/effective-policy.ts`, `collectHtmlRequests`: for each `form`, besides `action`, push a `fetch` request to the API origin when `data-botpoison-public-key` is present, and push `form` requests for the values of the `_redirect` and `_error` hidden inputs.
- `.claude/skills/_shared/libraries/formspark/source-fields.html`: the page-scoped `fillSourceFields` script, which already runs on every `form[data-source-fields]` (every Formspark form carries the marker), also replaces the origin of `_redirect` and `_error` with `location.origin`, keeping path and query. `formspark/INDEX.md` rules `source-fields` and `control-fields` and `_shared/subroutines/forms/formspark.md` Step 3 describe the rewrite. The emitted values stay absolute `<site_url>` URLs.
- The Formspark fixture page and spec under `_shared/subroutines/validation/fixtures/formspark/`.

Open for the plan:
- How the fixture server serves the generated policy as the page's CSP header.
- The `checks` command that runs the Formspark Playwright suite. Today it runs ad hoc (`.claude/skills/AREA.md:29`) and no package.json script names it.
- The document origin the static checker uses for `'self'`, and which existing fixtures that hardcode `_redirect` or `_error` (for example `dev-cf-workers-deploy/test/fixtures/unchanged-output/`, `dev-build-astro/test/mpa-navigation/src/components/FormsparkForm.astro`) change. Each changed fixture states its reason.
