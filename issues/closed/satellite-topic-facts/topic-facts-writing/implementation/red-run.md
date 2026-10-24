# Red-run evidence — plan.synthesis slot A

All new and amended tests run against the unmodified scripts; every failure names the missing behavior.

## `content-weaver-contract.test.ts` + `content-batch-schemas.test.ts` + `topic-fact-docs.test.ts`

```
9 failed, 74 pass:
- page proper-noun allowlist unions supplied fact publishers            (assertTopicBindings/extra param absent)
- topic-binding check > supplied fact ids and verbatim passages resolve (assertTopicBindings absent)
- topic-binding check > a fact id not supplied to the page names the id
- topic-binding check > a passage absent from the body names the id and the passage
- page-brief schema accepts optional topic_facts and topic_bindings     (schema still additionalProperties:false)
- page-evidence schema accepts optional topic_bindings and rejects malformed entries
- topic-fact docs > the Writing brief states the excerpt-backing rule once and names topic_facts bindings
- topic-fact docs > repair and review instructions name the repair brief bindings
- topic-fact docs > the writer SKILL allowlist names the publishers clause
```

Also passing (expected): the malformed `topic_facts`/`topic_bindings` rejections (schema ignores unknown keys until D1 lands) and the "no satellite prose restates the fact-source rule" scan (the rule exists only in quickref today).

## `assemble-page.test.ts`

```
6 failed, 63 pass — all six in `topic-facts assembly`:
- a supplied fact passage bound in the draft assembles clean
- a binding naming an unsupplied fact id fails topic_binding_unknown_fact
- a binding whose passage is absent from the body fails topic_binding_passage_absent
- a present non-array topic_bindings fails topic_bindings_missing
- the fact publisher unlisted in the brief assembles; a foreign name still refuses
- a link to the fact source URL fails outbound_link_unplanned
Root cause on every case: ASSEMBLY_BRIEF_SCHEMA_INVALID — brief schema rejects `topic_facts`.
```

## `verify-network.test.ts` + `prepare-briefs.test.ts`

```
5 failed, 85 pass:
- verify > a binding naming an unsupplied fact id maps to a links repair carrying topic_facts and topic_bindings
- verify > a bound passage absent from the body maps to a links repair; the rebuilt brief reloads facts and bindings
- verify > a present non-array topic_bindings maps to topic_bindings_missing
- verify > the supplied publisher unlisted passes verify; an unsupplied name still fails unknown_proper_noun
- prep > topic-page briefs carry their full fact records and publishers; other briefs carry none
(brief.topic_facts === undefined everywhere; verify emits no topic_binding_* codes)
```

## `prepare-briefs-live-plan.test.ts`

```
1 failed, 1 pass:
- B2.1/B2.2 fails at site-1/why-you-should-consider-plumbing-as-a-career: topic_facts undefined
  (the real execTopicFacts facts stage leaves 00-network/topic-facts.json with the records the brief must copy)
- D6c recompute passes: bun runs untyped so the extra buildPageProperNounAllowlist arg is ignored — green
  until prep actually bakes publishers, at which point the assert guards the union.
```

## `client-voice-spine.test.ts` (satellite-filtered)

```
5 failed, 12 pass:
- (d2) meta names the leaf grant — recorded meta.grant is the writer-page-headings grant
- (g) the seed topic facts reach the topic brief — seed/artifact/00-network/topic-facts.json absent
- stage 5 (a) before/ is REVIEW_PLANTS applied — new CDC-named overstatement not in the old recording
- stage 5 (e) each plant has a complete ## Edits row — recorded log has no row quoting the new expect text
- stage 5 (i) recorded topic_bindings still resolve — after/00-network/topic-facts.json missing from the recording
```

Typecheck: `bun run hooks:typecheck` clean (skills test trees are outside the hooks tsconfig; the hooks tests file compiles).
