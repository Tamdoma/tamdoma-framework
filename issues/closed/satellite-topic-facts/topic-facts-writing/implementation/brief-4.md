# U4 — Prep and verify (plan D1/D3/D4/D5, wave 2)

## 1. Goal

`prepare-briefs.ts` embeds each topic page's full fact records in its brief and joins their publishers on the page allowlist; `verify-network.ts` rechecks `topic_bindings` against the real `00-network/topic-facts.json` and attaches facts + bindings to every page repair brief. Requires U1 landed (schemas, `assertTopicBindings`, `buildPageProperNounAllowlist` `extra` param).

## 2. Acceptance criteria

1. `prepare-briefs.ts` `main`: loads `join(artifactRoot, '00-network', 'topic-facts.json')` once — `existsSync`-gated `loadTopicFacts` (absent file → `null`, never an error; parse/schema errors propagate as `TOPIC_FACTS_*` stops). A `Map<string, TopicFactsPage>` keyed `site_id + '/' + slug` passes into `briefJson` (new parameter). `briefJson`: when a page entry exists, the brief carries `topic_facts` equal to `entry.facts` verbatim and `buildPageProperNounAllowlist` gets the entry's `facts[].publisher`s as `extra`. Briefs without an entry carry no `topic_facts` key. Update-cycle briefs (`resolveSiteIdeas` path) flow through the same `briefJson` — no special-casing.
2. `verify-network.ts`:
   - `Inputs` gains `topicFacts: Map<string, TopicFactsPage>` built in `loadInputs` the same way (absent → empty map).
   - `SiteCtx` gains `topicFacts: Map<string, TopicFactsPage>` (or a per-site projection) filled in `loadSite` from `inputs`.
   - `EvidenceDoc` gains `topic_bindings?: unknown`.
   - `checkPage`: `pageAllowlist` gets the page's `topicFacts` entry publishers as `extra` in `buildPageProperNounAllowlist`; mirroring `claim_bindings`, `evidence !== null && evidence.topic_bindings !== undefined && !Array.isArray(evidence.topic_bindings)` adds `topic_bindings_missing`; inside `if (staleGen.length === 0)` after the claim if/else, `assertTopicBindings(Array.isArray(evidence?.topic_bindings) ? evidence.topic_bindings : [], site.topicFacts.get(site.siteId + '/' + slug)?.facts ?? [], doc.body)` in try/catch routed through `addCheck` (messages `TOPIC_BINDING_UNKNOWN_FACT: <id>` / `TOPIC_BINDING_PASSAGE_ABSENT: <id>: <passage>` lowercase into codes `topic_binding_unknown_fact`/`topic_binding_passage_absent`).
   - `ITEM_KIND` gains `topic_binding_unknown_fact: 'links'`, `topic_binding_passage_absent: 'links'`, `topic_bindings_missing: 'links'`.
   - `repairBrief` (page units only, inside `base`'s page paths, after the hub `children` block): `topic_facts` rides `{...prep}` on the copy path; on the reconstruction path it reloads `site.topicFacts.get(siteId + '/' + bucket.slug)?.facts`; then on both paths attach `topic_bindings` read from the page's current evidence file when it parses as an array (reuse `siteBody`/`briefsOf` style — a small `evidenceDoc(site, slug)` helper or the existing evidence read pattern; check what's cheapest). Reconstruction's `proper_noun_allowlist` call also passes the facts' publishers as `extra`.
3. Every existing verify/prep test still passes; the committed red topic-facts cases go green.

## 3. Read-first

- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `main` (~625-675), `briefJson` (~824), `buildPageProperNounAllowlist` call
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `ITEM_KIND` (~114), `EvidenceDoc` (~208), `SiteCtx` (~219), `loadInputs` (~297), `loadSite` (~319), `checkPage` (~448, allowlist ~477, missing-check ~496, stale-gated checks ~575-619), `repairBrief` (~1201)
- `.claude/skills/arch-discover-providers/scripts/topic-facts.ts` — `loadTopicFacts`, `TopicFactsPage`, `TopicFact`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — the landed U1 call site pattern to mirror
- Tests (do not edit): `test/{prepare-briefs,prepare-briefs-live-plan,verify-network}.test.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- Owned paths: `prepare-briefs.ts`, `verify-network.ts` only. Depends on U1's exports; feeds A's U5 spine replay.

## 5. Do-not

- Do not edit tests or other files; do not touch link-plan/dilutor/outbound code (D10).
- Do not special-case hub, chrome, display or dilutor_choice units; only page units carry `topic_facts`/`topic_bindings` (a topic entry exists only for topic-page kinds anyway — key lookups by `site_id/slug` and let absent entries contribute nothing).
- Do not widen `assertTopicBindings` semantics: it validates present bindings only; a page may bind zero facts.
- Reasons/exceptions restated: deviations and red planned tests are mismatches back to A.

## 6. Ordered steps

1. `prepare-briefs.ts` changes (AC 1); run its targeted tests.
2. `verify-network.ts` changes (AC 2); run its targeted tests.
3. Live-plan suite (it replays real fixture `00-network/topic-facts.json`).

Advisory size: 2 files, ~20 turns.

## 7. Commands

```bash
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts
bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts
bun test ./.claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts
```

## 8. Done-when and report

All three suites green. Keep output only through `akrogon run-check --name u4-<label> --leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-topic-facts/topic-facts-writing -- <cmd>` and cite its `check` line. Commit only the two owned files; no `Test-Change` trailer needed.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
