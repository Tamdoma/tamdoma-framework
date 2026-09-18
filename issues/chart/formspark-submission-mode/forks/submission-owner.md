# Submission owner

## Question
Q2. Keep the two modes (static, ajax) with exactly one submission owner each, or standardize every generated form on AJAX?
Q3. What counts as a validated protected form: deterministic browser tests with delivery unverified, or an explicitly authorized live submission?

### Carries
- Open leaf `forms-declaration-route` owns declaration location and merge semantics.
- Consumer workaround: renamed attribute `data-botpoison-key`.

## Findings
- better-than-training (B): Botpoison SDK source, unpkg @botpoison/browser@1.0.0 dist/index.mjs, read 2026-09-18. Native submit after challenge, so two owners always double-submit.
- better-than-training (both): Formspark AJAX docs (documentation.formspark.io/examples/ajax.html) show explicit challenge + `_botpoison` field with no SDK attribute.
- better-than-training (B): MDN Access-Control-Expose-Headers. Status header is not browser evidence.
- better-than-training (both): `form-integration.md:78-108` no-live-probe rule.
- Q2 recommendation (both): keep two modes, one owner each, validator rejects mixed markup. No new schema field.
- Q3 recommendation (both): deterministic tests, no live probe by default. A live submission needs a separate operator authorization naming the endpoint and recipient.

## Taken
Operator 2026-09-18: "2a | 3a"
Two modes, one submission owner each, validator rejects mixed markup. Validation is deterministic browser tests with delivery unverified. Foreclosed: AJAX-only, live submissions.
