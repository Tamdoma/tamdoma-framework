# Spam protection boundary

## Question
Q1. The Formspark API cannot store a captcha secret key (Botpoison, Turnstile, hCaptcha, reCAPTCHA) and Botpoison has no key-management API. How should generated forms get spam protection?

### Carries
- Lock formspark-submission-mode/submission-owner (2026-09-18): two transports, one submission owner each; protected forms delivery-unverified; no live submission without separate authorization.
- Open chart form-uploads, fork botpoison-csp (CDN allowlist vs self-host).
- Operator correction 2026-10-08: "double check that, it must be available somehow?"

## Findings
- (A,B) better-than-training · OpenAPI https://api.formspark.io/public/v1/openapi.json v1.0.0, 2026-10-08: no secret/public key field anywhere; spamProtection "Can only be set on a form whose secret key for that provider is already stored, which is done in the dashboard."
- (A,B) better-than-training · https://documentation.formspark.io/api/reference.html, 2026-10-08: "The provider's secret key is not part of the API. Store it in the dashboard first".
- (A,B) better-than-training · https://botpoison.com/documentation/, 2026-10-08: only client libraries and solution verification; no key/configuration API. (A) api.botpoison.com/{v1/configurations,configurations,v1/keys} → 404.
- (A) better-than-training · https://documentation.formspark.io/setup/spam-protection.html: secret pasted per form; honeypot, spam words and automatic filter are API-settable.
- (B rebuttal) honeypot-only replaces challenge protection; needs frontend wiring; existing protected forms must not be switched silently.

## Taken
Operator 2026-10-08: "1a |"
The agent runs every API step; for a protected form it pauses once with the exact dashboard paste (secret X into form Y), then PATCHes spamProtection and reads it back before the form counts as protected. One Botpoison key pair per client, reused across that client's forms. Binding: read-back is mandatory; a skipped paste never ships as protected; existing protected forms untouched; the per-form paste is a pending human prerequisite with the operator as owner. Foreclosed: honeypot-only (1b), dashboard browser automation (1c).
