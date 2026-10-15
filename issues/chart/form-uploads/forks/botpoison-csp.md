# Botpoison under the CSP

## Question
Q1: When a site declares Botpoison, does the build keep loading the SDK from unpkg, which the generated CSP already allows, and add the Botpoison API host, or does it self-host the SDK so the CSP adds only the API host?

Q2: Does every declared form also get same-origin form-action, so the post-submit redirect to the site's own thank-you and error pages is allowed?

### Carries
- Static Botpoison stays the only Formspark submitter (issues/closed/formspark-static-lead/ajax-mode-retirement/design.md:7).
- Ordering: analytics security-hints runs before forms exist.
- Split: operator 2026-10-01 "1a, 2a", one chart per seed.
- csp-authority (handed off 2026-10-07) CHART.md:13: "Botpoison delivery and its contribution stay with the open form-uploads chart. The compiler consumes whatever forms.yaml declares."
- Formspark INDEX (`.claude/skills/_shared/libraries/formspark/INDEX.md:132-138`): static Botpoison emits exactly the unpkg script tag and `data-botpoison-public-key`, no custom submit handler.
- Related: [csp-owner](../../csp-authority/forks/csp-owner.md), [headers-owner](../../workers-deploy-run/forks/headers-owner.md), [review-composition](review-composition.md).

## Findings
See INTAKE.md Agent findings.
- #246 fold-in 2026-10-15: unpkg is already allowed on main (`write-policy.ts:48`), so the open half of Q1 is the Botpoison API host in connect-src. Declared forms also need same-origin form-action so the post-submit redirect works (B,C).
- Exchange 2026-10-15 at 28d1f011c: [A](../slots/botpoison-csp-A.md), [B](../slots/botpoison-csp-B.md), [C](../slots/botpoison-csp-C.md), [merged](../slots/botpoison-csp-merged.md), rebuttals [B](../slots/botpoison-csp-rebuttal-B.md) and [C](../slots/botpoison-csp-rebuttal-C.md).
- Q1 (A,B,C): SDK 1.1.0 calls only `https://api.botpoison.com` and needs no other grant. Keep unpkg in script-src, add the API host to connect-src, and remove unpkg from connect-src. Self-hosting is rejected. Disputed: pin the version with SRI (A,B) or keep the floating URL that the Botpoison and Formspark docs show (C), since the SDK throws "Upgrade @botpoison/browser" when Botpoison rotates its challenge algorithm. The static checker misses the runtime API fetch (`effective-policy.ts:297-352`, C).
- Q2 (A,B,C): form-action has no default-src fallback. `'self'` for every declared form (B,C). `_redirect` and `_error` are built from site_url (`_shared/subroutines/forms/formspark.md:76-85`), so on a workers.dev review host they point at the production origin and `'self'` does not match (A,B). Formspark accepts a path in `_redirect` (redirection docs, read 2026-10-15), but `_error` path handling is undocumented (B) and the library requires absolute URLs (`formspark/INDEX.md:94`, B,C). Path resolution depends on the Referer, and the cited Referrer-Policy comes from an SSR-only template (C rebuttal). Every emitted form already runs a load-time fill script (`formspark/INDEX.md:96-106`, `source-fields.html:29-35`), which can rewrite both origins to `location.origin` while keeping absolute URLs (C rebuttal). The checker ignores `_redirect` and `_error` targets (`effective-policy.ts:347-349`, C), and a browser test must answer with a real 302 (C).
- Browser proofs 2026-10-15 under the [deploy-shape proof grant](deploy-shape.md#proof-grant): Playwright 1.63.0 headless Chromium, page with the floating `https://unpkg.com/@botpoison/browser` script, `data-botpoison-public-key` from `BOTPOISON_PUBLIC_KEY`, form to `https://submit-form.com/DflCxYxDi` with `_redirect`/`_error` set to `https://production.example/...`, a load-time script rewriting both to `location.origin`, and the CSP `default-src 'self'; script-src 'self' https://unpkg.com/@botpoison/; connect-src 'self' https://api.botpoison.com; form-action 'self' https://submit-form.com; base-uri 'self'; object-src 'none'`. Violations were collected from `securitypolicyviolation` events and console messages.
  - P4 review host, 17:53 UTC, `form-uploads-probe-review` on workers.dev behind the kit Lens wrapper, which added the Lens origins to the CSP. Both targets rewritten to the review origin. No file. Botpoison `challenge` 200 and `session` 200, Formspark answered 302 to `<review origin>/thanks/`, final page "Thanks (probe)", zero CSP violations.
  - P5 upload host on workers.dev, 17:53 UTC, `form-uploads-probe` after the Builds rebuild. A `.dxf` chosen in the file input uploaded through `/_uploads` (200) and its link filled `drawing_links`. Botpoison 200 and 200, Formspark 302 to `<upload origin>/thanks/`, zero CSP violations.
  - P5 on the custom domain `form-uploads-probe.tamdoma.ai` was not run: the session's permission system blocked the deploy that attaches the domain. Operator 2026-10-15, "1a" to "Is the workers.dev test enough, or do you still want the test on form-uploads-probe.tamdoma.ai?": the workers.dev upload host is the production-like host for this probe. Reason: same Worker, form and origin rewrite, and the custom-domain attach is the existing go-live operation. A client zone's own firewall is covered by the go-live upload probe and the production-issued link test in deploy-shape and review-composition Taken.
  - Limits: 2 of the 4 allowed submissions used. Cleanup in deploy-shape Proofs.
  - Email read-back 2026-10-15, operator screenshot of the Formspark notification for form akrogon-proof-20261010-4: `name` and `message` carry the probe labels and `drawing_links` holds `https://form-uploads-probe.withered-silence-050f.workers.dev/_uploads/2026-10-15/3e64f7a6-e3b1-4a5c-bd71-d09c22b95698.dxf`, the P5 key, as a clickable link. Limit: the link was not opened after cleanup, so it now returns nothing, as expected.

## Taken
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
