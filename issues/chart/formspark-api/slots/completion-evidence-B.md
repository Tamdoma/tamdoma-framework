# Completion evidence, Slot B

Date: 2026-10-08. Blind notes for Q1. Repository paths are relative to `/home/ivan/Work/infra/tamdoma/framework`.

## Q1. What proves a client build's forms are done?

### 1. Pick, reason and cost

**Pick: retain the September 18 lock. Complete provisioning and wiring through API read-back plus deterministic browser evidence, with delivery explicitly unverified.** This chart automates setup. It can prove the exact form ID, recorded workspace, BOTPOISON setting, selected public key in markup, receipt/declaration binding and single submission owner without adding production test leads. A receipt's `ready` status means setup verified, not delivered-to-inbox verified. Preserve the existing protected-form validation WARN rather than rename it PASS.

The evidence must include actual covered blueprint dispatch, not just the existing offer-forms model: provisioning before the first intake gate, page batches, finalize, generated artifacts, no-form zero calls, two offers with isolated IDs, and a rerun reusing them. Deterministic browser tests should verify the resulting wiring with external challenge/submission routes intercepted. Real API provisioning/read-back operations still need their authorized disposable-resource proofs and cleanup before handoff. The no-live-submission choice does not waive those proofs.

Cost: this does not prove that the stored secret matches the rendered public key, that real challenge services accept this browser/origin, that a sample passes spam filtering, or that a notification reaches its recipient. Report these limits plainly. The operator can choose to reopen the lock if those properties must become completion criteria. No live submission is authorized by this notes brief, the setup choice, or consent rules for an unprotected direct probe.

If reopened, one protected browser submission per distinct logical form would test its actual SDK path and key pairing. Confirm its uniquely marked record through the authenticated form-specific submissions list. This establishes sample acceptance under the current spam settings, not general filter accuracy. Notification delivery needs separate confirmation from the intended mailbox owner. Sending an email or seeing a stored record is not evidence of receipt. Variants still need deterministic wiring coverage because one provider submission does not exercise every placement.

### 2. Rejected options

- **O1 Require a live submission by default without changing the lock:** the recorded operator choice expressly forecloses it. Make a new operator decision before adding this requirement or executing it.
- **O2 Treat API read-back as end-to-end delivery proof:** settings cannot establish the public/secret pairing or message receipt. Keep configuration, provider acceptance and mailbox receipt as separate claims.
- **O3 Use a raw direct POST to test a protected page:** it bypasses the real browser challenge/SDK path. Do not remove protection, substitute a stub challenge or add a second submission owner to make the probe pass.
- **O4 Count offer fixtures alone as blueprint proof:** their reservation function is real, but form wiring is a model. Coverage Taken requires actual consumer dispatch and resulting artifacts.
- **O5 Treat deleting a test submission as undoing its effects:** deletion cannot retract notifications or downstream leads. No quota-refund guarantee was found in the inspected documentation. Budget accepted tests as spent quota.

### 3. Evidence, tier, source and date

**Operator, read 2026-10-08:** `issues/closed/formspark-submission-mode/chart/forks/submission-owner.md:19-21` records the September 18 deterministic-tests/delivery-unverified choice and forecloses live submissions. Its Findings at `:17` identify separately authorized endpoint and recipient as prerequisites. Current permitted Taken sections require protected setup read-back, real blueprint coverage, per-client env and stable per-purpose resource reuse.

**Better-than-training, inspected 2026-10-08:** `.claude/skills/_shared/subroutines/validation/form-integration.md:86-89` skips protected probes and caps at WARN. `:94-115` permits only a separately consented unprotected direct diagnostic; `:140-145` forbids live page submissions and email verification. `:175-186` distinguishes PASS/WARN/FAIL. These rules must change explicitly if the operator chooses live protected completion evidence.

`.claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts:21-45,69-81` intercepts SDK/provider routes and asserts a stub solution with one navigation. It proves modeled submission ownership, not real pairing. `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts:9-23` explicitly models form wiring and merge behavior.

Official sources checked 2026-10-08:

- [API reference](https://documentation.formspark.io/api/reference.html): captcha secrets stay outside API responses; selecting BOTPOISON requires a stored secret. Reading submissions needs `submissions:read`; deleting one needs `submissions:write`. Quarantined spam cannot be deleted early and yields conflict. Template preview sends nothing.
- [OpenAPI](https://api.formspark.io/public/v1/openapi.json), fetched anonymously in memory: `GET /forms/{formId}/submissions` excludes spam and deleted records. Returned fields are `id`, `formId`, `data`, `createdAt`, with no inbox-receipt evidence. Deletion returns 204; quarantined spam can return 409. No authenticated provider call was made.
- [Spam protection](https://documentation.formspark.io/setup/spam-protection.html): real Botpoison integration uses a public key in the page and a secret in form settings. Empty, failed-challenge and honeypot submissions are not saved/notified/counted. Automatic filtering can hold submissions as spam. One successful sample cannot establish future filter behavior.
- [Limits and plans](https://documentation.formspark.io/troubleshooting/limits-and-plans.html): accepted submissions spend workspace quota; spam rejects do not. Quota exhaustion can hold delivery. No deletion refund is stated.
- [Notification settings](https://documentation.formspark.io/dashboard/email-notification-settings.html) and [email reception](https://documentation.formspark.io/troubleshooting/email-reception.html): notification recipients/settings and mailbox filtering affect receipt. Therefore provider storage alone cannot prove inbox delivery.
- [Token scopes](https://documentation.formspark.io/api/api-tokens.html): reading/deleting submissions adds permissions across visible member workspaces. The carried workspaces:write requirement is stale after account-binding's provenance reshape removed agent workspace creation. Do not add it back through this fork.

No practitioner recommendation or model-memory claim substitutes for the operator lock and inspected behavior.

### 4. Pitfalls and what removes each

- **R1 Completion silently overclaims delivery:** reports distinguish setup verified, deterministic wiring verified and delivery unverified. Protected WARN is an expected limit, while failed read-back, provenance or wiring remains a failure.
- **R2 Mock test mistaken for real API or blueprint evidence:** retain fixtures as regressions and record the actual provisioning/dispatch proof separately, including IDs, identity reference without secrets, results and cleanup.
- **R3 Reopened live test creates duplicate leads on timeout:** authorize exactly bounded sends with unique run markers per form. Reconcile the form-specific paginated record before considering another send. An ambiguous result halts rather than blindly repeating a submission.
- **R4 Live test leaves provider data:** if chosen, record only exact test-created IDs, delete those IDs and verify absence with authenticated form-specific reads. Name the quarantine-conflict owner/action beforehand. Normal listing excludes spam, so absence there cannot prove no quarantined record exists. Failed cleanup is recorded, not called success.
- **R5 Test reaches a client inbox or CRM unexpectedly:** if reopened, the grant names form endpoints, recipients, downstream effects and test count. The operator owns mailbox confirmation and any mailbox/downstream cleanup. Do not change recipients or disable integrations merely to hide test traffic.
- **R6 A sample passes while the claim covers all forms/placements:** test each distinct logical form for live acceptance if selected, and deterministic wiring for its placements/variants. Report the tested browser/origin, date and sample limits.

### 5. Questions this fork does not ask

- If live testing is selected, is completion provider acceptance only, or also confirmed receipt at every intended notification recipient? API read-back cannot answer the second.
- Who owns notification configuration and mailbox confirmation for new forms? Their exact values and proof cannot be inferred from a successful creation response.
- If a test becomes quarantined, what authorized owner action proves its state and eventual cleanup, given API listing exclusion and deletion conflict? Settle this before choosing a disposable live-proof contract.
