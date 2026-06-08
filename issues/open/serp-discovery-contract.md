# Seeded Issue

## User Intent Snapshot

The operator wants the backlink audit's competitor-discovery step to actually run against the live Ahrefs SERP API — discovering real SERP competitors for the target's top service clusters — instead of dying on a malformed external request. Discovery should return competitors (or a clean empty set), not an API error, so the audit can include competitor benchmarking.

## Observed Symptom

In the audit pull phase (API mode), the competitor-discovery step halts with a SERP API error: the SERP endpoint it calls returns HTTP 404 for every queried keyword. As a consequence the competitor pull and the competitor-inclusive normalise never execute and the audit is forced to target-only. The target-side pulls and the API quota already spent are unaffected.

## Expected Behavior

Competitor discovery issues a request whose endpoint path, request parameters, and response parsing all match the live Ahrefs v3 SERP API, passes a valid country **code**, and returns discovered competitors (or an empty set with recorded exclusions) without an API error — letting the pull phase continue into competitor pulling and the competitor-inclusive normalise.

## Violated Intent

The discovery step is supposed to hold a faithful contract with the external SERP API: the endpoint it names must exist, the parameters it sends must be valid for that endpoint, and the response shape it parses must match what the endpoint actually returns. It is also supposed to map audit inputs to the API's parameter vocabulary correctly. Both promises are broken: the named endpoint does not exist at the documented path (and the responding path returns a differently shaped payload than the parser assumes), and the request derives its geographic parameter from an SEO "location token" (a city/region name) rather than from a valid country code.

## Why This Is Systemic

This is not a one-off data glitch; it is a defect in a shared subroutine's contract with a third-party API. Any run of this audit in API mode hits it deterministically, because the broken endpoint, parameter mapping, and response assumptions are baked into the subroutine definition itself. Two distinct contract faults converge in the same surface: (1) a stale/incorrect external-API request/response contract, and (2) a vocabulary conflation in which a domain concept used for one purpose (location tokens for anchor/geo analysis) is fed into an API field that means something else (a country code). Both are reproducible properties of the contract, not of any particular target site.

## Broken Systemic Contract

The competitor-discovery subroutine's external SERP contract is wrong on two counts:

1. **Endpoint/response contract drift** — the hard-coded SERP endpoint path does not match the live Ahrefs v3 API, and the response shape the procedure parses (a flat "top organic candidates" list keyed on selected fields) does not match the live endpoint's actual payload. A correct fix is not a URL swap alone; the request schema and the response parser must be realigned to the live endpoint together.
2. **Input-to-parameter mapping** — the request's country parameter is resolved from the target's location tokens (city/region names) when no explicit country is set. The API's country parameter requires a country code. A location token must never be used as a country code; the default must be a valid code (or an explicit country field), independent of the endpoint fix.

## Scope Of The Problem

In scope (systemic):
- The competitor-discovery subroutine's contract with the live Ahrefs SERP API: endpoint path, request parameters, and response parsing, realigned as one coherent unit against the live endpoint.
- The mapping of audit inputs to the SERP request's country parameter: use a valid country code (explicit country field or a safe default), never a location token.
- Any contract-level documentation in the subroutine that asserts the wrong endpoint, parameters, or response shape.

Out of scope (excluded):
- Re-running or repairing the specific in-flight audit run that surfaced this; its target pulls and spent quota are reusable as-is.
- Broader competitor-selection heuristics (filters, dedupe, ranking) that are already correct and unrelated to the API request/response contract.
- One-off manual endpoint substitution as a permanent fix without realigning the response parser and parameters.

## Recommended Direction

Realign the discovery step to the live SERP API as a single contract unit:

1. Verify the live Ahrefs v3 SERP endpoint path against current Ahrefs API documentation, then update the subroutine's endpoint, request parameters, and response parser together so the parsed candidate list matches the live payload shape.
2. Replace the country-parameter resolution so it sources a valid country code — an explicit discovery country field when present, otherwise a safe default code — and never falls back to a location token. Keep location tokens reserved for their existing geo/anchor analysis role.
3. Update the subroutine's SERP-endpoint-contract documentation and any cited request/response fields to match the corrected live contract, so the doc and the live surface agree.
4. Add a guard/test that exercises the discovery request against the documented contract (offline-simulated per the skill's testing convention) so endpoint/parameter/response drift is caught before a live run.

## Acceptance Criteria

- Running the audit pull phase in API mode reaches competitor discovery and returns discovered competitors (or a clean empty set with recorded exclusions) without a SERP API error, allowing the pull phase to proceed into competitor pulling and the competitor-inclusive normalise.
- The discovery request sends a valid country code; with no explicit country configured, it uses a safe default code rather than a location token.
- The subroutine's documented endpoint, request parameters, and response parsing match the live Ahrefs v3 SERP API and each other.
- The fix is contract-level and deterministic across targets, not a per-run manual patch.

## Constraints And Exclusions

- Treat the endpoint, request parameters, and response parser as one coherent contract; do not change the URL without realigning parameters and parsing.
- Preserve the existing, correct discovery logic (cluster selection, filters, dedupe, exclusions, discovery cap) unchanged.
- Do not reuse location tokens as a country code anywhere.
- Exclude one-off remediation of the run that exposed the defect.

## Sanitized Evidence Summary

- During the audit pull phase, competitor discovery issued a SERP request to an endpoint path that the live API does not serve, returning HTTP 404 for every queried keyword and halting discovery; the responding live path also returns a differently shaped payload than the procedure parses.
- The same request derived its country parameter from a location token (a city name) instead of a country code, an invalid value for the API's country field independent of the endpoint fault.

## Grounding Anchors

- issues/config.yaml
- .claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md
- .claude/skills/test-audit-backlink-portfolio/SKILL.md

## Doc/Code Tensions

- `analysis/competitor-discovery.md` "SERP Endpoint Contract" and procedure step 6 document the endpoint as `GET https://api.ahrefs.com/v3/keywords-explorer/serp-overview`. The live Ahrefs v3 API returns HTTP 404 for that path (observed during the pull run); a different path responds with a `positions[]`-shaped payload that does not match the doc's `select=position,url,title` "top organic candidates" parsing. The documented request/response contract diverges from the live API. (diverged)
- The same leaf resolves the request `country` field as `manifest.discovery.country || manifest.target_site_tokens.location_tokens[0] || "us"`, which conflates the SEO "location token" vocabulary (city/region names) with the SERP API's "country" parameter (a country code). The doc's own parameter contract is internally unsound: `location_tokens[0]` is never a valid country code. (diverged)
