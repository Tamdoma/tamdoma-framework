# maps-route, slot A notes (2026-11-08)

## Q1 Which path reads Maps profile facts, and what does a failed read do?

### Pick: one deterministic read script over the blepsis connector, owned by arch-discover-providers, with typed outcomes

`arch-discover-providers` gains `scripts/read-maps-profile.ts`. Given a provider name and city, it drives `blepsis` (Tier 1, `connectors/browser-automation`) in a hidden browser it launches with blepsis's dedicated profile, loads the robots-allowed `https://www.google.com/maps/search/?api=1&query=<name, city>` page, and prints one typed outcome as JSON:

- `found`: candidate listing(s) with displayed name, address, place id, rating, review count, the profile URL in the build-accepted form `https://www.google.com/maps/search/?api=1&query=...&query_place_id=<id>`, and the read URL plus timestamp for `source_url`/`observed_at`.
- `no_listing`: Maps rendered its results view and it holds no listing. Only this outcome may become `null`.
- failure, exit non-zero with a named code `MAPS_READ_FAILED: <reason>` (blepsis missing or not launchable, consent wall, captcha or unusual-traffic page, timeout, unrecognized page layout). The worker stops the step with that code; it never writes `null` for a failed read.

The worker keeps the judgment the script cannot make: it confirms which candidate is this provider in this city (a wrong listing is worse than none, search-providers.md step 6), and records an unconfirmed match as `null` with the reason in the observation. `search-providers.md` names the script as the one path for Maps facts and states that a failed read halts the step. WebSearch stays the discovery tool for provider names, websites and facts.

Reason: the rule (orchestrator.md Browser Access Tier 1) already says rendered pages go through the connector; the step was missing a named producer for its required output (map Systemic class 4). A script makes the read reproducible and testable at its boundary, keeps the worker from improvising browser control, and gives one place where "read failed" and "no listing" are told apart (signposts 5a, 6a). It costs nothing per run (3a) and needs no shared credential.

Cost: one script plus tests, one subroutine edit, a typed halt in the build or step; Maps layout changes break the read loudly (by design) and need a script repair; the read depends on blepsis being installed and launchable on the consumer machine, which the connector already requires.

### Rejected

- Agent-driven blepsis ops (navigate/eval/snapshot by the worker): satisfies Tier 1 but leaves extraction and failure classification to model improvisation per run, the exact place the silent `null` crept in.
- WebSearch-only with a narrowed contract (profile may be `null` when search does not surface it): removes the browser reach but ships silent wrong output. A competitor with no captured rating falls into the ranking null-tail (`build-providers.ts` ranking) and review pages lose the profile-link credit path (`content-weaver-contract.ts` googleForm). The operator rejected exactly this data.
- Google Places API: the sanctioned data API, but it needs a billing-enabled Google Cloud key per consumer and puts recurring spend on normal runs; 3a forbids that unless the operator opts in per run. Possible later as an operator opt-in; not the fix.
- `/maps/place/` page reads: Google's robots.txt disallows `/maps/` except listed paths; `/maps/search/` is allowed, `/maps/place/` is not. The script loads only the allowed search form.

### Evidence

- better-than-training, google.com/robots.txt fetched 2026-11-08 with an honest client: `Disallow: /maps/`, `Allow: /maps/search/`, no Allow for `/maps/place/`. Changed: the read uses the search API URL form, which the build already accepts.
- better-than-training, repo: search-providers.md step 6 requires the two URL forms and confirmation; build-providers.ts `gbpUrlInvalid`, `assertGbpValid` (halts `PROVIDERS_GBP_INVALID` on other forms), ranking null-tail for `google_rating`, `CLIENT_NOT_RANKABLE` when the client has no rating.
- better-than-training, repo: content-weaver-contract.ts `googleForm`: Google rating/review figures credit only through the provider's own profile link; a provider without a profile falls back to naming a source host.
- better-than-training, repo: connectors/browser-automation.md ops (`launch`, `open_tab`, `navigate`, `eval`, `snapshot`, `wait_for_selector`, `stop`); `blepsis --help` shows `launch` starts a hidden browser by default.
- model-knowledge, with the robots fetch as the only search run: local-SEO tools at scale use the Places API or paid SERP APIs; Google's Terms treat automated access against robots.txt as abuse. No practitioner source read this session.

### Pitfalls and what removes each

- Consent wall in EU locales on a fresh profile: a named failure, never `no_listing`; the free charting proof shows what the page returns from this machine.
- Layout change: the script's extraction failing is a named failure, proven by the leaf's own test with a recorded page that lacks the expected markers.
- Unusual-traffic or captcha after many reads: one read per provider, sequential, failure halts; no retry loop beyond the external-call retry rule.
- Wrong listing: the worker confirms by name and city; ambiguous stays `null` with a reason, which is the existing rule.
- Recorded test input: the leaf's tests replay committed page captures from one real read (standing design recorded-output rule), no live read in `checks`.

### Open question

- Should the step halt the whole network-research phase on one failed read, or continue other providers and halt at the end with every failure listed? Listing all is kinder to reruns; either way nothing is written as `null`.

## Proof plan

p2 (free, now): `blepsis launch`, `open_tab`, `navigate` to one public business's `/maps/search/?api=1&query=` URL, read the final URL, title and the rating/review/place-id markers with `eval` or `html`, `stop`/`quit`. Record command, date, result, cleanup and limits (one business, one locale, one moment).
