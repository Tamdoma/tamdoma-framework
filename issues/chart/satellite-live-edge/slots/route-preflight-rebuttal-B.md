# Rebuttal, slot B: route-preflight

Disagreements only. Code read at the working tree on 2026-11-24, paths under `.claude/skills/dev-cf-domain-purchase/` unless stated. Tier is better-than-training (inspected code) unless a point says otherwise. No Cloudflare API call, no `.env` read, no other slot's notes opened.

## D1. Q2 (b): two of its three reasons are wrong on the code

I hold (a). The price risk inside one run is small and I do not argue from it. I argue from what the per-site read does when things fail.

Wrong: "a second call inside the post-spend loop adds a mid-run outage point after sites already billed (C)". A failed per-site read does not stop the run and leaves no state.

- `scripts/purchase-domains.ts:430-437`: a failed read throws `CF_REGISTRAR_OUTAGE`, `CF_REGISTRATION_NETWORK_FAILURE`, `CF_REPLY_UNREADABLE` or `PLANNED_DOMAIN_UNAVAILABLE`.
- `:326-340`: none of the four is in `RUN_SCOPED_HALTS`. `:503-504`: the site is recorded failed in the outcomes and the loop continues. No log is written, because the `registering` log is written later at `:460`.
- So the read is the safe place for an outage to land. Remove it and the first call an outage meets at each site is the registration POST, after the `registering` log exists. That leaves a site that needs reconciling. The read costs nothing when it fails. The POST does.

Wrong: "same read twice seconds apart (A,C)". That is true for site 1 only.

- `test/fixtures/recorded/registration-status-succeeded.json:9` and `:16`: one registration took 10 s (`created_at` 12:49:25, `updated_at` 12:49:35, recorded 2026-11-11).
- The loop is serial. Site N's POST comes at least N times 10 s after the preflight, and up to N times 75 s with the poll budget. The gap grows with network size. The per-site read keeps it at zero for every site.

Missing cost of (b): it needs a second definition of the work set.

- The preflight's set excludes every site that has a log file (`scripts/check-domains.ts:40-44`, by `existsSync`).
- The loop still POSTs for a site whose log is `planned` or `approved` (`purchase-domains.ts:410-411`: "pre-POST artifacts; the fresh path overwrites them").
- Under (b) that site reaches the POST with no quote. C's fix keys the exclusion on log status, which makes the purchase preflight differ from init and `check-domains.ts` (signpost 3a). Under (a) the per-site read covers it and `checkEarlyDomains` stays as it is.

The diff also points to (a). (a) adds one call before the loop and leaves the loop that registered gill's 10 domains unchanged. (b) rewires where the cap check and the log's `approval.registration_cost` get their price, in the one path charting cannot observe (signpost 7a, no purchase).

Tier for the doc reason, better-than-training primary doc, read 2026-11-24: "Use `POST /domain-check` immediately before calling this endpoint" (https://developers.cloudflare.com/api/resources/registrar/subresources/registrations/methods/create/).

## D2. Max-age fallback (C, missed option under Q2)

Wrong direction. It adds a clock branch to the money path. One side of the branch runs rarely in production, and its test needs a faked clock. It keeps the call and adds a rule for skipping it.

## D3. "`SecretHalt` is not in `RUN_SCOPED_HALTS` (A,B,C)" is mis-attributed and reads wrong

Mis-attributed: I did not state it. It is also incomplete in a way that misleads. A reader takes "not run-scoped" to mean the loop continues. It does not.

- `purchase-domains.ts:426`: the token is resolved inside the loop. `_shared/libraries/secret-env/index.ts:60` throws `SecretHalt("MISSING_ENV", ...)`.
- `SecretHalt` is not a `DomainPurchaseHalt`, so the catch rethrows it at `:506` and the run aborts. The CLI then reports `site_outcomes` as empty (`:583`, `:593`).

The correct statement is stronger for Q1 (a): a missing token for a later account aborts the run after earlier sites are bought, and the report lists no site outcomes.

## D4. "Existing-mode sites need no token here: pass only pending `new` sites (C)"

Wrong fix. `checkEarlyDomains` takes a ledger and a config, not a site list, so "pass only `new` sites" means a mode filter or a filtered ledger view that init and `check-domains.ts` do not use (signpost 3a).

- `libraries/early-check.ts:74-77`: the work set has no mode filter. `:88-111`: a token is read for every site's account. `:119`: the domain-check itself is sent for `new` sites only.
- The token is needed on this route anyway. The domain-ready command, the next step in `subroutines/phases/per-network.md`, reads the zone for those accounts.

Halting before any spend on a token the route needs one command later is the all-or-nothing property Q1 (a) is for. Leave the function unchanged.

## D5. "C refines: the exclusion keys on log status, not existence"

Wrong as a general rule. It is needed only under Q2 (b) (see D1). No current writer produces a `planned` or `approved` log: `purchase-domains.ts` writes `registering` (`:460`), `registered` (`:150`) and `failed` (`:163`) only. The refinement guards a state that no new walk reaches, and signpost 8a covers the old ones.

## D6. One-time per-account onboarding check (C, missed option under Q1)

Wrong direction. It stores "this account was verified" as a fact about an outside system that changes without telling us (a card expires, a default method is removed). That is a stored copy that ages, which signpost 1a rules out, and it adds a step and a field. The first POST stays the only truthful sensor, at zero spend.
