# Provider Maps values

## Question

1. A satellite network with a review site needs three Google values per provider: the profile link, the star rating and the review count. Where do they come from, now that the hidden blepsis browser does not reliably show the review count?
2. What is then left of the shared-browser problem in #959 (an agent's browser stays open, the next agent's headed launch is refused), and what is the smallest change that removes it?

### Carries

- Reopened from forks/browser-owner.md, whose `## Taken` says: if one live headless Maps read with the dedicated profile does not show every required value, the framework leaf is not handed and the fork reopens. The blepsis `close_tab` command stands and has landed (blepsis f7fa98d).
- Operator answer, 2026-11-08, issues/chart/fork-tool-boundary/forks/maps-route.md: "o1 | q3 yes", where o1 was a visible (headed) blepsis window for Maps, no user-agent override, no account sign-in.
- Operator, 2026-12-02, during headed probes: "test in the backgroun", "this is annoying".
- Operator, 2026-12-10: "Can we use less code than needed, and can we actually remove redundant code that is causing these problems? Think about that first before cramming new code on."
- Session signposts: forks/signposts-2026-12-10.md (1a fix it where it is made and delete guards, 2a, 3a a settled rule stays unless evidence shows its reason does not apply, 4a).
- Landed 2026-12-04: a worker of `arch-discover-providers` may run only the commands in its `worker_contract` (SKILL.md), hook-enforced. `blepsis eval` was removed from that list for lack of a proof (#1020). Binding decisions: issues/chart/research-isolation/forks/bash-route.md `## Taken`.
- A failed or partial read never becomes null or 0, and an ambiguous identity halts (maps-route.md, binding avoidance mechanisms).

## Findings

Returns: slots/maps-values-A.md, -B.md, -C.md, merged in -merged.md, rebuttals -rebuttal-B.md and -rebuttal-C.md.

- Hidden browser, real dedicated profile, 2026-12-10: rating and profile link show, the review count is missing on 2 of 3 places, the same places on every repeat. Google's "See more" opens a sign-in prompt. No user-agent override was tried: the operator's 2026-11-08 answer rules it out, so that step of browser-owner.md `## Taken` is dropped.
- A, B and C each picked DataForSEO with no browser, blind. B and C first picked the existing `business-info` command and moved to the Maps search on the Good Gene result.
- `arch-discover-providers` is the only skill that launches the shared browser headed, and the only one with a `worker_contract` (A,B,C).

## Charting proofs

Budget: --max-cost at most 0.10 per call, about $0.04 spent in all. Reason: one smallest call per question. Standing approval (operator, 2026-11-23, 3b). Identity: framework repo DataForSEO login. Script: direct/probe/maps-probe.ts, which calls the integration's own `runPaidBatch` with the Maps endpoint. Date 2026-12-10, API v3.

- P1 hidden Maps read. `blepsis open_tab`, `navigate`, `eval`, `snapshot`, `click 'button[aria-label="See more"]'`, `close_tab`, `quit` on Michigan Foot & Ankle Center, Zingerman's Delicatessen and Good Gene. Result: as in Findings. Cleanup: own tabs closed, the browser A started quit, no process left. limits: three places, Chrome 158, this machine.
- P2 `business-info` (direct/probe/ok.json, none.json): Good Gene and a made-up name both answer 40102 No Search Results, charged $0.0054, exit 1. The other two answer.
- P3 `serp/google/maps/live/advanced` (direct/probe/maps.json, maps20.json): every question answers 20000 at $0.002. Good Gene is the only result of its question. A made-up name returns 23 other businesses. `depth` 20 returns 20 results, 38 KB, against 100 and 157 KB. limits: US, English.
- P4 the exact form the leaf uses: `location_name` "United States", `language_code` "en", `depth` 20 (direct/probe/maps-name.json, deli.json). 20000, $0.002 each. Answers kept in direct/probe/deli/: "delicatessen in Ann Arbor, Michigan" 20 results with Zingerman's 4.5 and 7065 first; "Zingerman's Delicatessen, Ann Arbor, Michigan" one result.
- P5 no reviews: Arbor Foot Clinic has `rating: null` in the answer, and its Maps page (hidden browser) shows no rating and no reviews. In P3 and P4 every listing has either `rating: null` or a rating with both a value and a count. limits: one page looked at.
- P6 profile link form: `build-providers.ts` `gbpUrlInvalid` accepts `/maps/search/?api=1` with nonempty `query` and `query_place_id` (code read).
- P7 missing key: the integration's `dataforseoCredentials` and profile check refuse and name the env variable before any call (code read, kept test in integrations/tests/dataforseo.test.ts).

## Taken

A's picks under Full autopilot, 2026-12-10, not operator words: 1a 2a.

- 1a: a new `maps` command in `integrations/dataforseo/` on `serp/google/maps/live/advanced`, and arch-discover-providers reads Google through it with no browser.
  - One question per review city, "<client.industry> in <target_city>, <region>", finds the providers with their three Google values, website and city. This replaces WebSearch as the way providers are found; WebSearch keeps finding facts. It is a contract change: which providers enter a city can change (C).
  - A business the city answer does not hold, the client first of all, gets one question by name, "<name>, <target_city>, <region>".
  - `no_listing` means exactly: the question by name ran and no result is that business, judged by website or address as well as name (B,C). A result that could be two businesses halts.
  - `rating: null` in the answer means no reviews: rating null, count 0, outcome `profile`. A rating without a count halts (B,C).
  - The profile link is `https://www.google.com/maps/search/?api=1&query=<name, city>&query_place_id=<place_id>`. `build-providers.ts` and every schema stay.
  - Each day's questions and answers live in `<output_path>/maps-answers/<YYYY-MM-DD>/`, so a retry the same day costs nothing and a later one reads fresh values; `observed_at` is the answer's own date (A,C).
  - The Maps questions run before WebSearch, so a missing key halts first, with no extra credential check.
  - The hook's `<text>` and `<url>` command slots go, since only the browser commands used them.
- 2a: no blepsis code. `browser-automation.md` tells an agent to open its own tab and close it with `close_tab`; headed `launch` and `quit` are the operator's. Nothing enforces closing (C).

Reason: the measurements, signposts 1a (fix where it is made, delete the guards) and 3a (the rule's reason no longer applies), and the operator's "use less code". It replaces the operator's 2026-11-08 "o1" (a visible window) and that chart's rejection of DataForSEO: o1's reason was that only a visible window showed the count, and the integration was added on 2026-11-14.

Rejected: 1b `business-info` (a real listing and a made-up name answer alike), 1c the visible window (on the operator's screen, shares one browser, #1020 saw the panel missing), the hidden own tab of browser-owner.md 1e (no count), an optional count (it breaks rating ties), Places API (a second vendor), 2b an owner record (guards a block no agent can reach).

This supersedes browser-owner.md `## Taken` items 3 and 4. Its item 1, `blepsis close_tab`, landed and stands.

Recorded only: `write-network-link-plan/subroutines/connectors/blepsis-verify.md` reuses a tab from `list_tabs` that may be another session's (B).

Standing dissent: none.

Drawing of 1a:

```
1a  city ──> one search ──> all businesses, stars, counts
```

Addition 2026-12-10 (A, not operator words), after the leaf reviews (slots/leaf-maps-review-B.md, -C.md): the worker reaches the Maps search through one script of its own skill, `scripts/maps-search.ts`, not through the integration command by hand. The script writes the questions, runs the command and prints each business in the form the observations file takes, so the model only decides which results are the providers. Reasons: the integration takes any path on the machine, which the worker's path rule forbids (B); a lookup that finds nothing exits 1 with no file the worker can find (B,C); the country, website, link and date each have one right answer that the worker would otherwise work out by hand (B,C). Signpost 1a, and the operator's rule that a script decides only what has one right answer.
