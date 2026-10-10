# Merged opening map: formspark-api (A + B)

Operator corrections during the map (verbatim, in order):
1. "https://formspark.io/features/public-api/ <- Here's the API. You can also use Context 7 to find info you need."
2. "https://documentation.formspark.io/api/#api" / "This is the actual API docs"
3. (screenshot of API tokens page: scopes table, "Billing, team management, workspace deletion and token management stay in the dashboard.") "look into all of these as well"
4. On the captcha-secret finding: "double check that, it must be available somehow?"

## Evidence
- (A,B) better-than-training · OpenAPI https://api.formspark.io/public/v1/openapi.json v1.0.0, read 2026-10-08: 16 operations (me, workspaces list/create/rename, forms CRUD, templates, submissions list/delete). Only schema component besides inline ones is Problem. No field carries a captcha secret or public key. spamProtection enum BOTPOISON|GOOGLE_RECAPTCHA_V2|HCAPTCHA|TURNSTILE|null, "Can only be set on a form whose secret key for that provider is already stored, which is done in the dashboard."
- (A,B) better-than-training · https://documentation.formspark.io/api/reference.html read 2026-10-08: "Captcha secret keys, the Slack token and the Zapier key are never returned ... The provider's secret key is not part of the API. Store it in the dashboard first".
- (A,B) better-than-training · Botpoison docs index https://botpoison.com/documentation/ read 2026-10-08: getting-started, libraries, verifying-solutions (REST verify), product/workspaces, ip blocking. No key/configuration management API. (A) guessed management paths on api.botpoison.com return 404.
- (A) better-than-training · https://documentation.formspark.io/setup/spam-protection.html: secret is pasted per form in form settings. Turnstile and Botpoison both "invisible"; honeypot and custom spam words are API-settable (customHoneypot, customSpamWords); automaticSpamFilter is API-settable (B notes reference page says "not configurable", R9).
- (A,B) API tokens page: account-owned token reaches every workspace the account is in; scopes workspaces/forms/submissions read|write; 90-day default expiry or Never; billing, team, workspace deletion, token management dashboard-only.
- (A,B) API overview/errors: paid ("upgraded") workspace required for forms/submissions; free 10 forms, paid 100; POST not idempotent (repeat creates duplicate); per-IP rate limit; RFC 9457 problems, branch on `code`.
- (A,B) Repo: forms/formspark.md:19-31 takes form_id + botpoison key from operator intake; :45-55 blocking dashboard question; forms-config.md requires source_ref to an operator intake file; page-assembly.md:92-108 offer form_id from offers/<slug>/form-access-key.txt; advertising-landing-page.md:402,425,865,1049 requires form-access-key.txt; website blueprints local/national/ecommerce + global _template reach forms via dev-build-astro page-assembly.
- (A,B) integrations/docs/integration-contract.md: existing runner with profiles (credential env), commands, doctor, writeCommands ack. Formspark is direct bearer, so no `auth` exchange block (B).
- (A,B) Client installs under MDConsultingNY: no forms.yaml anywhere, so no current client site was built through forms/formspark; hand-built forms with several transports (B F6 table).
- (A,B) issues/chart/form-uploads is open, no fork taken, holds botpoison-csp fork (overlap). formspark-submission-mode lock 2026-09-18: deterministic tests, protected forms delivery-unverified, live submission foreclosed unless separately authorized.

## Forks (slot tags)
1. Spam-protection boundary given dashboard-only secrets (A,B). Options: (a) automate everything the API allows, one human dashboard paste per protected form (A,B); (b) switch generated forms to API-only protection: automatic filter + custom honeypot, no captcha (A); (c) reuse already-protected forms only (B O2); (d) hold until provider adds secret API (B O3). Turnstile variant (A): widget and keys creatable by Cloudflare API, secret paste still manual, so same boundary as (a).
2. Principal and workspace binding (A,B): client token/profile vs agency token + explicit workspace allowlist; never pick by name/first.
3. Form identity: one per business purpose/offer reused across variants (A,B) vs per route.
4. Provenance home: receipt at existing intake path written by integration (B O1, A agrees) vs forms.yaml authoritative.
5. Existing live forms: adopt vs replace (B, A agrees adopt; but A notes no client site uses the subroutine today, so adoption is a separate rollout question).
6. Completion evidence: read-back + deterministic tests (lock) vs authorized live marker submission (A,B).
7. Fleet scope: framework blueprints only vs per-client rollout (A,B). A reads "all workspaces using Formspark" as the framework workspace packages (landing-pages, website x3, global template, offer hubs) since no client install uses forms.yaml.
8. Extras: templates/webhooks/autoresponders out unless named (A,B).

## Pitfalls (each with remover)
- Cross-client routing (A,B): explicit binding + read-back. Duplicate forms on retry (A,B): persist ID before continuing, list-then-create by stored ID, provisioning once before parallel page assembly. Delete destroys submissions (B): never delete adopted forms. Token expiry 90d (A,B): Never expiry + rotation owner, doctor reports expiresAt. Paid-plan 403 upgrade_required (A,B): doctor checks plan before build. notificationEmails replace-whole-list (B). Docs/spec drift (B R9). CSP for challenge (B, overlap form-uploads).

## Where slots differ
- A adds option (b) API-only protection (honeypot + automatic filter) as the only path to zero dashboard steps. B did not list it.
- B adds (c) and (d). A considers (d) a non-option for delivery and (c) a sub-case of adoption.
