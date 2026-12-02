# A notes: satellite-truth (blind, written before reading B or C)

## Q1 provider-site URLs (#998, #999)

- Pick: a, with the drop done inside `build-pools.ts` `assertCitationsAccepted` as one more rejection reason that drops with a `POOLS_EVIDENCE` line (the `error-page:` branch shape), never a halt. Reason: the defect is split truth (map L2). Two matchers answer "is this the provider's site" differently (`content-weaver-contract.ts` `urlHost` exact, `build-providers.ts` `matchField` subdomain-aware), and the earliest stage that knows the URL never asks. Dropping at the source removes the class: dilutor fit, topic-facts and briefs never see a provider URL, so no stage downstream needs its own veto. Cost: build-pools reads `providers.json` (built earlier in the same finalize, `SKILL.md` step order 5 before 6); one shared matcher function moves out of `build-providers.ts`.
- Rejected b: it keeps provider URLs in `citations.json`, so topic-facts can still excerpt competitor pages and a third stage (preview, freeze, assembly) carries the rule. More sites, same fact.
- Rejected c: the model still judges provider pages eligible, and the network halts late at assembly (the #998 operator cost was 139 links on 51 pages).
- Rejected halting `POOLS_SOURCE_REJECTED` on a provider URL: it turns a deterministic filter into a model retry loop.
- Platform rule: no. No provider in any fixture or report has a platform website, and the current exact matcher already treats a `facebook.com` provider that way. Recorded as a known limit, not built.
- Evidence (better-than-training, repo code read 2026-12-02): `content-weaver-contract.ts` `urlHost` and `PROVIDER_WEBSITE_LINKED` exact `Map.has`; `build-providers.ts` `matchField` `host === domain || host.endsWith('.' + domain)`; `build-pools.ts` `citationRejection`/`assertCitationsAccepted`; `dilutor-contract.ts` `assertJudgmentsUsable` checks only citation membership; `topic-facts.ts` reads `citations.json` publishers.
- Pitfalls: recorded networks keep provider URLs already frozen in `citations.json` (append filters only new entries); removed by assembly's `PROVIDER_WEBSITE_LINKED` using the same matcher, so an old frozen URL still halts before deploy. A pool going short after the drop is handled by the existing shortfall verdicts. The client's own site is dropped too (#998 expected behavior), while the planned client link comes from config, not citations.
- Question the fork does not ask: should the search subroutine (`discovery/search-pools-citations`) state the same rule so the writer and the checker share it (standing-design writer/checker line)? A: yes, one sentence naming the drop.

## Q2 TTL default (#990)

- Pick: a. One reader per fact. `audit-core.ts` already holds the right logic inline; moving it into `satellite-ledger.ts` and calling it from both sites deletes a copy and fixes the gate. Marking the type optional makes the raw read a type error, which removes the class for this field.
- Rejected b: changes every defaulted field's value for every reader at once (C's map warning on `lighthouse_sample_size_per_site`), a wider behavior change than the report.
- Rejected c: a second inline copy of the same resolution, the L2 shape again.
- Evidence: `resolve-gate.ts` `approveSatelliteGate` raw read; `satellite-ledger.ts` Ajv without `useDefaults`, `satelliteConfigSchemaDefault`; `audit-core.ts` `configuredTtlDays ?? satelliteConfigSchemaDefault(...)`, halt `MISSING_INPUTS`; examples omit the field (repo grep 2026-12-02).
- Pitfall: the gate's halt code for a bad value. Removed by the shared reader throwing one error both callers surface.

## Q3 armed trap (#994)

- Pick: a. The preload writes an `armed` line at load, so presence of evidence proves the trap loaded. `checkTrap` and `readTrapHits` both read the same log, so the hit filter must live once (shared parse in `satellite-replay-consumer.ts`, used by the checker).
- Rejected b: proves setup, not loading (the history's dropped-preload state passes).
- Rejected c: argv inspection is a source-form pin; `BUN_OPTIONS` is not recorded per session.
- Pitfall: a run in which no bun script process starts would now fail. Removed by the done-criterion naming that a real replay starts at least one consumer bun process; a runner that starts none is a defect to see.

## Q4 split

- Pick: a. Three standalone issues land independently; nothing orders them.
