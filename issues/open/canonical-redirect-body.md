# Seeded Issue

## User Intent Snapshot

When a website go-live needs to redirect a non-canonical host to the canonical one (the universal "send `www` to the bare domain" case, and the norm when replacing an existing site), the deploy skill's built-in canonical-redirect step must actually create the redirect at the hosting platform. Today it cannot: the helper sends a request body the platform rejects, so the redirect creation fails the first time it is genuinely exercised. The operator needs the built-in redirect to work so go-live is push-button, instead of having to create the redirect by hand outside the framework.

## Observed Symptom

The canonical-redirect helper (`createCanonicalRedirect`) issues a `PUT` to the zone's dynamic-redirect **phase-entrypoint** endpoint with a JSON body that includes `name`, `kind`, and `phase` alongside `rules`. The platform's phase-entrypoint update accepts only `{ rules }`; the extra fields are rejected with `unknown field "kind"`, so the call fails. Because the helper only runs when at least one non-canonical host is present (it short-circuits to `skipped_no_redirect_hosts` otherwise), the defect stays dormant on single-host launches and surfaces only the moment a real redirect is required — i.e. exactly when replacing a live site and pointing `www` at the bare domain. On this launch the redirect had to be created by a direct, corrected API call (body `{ rules }` only) outside the skill.

## Expected Behavior

The canonical-redirect helper should send a body that matches the phase-entrypoint update contract — the rules array only (plus any field the endpoint actually accepts) — and successfully create/replace the dynamic-redirect entrypoint so the non-canonical host issues a 301 to the canonical host with path and query preserved. A go-live that includes a non-canonical redirect host should complete its redirect step without manual intervention.

## Violated Intent

The deploy skill advertises that go-live "writes the canonical redirect" as part of a safe, operator-confirmed cutover. That contract is unmet: the redirect-writing code targets the correct endpoint but with a payload shaped for a *different* operation (creating a standalone ruleset, which carries `name`/`kind`/`phase`) rather than updating a phase entrypoint (which carries only `rules`). The advertised capability is non-functional on its first real use.

## Why This Is Systemic

- The defect lives in a **shared deploy-skill helper** reused by every blueprint that performs a go-live with a canonical host, not in any one project's configuration.
- It is **masked by a test gap**: the test double for the entrypoint endpoint returns success without validating the request body, and the only redirect test exercises the zero-host skip path — so no test ever asserts the mutation payload against the real contract. The bug is therefore reproducible on every project and invisible to the suite.
- It triggers on the **common case** (redirect `www` to the bare domain when replacing a site), so it will recur on essentially every real launch until fixed.

## Broken Systemic Contract

The canonical-redirect helper is contracted to create a working host-redirect at the hosting platform through the platform's API. It violates the platform's **phase-entrypoint request contract** by sending create-a-ruleset fields (`name`, `kind`, `phase`) to an update-entrypoint endpoint that accepts only `rules`, and the skill's own test contract fails to verify the request body it sends — so a payload the live API rejects passes the suite.

## Scope Of The Problem

In scope (systemic):

- The request body the canonical-redirect helper sends to the dynamic-redirect phase-entrypoint endpoint.
- The test coverage that should have caught the payload mismatch (assert the request body, exercise the populated-redirect-host path, not just the skip path).

Out of scope (incidental, local):

- The one-off, hand-built redirect created outside the skill for this specific launch. That manual remediation is evidence the helper is broken, not the work to be done.
- The broader go-live cutover gaps captured separately in `issues/open/go-live-cutover.md` (unsatisfiable smoke gate, greenfield assumption, non-atomic attach). This seed is the narrow, immediately-actionable payload fix; that seed references the same defect at the contract level.

## Recommended Direction

1. Correct the helper's request body to match the phase-entrypoint update contract — send only the fields that endpoint accepts (the `rules` array, plus a description if supported), dropping `name`/`kind`/`phase`. Preserve the existing rule semantics (301, `http.host eq <hostname>`, target `concat("https://<canonical>", path)`, preserve query string).
2. Decide and document whether the helper should GET-then-merge the existing entrypoint rules before PUT (to avoid clobbering any pre-existing dynamic-redirect rules on the zone) versus replacing wholesale.
3. Close the test gap: add a test that drives the populated-redirect-host path and asserts the exact request body the helper sends against the platform's accepted shape, so a future payload regression fails the suite instead of shipping latent.

## Acceptance Criteria

- A go-live whose configured hosts include a non-canonical redirect host creates the redirect at the platform without error, and the non-canonical host returns a 301 to the canonical host with path and query preserved.
- The helper's request body contains no fields the phase-entrypoint endpoint rejects.
- A test exercises the populated-redirect-host path and asserts the request body shape; reintroducing `name`/`kind`/`phase` (or any rejected field) fails that test.
- The fix holds for any blueprint performing a go-live with a canonical host, not just the originating project.

## Constraints And Exclusions

- Preserve the existing redirect semantics (301, host-match expression, path/query preservation, target canonical host); this is a payload/contract fix, not a redesign of what the redirect does.
- Do not fold in the broader go-live cutover work tracked in `issues/open/go-live-cutover.md`; keep this seed to the redirect-payload + its test coverage.
- This is a diagnosis-plus-direction seed; full planning belongs to `consult-issue`.

## Sanitized Evidence Summary

During a production go-live that needed to redirect a non-canonical host to the canonical one, the deploy skill's canonical-redirect helper sent a phase-entrypoint update request carrying create-a-ruleset fields (`name`/`kind`/`phase`) that the hosting platform rejected (`unknown field "kind"`), so the built-in redirect step failed and the redirect had to be created by a corrected, direct API call outside the skill. The skill's test double returned success without checking the request body and only covered the no-op skip path, so the malformed payload passed the suite undetected. The helper short-circuits when no non-canonical host is present, which kept the defect dormant on single-host launches and surfaced it on the first real redirect.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` (`createCanonicalRedirect` — sends `name`/`kind`/`phase`/`rules` to the phase-entrypoint PUT)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (`createCanonicalRedirect` call site in the go-live path)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (entrypoint test double returns success without body assertion; only the `skipped_no_redirect_hosts` path is tested)
- `issues/config.yaml` (grounding configuration)

## Doc/Code Tensions

- The skill documents that go-live "writes the canonical redirect," and the helper targets the correct dynamic-redirect phase-entrypoint endpoint — but the request body it sends is shaped for creating a standalone ruleset (`name`/`kind`/`phase`), which that endpoint rejects. The documented capability is contradicted by the live request contract.
- The test suite asserts the redirect helper's behavior only on the skip path and mocks the mutation endpoint without body validation, so the suite implies a working redirect contract that the live API does not honor.
