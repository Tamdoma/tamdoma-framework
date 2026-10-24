# U1 — Contract, schemas, assembly (plan D1/D2/D3/D4, wave 1)

## 1. Goal

Topic pages carry checked facts. `prepare-briefs` will (U4) embed each page's full fact records in its brief as `topic_facts`; the writer states facts in prose and records each stated passage in the evidence draft's `topic_bindings`. This unit lands the shared types, the shared check, the schema fields and the assembly call site that make those fields real.

## 2. Acceptance criteria

1. `page-brief.schema.json` accepts optional `topic_facts` (array of full fact records: `{id: ^[0-9a-f]{16}$, excerpt, source_url, publisher, observed_at, capture_sha256: ^[0-9a-f]{64}$}`, all required, `additionalProperties: false` — copy the `fact` $def from `.claude/skills/arch-discover-providers/schemas/topic-facts.schema.json` inline; no cross-schema $ref) and optional `topic_bindings` (array of `{fact_id: string minLength 1, passage: string minLength 1}`, `additionalProperties: false`). Both schemas keep `additionalProperties: false`.
2. `page-evidence.schema.json` accepts the same optional `topic_bindings` array def.
3. `content-weaver-contract.ts` exports `TopicBinding` (`{fact_id: string; passage: string}`) and `assertTopicBindings(bindings: TopicBinding[], facts: TopicFact[], body: string): void` — `TopicFact` imported from `../../arch-discover-providers/scripts/topic-facts`. Mirrors `assertClaimBindings` style: for each binding, `fact_id` absent from `facts` throws `TOPIC_BINDING_UNKNOWN_FACT: <fact_id>`; `passage` not a substring of `body` throws `TOPIC_BINDING_PASSAGE_ABSENT: <fact_id>: <passage>` (the test asserts the full message `TOPIC_BINDING_PASSAGE_ABSENT: 1111111111111111: Falls never happen in Summit.`).
4. `buildPageProperNounAllowlist(siteAllowlist, title, page, extra?: string[])` gains the optional 4th param unioned into the returned longest-first sorted set (existing 3-arg callers unchanged).
5. `assemble-page.ts`: `Brief` gains `topic_facts?: TopicFact[]`; `EvidenceDraft` gains `topic_bindings?: TopicBinding[]`; `CLAIM_CHECK_KIND` gains `TOPIC_BINDING_UNKNOWN_FACT: 'links'` and `TOPIC_BINDING_PASSAGE_ABSENT: 'links'`; the draft guard adds `if (draft.topic_bindings !== undefined && !Array.isArray(draft.topic_bindings)) addFinding('links', 0, 'topic_bindings_missing')` beside the `claim_bindings` one; inside `if (hashMatches)` after the claim if/else, wrap `assertTopicBindings(Array.isArray(draft.topic_bindings) ? draft.topic_bindings : [], brief.topic_facts ?? [], finalBody)` in try/catch routed through `addCheckFinding(..., 'links')`; `properNounAllowlist` additionally unions `(brief.topic_facts ?? []).map((fact) => fact.publisher)`; `finalEvidence` keeps `topic_bindings` (it rides `...rawDraft` — keep it normalized like `claim_bindings`: `topic_bindings: Array.isArray(draft.topic_bindings) ? draft.topic_bindings : []`).
6. Every existing test still passes unchanged except the already-committed red topic-facts cases, which now pass.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `assertClaimBindings` (~886) for error style, `buildPageProperNounAllowlist` (~1185)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `CLAIM_CHECK_KIND` (~93), `Brief`/`EvidenceDraft` (~126-152), draft guard (~396-399), `properNounAllowlist` (~311-317), `if (hashMatches)` (~563-613), `finalEvidence` (~640)
- `.claude/skills/write-satellite-content/data/{page-brief,page-evidence}.schema.json`
- `.claude/skills/arch-discover-providers/schemas/topic-facts.schema.json` `$defs.fact` + `$defs.hash` to copy
- `.claude/skills/write-satellite-content/test/{assemble-page,content-batch-schemas,content-weaver-contract}.test.ts` — the red cases to make green; edit nothing in them
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `content-weaver-contract.ts`: `TopicBinding` + `assertTopicBindings` near `assertClaimBindings`; 4th param on `buildPageProperNounAllowlist`.
- `data/page-brief.schema.json`: `topic_facts`, `topic_bindings` optional properties + `$defs` entries.
- `data/page-evidence.schema.json`: `topic_bindings` optional property + `$defs` entry.
- `assemble-page.ts`: interface fields, `CLAIM_CHECK_KIND` rows, draft-guard line, allowlist union, shared-check call, `finalEvidence` field.
- Owned paths: the four files above only. No shared test resource. Wave 1 peer units own docs and seed fixtures; U4 (wave 2) consumes `assertTopicBindings` and these schemas.

## 5. Do-not

- Do not edit any test file: the committed red cases are the contract. A test that looks wrong is a mismatch back to A with evidence.
- Do not add findings beyond the two codes + `topic_bindings_missing` the plan names.
- Do not touch `home-display.ts`, repair subroutines, link-plan or outbound-allowlist code (plan D10: unchanged).
- Reasons/exceptions restated: any deviation from the test's named messages/fields is a mismatch reported to A, never self-fixed.

## 6. Ordered steps

1. Add `TopicBinding`/`assertTopicBindings` and the `extra` param in `content-weaver-contract.ts` (AC 3, 4).
2. Extend both schemas (AC 1, 2).
3. Wire `assemble-page.ts` (AC 5), then run the targeted tests (section 7); all `topic-facts assembly`, binding-check and schema cases green, no other regressions.

Advisory size: ~4 files, ~20 turns.

## 7. Commands

```bash
bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts
bun test ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts
bun test ./.claude/skills/write-satellite-content/test/assemble-page.test.ts
```

## 8. Done-when and report

All three suites green (including the previously red topic-facts cases). Keep output only through `akrogon run-check --name u1-<label> --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-writing -- <cmd>` and cite its `check <label>: <exit> <path>` line. Commit only the four owned files; no `Test-Change` trailer needed (no test files touched).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
