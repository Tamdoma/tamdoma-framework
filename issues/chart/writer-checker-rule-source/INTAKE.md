# Intake: writer-checker-rule-source

## Scope

A content rule must be defined in one place for the writer and the checker. One of six charts split from the 2026-11-09 session map in issues/chart/framework-systemic-wins.

## Provenance

- Operator: 2026-11-09 door pane t3k, `/chart-issues` note
- Operator: 2026-11-09 door pane t3k, mid-turn scope correction
- Operator: 2026-11-10 door pane t3k, split answer
- Operator: 2026-11-10 door pane t3k, scope answer "1a | 2b | 3a | 4a |" (3a imports #584)
- GitHub: Tamdoma/tamdoma-framework#584

## Source: operator 2026-11-09 note

I need you to go through the framework, and find me some wins that will resolve the systemic issues from the past week that we've had and had to fix. Check the merges, and see if there's an underlying issue somewhere. Think about the problem as a systems thinker (feedback loops, reinforcing, balancing, stock and flow analysis). Is there something we can change or fix to make the framework more elegant, faster, more efficient (tokens, speed) without removing the core functionality or by making the functionality even better?

## Source: operator 2026-11-09 scope correction

In fact, you don't even have to look at the past weeks merges, look at the entire framework, and check if you can suggest something.

## Source: operator 2026-11-10 split answer

1a, 2b, 3 - this repo only. Seed the issue into akrogon if needed

## Source: Tamdoma/tamdoma-framework#584

# write-satellite-content content-prep halts PROVIDERS_SCHEMA_INVALID "missing evidence entry" when a review city has a provider with no Google rating; suspected producer/consumer rule mismatch with build-providers

Source: Tamdoma/tamdoma-framework#584
URL: https://github.com/Tamdoma/tamdoma-framework/issues/584

Origin repo: MDConsultingNY/plasticsurgeryofsyracuse

Unverified intake.

## Observation

Network `cny-cosmetic-syracuse-2026-11` (satellite-network-v2, framework at `60ad64a08`) passed `network-research` and `network-plan`, then `content-prep` halted in `prepare-briefs.ts` before writing any brief or batch handoff:

```
PROVIDERS_SCHEMA_INVALID: geography Syracuse missing evidence entry
```

`00-network/providers.json` for Syracuse (the only review city, site-4) has 12 providers in `ranking.order` but 9 entries in `ranking.evidence`, with criterion `google_rating`. The 3 providers without evidence have 0 Google reviews and `google_rating: null`: Aesthetics Plastic Surgery, Dr. Mohammad B. Tabaie, MD, and Syracuse Facial Plastics. `arch-discover-providers` built and validated this file without a halt. The values are real Google Maps observations, not operator input.

## Location

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`: the google_rating ranking (~line 340-380) puts providers with `google_rating === null` in a sorted `nullTail` at the end of `ranking.order` with no evidence entry. `validateProviders` (~line 265-298) requires evidence only for `expectedEvidenceProviders` (google_rating: providers with a rating; google_review_count: providers with a count; otherwise all).
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `validateDossierGeography` (~line 596-613): requires an evidence entry for every provider name, rejects `evidence.length !== names.length`, and checks the whole `order` as sorted by evidence value.
- Workflow: satellite-network-v2 `content-prep` (`write-satellite-content` route `prep`, `prepare-briefs.ts`). Any consumer of `loadProvidersDossier` hits the same check.

## Reproduction

1. A review_or_comparison city where at least one discovered provider has no Google rating (0 reviews).
2. Run `network-research`: `build-providers.ts` writes the provider with no evidence at the order tail and passes.
3. Run `content-prep`: `prepare-briefs.ts` halts `PROVIDERS_SCHEMA_INVALID: geography <city> missing evidence entry`.

Every network whose review city includes an unrated provider hits this.

## Expected behavior

A `providers.json` that `build-providers.ts` writes and validates loads in `write-satellite-content`. Both sides apply one rule for which providers must carry ranking evidence.

## Urgency

It blocks the network at `content-prep` with no supported way forward. The workarounds are to rerun research and replace the unrated providers with rated ones, or to patch the consumer locally. This consumer patched it locally: the rule moved to a shared `rankable-providers.ts` used by both scripts, and the contract requires evidence for exactly that set, with ranked names leading the order. A new 3-case test fails before the patch and passes after. The `write-satellite-content` and `arch-discover-providers` suites ran 918 pass, 0 fail, and `hooks:typecheck` is clean. Until upstream matches, the next `/admin-factory-update` will flag this local edit.

## Suspected cause

The producer and consumer encode different rules for which providers need ranking evidence. `build-providers.ts` treats unrated providers as an unranked tail under Google criteria. `content-weaver-contract.ts` requires evidence for every provider and sorts the full order, so it never accepted the tail the producer emits. Contributing condition: no shared definition. The rule lives only as the private `expectedEvidenceProviders` in the producer. A related fact: `ranking_evidence` claim bindings already `fail()` through `evidence.find` for a provider with no entry, so that path refuses claims about unrated providers correctly.

View: both reporter and agent.

Files read: `build-providers.ts` (expectedEvidenceProviders, validateProviders, the google_rating ranking), `content-weaver-contract.ts` (validateDossierRanking, validateDossierGeography, loadProvidersDossier, the ranking_evidence binding, dossierNumberSet), and `test/build-providers.test.ts` (its "missing evidence entry" case). The consumer copy is the framework checkout. `tamdomasource/main` at `263c2dc6a` does not change these files.

Not inspected: the renderers and review-page checks, for how they display an unranked tail provider on a ranked page. A case that would disprove this: an intended rule that unrated providers must be dropped before `providers.json` is frozen.

Related reports: #529 and #544 (ranked-list ordering on review pages, a different defect), #539 (another PROVIDERS_SCHEMA_INVALID contract gap on frozen dossiers, a different field). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-07 (limit 50), "missing evidence entry" (limit 10), "build-providers ranking evidence" (limit 10).

## Agent findings

Candidate W4 of the session map, copied 2026-11-10 from issues/chart/framework-systemic-wins/slots/map-A.md. Evidence marked (A) was read or run by the door. Evidence marked (agent) came from a read-only fact agent and is not rechecked.

- Class: the checker refuses valid writer output, or the writer follows a rule the checker does not hold. Chain D (#440, #549, #554, #559, #566), #572, open #584. Lessons 2026-09-29, 2026-11-05, 2026-11-06.
- Cost: each mismatch is a paid repair round. One plant ran 10 repair rounds (LESSONS.md:3).
- Change: the checker's rule table is the only definition, and writer and repair briefs are generated from it. One projection for prep and repair briefs landed last week (repair-brief-projection).
- Open: a real inventory of duplicated rules. The agent's four pairs are low confidence.
