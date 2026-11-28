# Publisher source (#921)

## Question

### 1 · Where should a fact's publisher name come from, so satellite pages say "Cleveland Clinic" and never "my.clevelandclinic.org"?

Today the publisher is optional everywhere and `topic-facts.ts` buildTopicFactsFile silently falls back to the URL host. #635 fixed only the case where research filled the name; on lily-oak no citation had one, so all 223 facts carried hosts.

Research: better-than-training · `arch-discover-providers/scripts/topic-facts.ts` buildTopicFactsFile, `schemas/pool-observations.schema.json` citationEntry, `subroutines/discovery/search-pools-citations.md` citations line, `issues/closed/publisher-names/publisher-natural-names/brief.md`, `test/topic-facts.test.ts` fallback case, read 2026-11-28 · the name is optional at both producers and the fallback is pinned as wanted · options built to delete the fallback, not guard it.

- **1a (recommended)** Research must write `publisher` on every citation (schema `required`, nonblank); targeted-search captures keep `--publisher`; the hostname fallback is deleted and a fact with no name halts `TOPIC_FACTS_INVALID` naming the URL and the fix. One home per source, and dilutor publishers use the same field. Cost: an old network halts at its next topic-facts refreeze until re-captured with `--publisher` (consumer work).
- **1b** The topic-facts judge writes `publisher` on each fact. Dilutor publishers still read the citation field, so one source has two name fields.
- **1c** Derive the name from the page title. A script cannot tell which title segment is the publisher.

Pitfalls avoided: the recurrence is removed by the schema `required` plus the freeze halt, both proven by fail-first tests of the missing-name case; the model writing a host into the field is residual and stated; old frozen `citations.json` files stay loadable because `citations.schema.json` stays optional.

Reply `1a`.

Challenge check: A first held 1b; B and C showed `content-weaver-contract.ts` buildPageProperNounAllowlist reads `citation.publisher` for dilutors, so 1b splits one fact across two homes. No dissent remains.

### Carries

Signposts 1a, 4a, 6a, 7a (forks/signposts.md). No seed decisions.

## Findings

- slots/map-A.md, map-B.md, map-C.md, map-merged.md (F1), map-rebuttal-B.md, map-rebuttal-C.md, final-shape.md, final-check-B.md, final-check-C.md.
- Why #635's proof missed it (A,B,C): criterion 1 covered only a citation that names a publisher; the #635 test hand-set the publisher in topic-facts.json (C); `topic-facts.test.ts` asserts the hostname fallback (B,C); the recorded research session filled 219/219 by chance (B).
- Fixture `fixture-network/00-network/citations.json` holds 0 of 260 publishers while its `pool-observations.json` holds 219/219, and `topic-facts.test.ts` copies the stale file over the built one (C, count B).
- Synthetic citation literals in `build-pools.test.ts`, `pool-parity.test.ts` and `test/fixtures/observations-*.json` lack `publisher` and will halt `POOLS_SCHEMA_INVALID` (C, B P4).

## Taken

A's pick under full autopilot, not operator words: **1a** (B,C; A after rebuttal).

Reason: signposts 1a (remove the cause, one home per fact) and 6a (fix why the earlier proof missed it). Rejected 1b (two homes, B,C), 1c (standing design: a script decides only one-right-answer values), a hostname-shape check on the value (no source for the rule, B,C). Dissent: none.

Binding decisions:
- `publisher` required and nonblank on citation entries in `pool-observations.schema.json`; `citations.schema.json` stays optional.
- `search-pools-citations.md` citations line drops "optional" and says the publisher is the organization's name as the source page prints it, never a host.
- The hostname tail in buildTopicFactsFile is deleted; no name halts `TOPIC_FACTS_INVALID` naming page, URL and remedy (`--capture --url <url> --publisher <name>`); finalize/topic-facts.md states it.
- The hostname-fallback test becomes the fail-first halt test; every synthetic citation literal and `test/fixtures/observations-*.json` citation gains `publisher`; the stale `citations.json` fixture is repaired by the smaller of dropping the overwrite or regenerating (plan picks, naming the bound tests whose `citations_sha256` moves).
- `readCitationPublishers` is deleted when `FitInput.citations` already carries publisher (plan checks).
