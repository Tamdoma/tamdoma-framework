# Merged map: site-identity

Sources: map-A.md, map-B.md, map-C.md (blind). Evidence tier better-than-training, inspected 2026-11-01. A checked after the blind maps: init.ts:128 hashes the whole config and site-draws.ts:468-473 seeds every draw from it; the only non-dist files carrying today's fixture names are sites/site-{1..4}/04-content/chrome.json (not_found body, return_link, footer_line); page bodies and briefs carry none (grep); chrome is a model-written prep output (write-satellite-content subroutines/phases/prep.md "write one chrome.json per affected site", chrome-copy-instruction.md); the last full content re-record was 11 sonnet batch sessions (commit 2674f4dbe1).

## Fork 1: fixture names and recordings

Options:
- 1a (A, revised; B partly): keep the control config unchanged so the seed stays put; names become the titles. Re-record only the model stage whose recording carries the name: chrome.json for the 4 sites through the real chrome step, under a bounded grant. Rebuild 07-build dists and renderer expectations deterministically. Keep page-body recordings, recording the investigation (no body or brief carries the name). Cost: one small paid model launch, so the chart waits on an operator grant.
- 1b (B): re-record every name-dependent content stage (chrome, pages, judgments), since the persona is a model-facing input of the whole weave. Cost: about the 11-session weave again, larger grant.
- 1c (C): keep every recording, run the fixture to learn what turns red, fix only deterministic tests, state the persona/chrome/dist disagreement as a known gap. Cost: none paid; knowingly reuses a recording whose input changed.
- 1d rejected (A original 1a, 1c; B, C): set working_title or override to today's names. Any config edit changes config_hash and reseeds every draw (init.ts:128, site-draws.ts:468-473, :682), invalidating far more recordings. A withdrew this after B and C's evidence.

Agreed (A,B,C): homepage chain untouched (seed personas committed; R:708 copies the seed; G23 grant consumed). Bookstore untouched (asserts cells and identities, never calls init). Determinism check D13 compares run1 with run2 only.
Agreed (B,C): phases/pools-test.ts:66-76 C4 asserts a frozen name-topic word in every drawn name; site-2's title has none, so C4 must apply only to drawn names (C). network-plan.test.ts:959 asserts a no-override site keeps its generated name (C).

## Fork 2: default mechanics (corrections to the carried lock)

- Kept names (A,B,C): do not fold the title into business_name_override; site-draws.ts:548-557 and network-plan.ts:688-690 would halt every already-planned network, and generate-persona.ts:321 halts on override disagreement. Carry working_title as its own EffectiveSite field.
- Recorded-persona preservation (B, C partly): today kept-name loading runs only in update mode with a snapshot (site-draws.ts:503,511,532). A pre-cycle replan of an already-planned network would rename it under the default. Preserve any recorded persona name before applying the default.
- Clash refusal at init (A,B; C as Q1): plan refuses clashing configured names (site-draws.ts:749-768, businessNamesClash generate-persona.ts:586-598), and a refusal after init is a dead end (init.ts:141-146). Init refuses a no-override site whose title fails the persona rule or clashes with another site's title or override, reusing those two functions. Placement on the fresh path before any write (C: near init.ts:181, before :212; B: after existing-ledger handling, before fresh-init mutations).
- Reservation order (B vs C): B reserves every eligible title before drawing (excluding kept sites' unused titles), so a drawn name can never take a later site's title and order cannot change outcomes. C reserves a title only when allocated (:797), never pre-seeded.
- Fallback key (C vs lock): the lock keeps a drawn name for a failing title on a pre-change ledger. C: fall back only for a site with a recorded persona or snapshot; a site with neither fails the preview naming the title, because sites added in update cycles bypass init's check and a silent fallback recreates #512. A's proposal: fall back to a draw only on a pre-cycle ledger (config hash locked, so it can only be a pre-change ledger); a site added in an update cycle (config editable) fails naming the title and rule. Result carries a reason for the plan log. Ledger-less preview consumers (build-pools.ts:824, dilutor-fit.ts:111) must not turn a title problem into a pool failure (C).

## Fork 3: tests with failing titles (A,B,C)

init.test.ts:38, network-plan.test.ts:60, one-client-link-e2e-runner.ts:137 (and appended-page-records-e2e.test.ts base config, C to verify) run init or plan with lowercase titles. Capitalizing alone fails: "Site-1 Fixture" clashes with "Site-2 Fixture" (B, direct probe). Give valid, distinct titles. Leave render, audit, gate, discard, deploy fixtures alone (B,C). Keep the legacy-draw proofs at network-plan.test.ts:2155,2193,2211 meaningful: they must still exercise a draw (B).

## Pitfalls

- Name pools become fallback-only; do not delete them (C).
- Title length 64 and character class exclude colons and accents (C); the init error names the rule.
- No check compares recorded content text with persona name (A,C), so fixture disagreement passes silently.

## Where slots differ

1. Fork 1: 1a (A) vs 1b (B) vs 1c (C).
2. Reservation order: B vs C.
3. Fallback key: C vs lock; A's pre-cycle proposal.
