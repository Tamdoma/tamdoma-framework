---
parent_skill: dev-cf-domain-purchase
---

# Per Site

Use this route for targeted resume or repair of one `site_id`.

Resolve the site's effective `domain` block (site `domain` merged with `per_site_overrides[].overrides.domain`) and route on `domain.mode` before the registration pipeline:

- `existing`: run `prep/adopt-existing-zone` and stop; no candidate generation, availability, approval, spend gate, or registration.
- `deferred`: skip domain work for the site; write no artifacts and no state.
- `new`: run the unchanged pipeline below.

Startup state handling (registration path only):

- No `08-domain/`: start a fresh attempt using the ledger's assigned hosting account.
- `08-domain/` exists with a non-final purchase log: resume in place.
- Only `08-domain.failed.*/` exists: start a fresh attempt; do not treat forensic folders as resumable state.

Run the same per-site core as `phases/per-network`: candidate generation, availability, approval, spend gate, pre-registration re-check, registration, zone resolution, activation, and post-purchase validation.
