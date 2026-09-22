# Plan: review-page-contracts

Debate off (`debate: no` in state.yaml); no positions or rebuttals exist. Synthesized directly from brief.md and design.md against live surfaces. No brief/design conflict found.

## Decisions

- **D1 — `review-provider.json` is Organization + WebPage only.** `@graph` = Organization publisher, then WebPage with `url`, `name`, `about: { "@type": "LocalBusiness", "name": "{{provider.name}}", "url": "{{provider.website}}" }`, `description: { $ref: "content-weaver:page_description" }`. The Review node, the Person node, and the `#review` / `#reviewer` ids are deleted. `mapping.json` provider_review cell becomes `top_entity: Organization`, `entities: [Organization, WebPage, LocalBusiness]`; topn_list and comparison templates keep ItemList untouched.
- **D2 — `mapping.json` forbids Review and Person on review sites.** `review_or_comparison` forbidden list gains `{ Review, any_depth }` and `{ Person, any_depth }`; the LocalBusiness entry keeps `top_level` scope with its exception path moved from `payload[*].itemReviewed` to `payload[*].about`. No other site type changes.
- **D3 — Reviewer machinery is deleted, schema enums stay stable.** Drop `content-weaver:review_rating_value` from `slots.md` and the `schema.schema.json` slot enum; delete `name-pools/reviewers/`; delete process.md step 23 (reviewer draw), token rule 4 (`seeded.review.author.name`), and `REVIEWER_POOL_EXHAUSTED` from the error list; delete the reviewer-draw section and error row in `entity-intake.md`; reword the `seed` input in SKILL.md (identity binding only). Keep `Review`/`Person` in `knownSchemaType` (schema generality, minimal diff).
- **D4 — Arch skill resolves the provider website from the dossier.** SKILL.md gains optional `providers_path`, required iff `site_type` is `review_or_comparison` (`MISSING_INPUT` otherwise). process.md resolve list gains `providers_path`; token rule 5 becomes: `provider.name` from sitemap `provider_name`, `provider.website` from the dossier geography record with that name (geography selected by the site's `target_city`). `phase-input-map.json` `per-site-schema-discovery` gains the literal `00-network/providers.json`. This leaf adds no `phaseInputPaths` rule (owned by provider-dossier).
- **D5 — Dossier parsing is a self-contained validator in `content-weaver-contract.ts`.** New `loadProvidersDossier(providersPath)` enforces the design's literal shape (`_schema_version` "1.0.0", client, geographies) plus every invariant (client record present, unique names case-insensitively, `order` a duplicate-free permutation with `order[0]` = client, one evidence entry per provider, `order` = evidence sorted by value under direction with client strictly best, null rating/count never ranked). Malformed or invariant-breaking input throws `PROVIDERS_SCHEMA_INVALID` naming the cause; absent path throws `MISSING_INPUT`. No import from the unmerged provider-dossier leaf.
- **D6 — The writer requires `providers_path`; dispatch threads `target_city`.** `providers_path` joins required inputs in SKILL.md and in the `preflight`, `per-site`, `post-weave`, and `dry-run-feasibility` manifests. `PerSiteDispatchHandoff` gains `providers_path: string` (always required) and `target_city: string` (required iff a review-kind page is present). `runPerSiteDispatch` loads the dossier once and selects the geography by `target_city`; review pages with an inactive dossier or no matching geography throw `PROVIDERS_SCHEMA_INVALID`. The two existing home-only dispatch tests gain an inactive-dossier fixture (`active: false`, `geographies: []`); the verbatim guard-call lines asserted by the dispatch source-shape test stay byte-identical.
- **D7 — Post-weave checks run on parsed bodies with fixed matchers.** For each `provider_review` / `topn_list` / `comparison` page, after writing the file and before manifest update, run on the written bytes: parse with `parseMarkdownDocument` (frontmatter excluded), strip markdown link constructs `[...](...)` (planner/dilutor-owned, not weaver prose), then (a) `UNSOURCED_NUMBER`: every remaining digit sequence outside URL substrings and outside `Source:` footnote lines must equal a dossier numeric value of the site's geography (`google_rating`, `google_review_count`, `evidence.value` via `String(value)`, digit sequences inside that geography's `fact.claim` texts), with that value's `source_url` in the same sentence or in a `Source: <url>, <observed_at>` footnote line; (b) `UNKNOWN_PROPER_NOUN`: build the allowlist (geography provider names, persona credentials/affiliations from `persona_path`, dossier city names, the word Google), remove allowlist entries longest-first, fail any remaining two-or-more-word capitalized run; (c) `METHODOLOGY_NOTE_MISSING`: `topn_list`/`comparison` bodies must match `/methodology/i` and contain the literal `ranking.criterion` substring. Evidence URLs must be bare (footnote or same-sentence), never hidden inside link markup. Each failure becomes a refusal record (`RefusalReason` gains the three codes); the loop continues and the run throws one aggregated error after manifest and refusals are written (non-zero exit).
- **D8 — Methodology-note requirement lands in docs and fixture, not the anatomy schema.** `page-kind-anatomies.schema.json` is shape-generic (string arrays) and cannot pin per-kind sections, so it stays unchanged. Instead: `page-kind-topn_list.md` and `page-kind-comparison.md` move `methodology-note` to required sections stating `ranking.criterion`, the client's evidence value, and its source; `page-kind-provider_review.md` splices the geography record (`facts[]`, `google_rating`, `google_review_count` with `source_url`/`observed_at`) with `verdict` stating the ranking reason for the client page; the test fixture `page-kind-anatomies.example.json` moves `methodology-note` to required for both kinds. Design-note: the architecture file list names the schema file, but no binding decision requires a shape change there.
- **D9 — Resolver and map carry the network-level dossier path.** `phase-input-map.json` `per-site-content-weave` gains the literal `00-network/providers.json`. `ContentWeaveHandoffInputs` gains `providers_path`, built as `join(networkArtifactRoot(networkId), "00-network/providers.json")` (network-level artifact; the per-site template has no `00-network/` dir). `buildContentWeaveHandoffInputs` / `resolveContentWeaveHandoffInputs` take `(networkId, siteId, siteRoot)` like the sibling resolvers. `runbook.md` row 10 already assigns resolver output wholesale, so it stays unchanged.
- **D10 — One new bun:test file plus mechanical pin updates.** New `write-satellite-content/test/review-page-contracts.test.ts` in `bun:test` style (like `banned-word-fragment.test.ts`) covers criteria 1, 5, 6 with a two-geography fixture `providers.json`. `orchestrator-wrapper.test.ts` pinned lists are updated mechanically (content-weave six entries, `providers_path` absolute + suffix assertions); no other hook test changes.

## Read-first

- `.claude/skills/arch-discover-page-schema/templates/review-provider.json` — current Review/Person shape to replace.
- `.claude/skills/arch-discover-page-schema/process.md` — step 23 draw, token rules 4-5, error list.
- `.claude/skills/arch-discover-page-schema/mapping.json` — provider_review cell, review `forbidden_entities_per_site_type`.
- `.claude/skills/arch-discover-page-schema/fixtures/examples/review_or_comparison.example.json` — regenerate the provider_review page.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — home of the dossier validator and the three checks.
- `.claude/skills/write-satellite-content/scripts/per-site-dispatch.ts` — handoff type, per-page loop, guard-call order.
- `.claude/skills/write-satellite-content/scripts/llm/replay.ts` — `LLM_REPLAY_CACHE_PATH` override used by dispatch tests.
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` (:560-700) — dispatch handoff shape, verbatim guard assertions.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` — the two phase entries to extend.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` (:37-45, :157-166) — resolver to extend.
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` (:366-412) — pinned lists to update.
- `learnings/LESSONS.md` — catalog-row/input-manifest sync, `./` bun test prefix, no `as unknown` on fixtures.

## Interfaces

```ts
// content-weaver-contract.ts (new)
type Sourced<T> = { value: T; source_url: string; observed_at: string };
type ProviderFact = { claim: string; source_url: string; observed_at: string };
type DossierProvider = {
  name: string; website: Sourced<string>; city: Sourced<string>;
  google_rating: Sourced<number> | null; google_review_count: Sourced<number> | null;
  facts: ProviderFact[];
};
type DossierRanking = {
  criterion: string; direction: "desc" | "asc";
  evidence: Array<{ provider: string; value: number; source_url: string; observed_at: string }>;
  order: string[];
};
type DossierGeography = { target_city: string; providers: DossierProvider[]; ranking: DossierRanking };
type ProvidersDossier = {
  _schema_version: "1.0.0"; network_id: string; active: boolean;
  client: { name: string; website: string }; geographies: DossierGeography[];
};
loadProvidersDossier(providersPath: string): ProvidersDossier // throws MISSING_INPUT | PROVIDERS_SCHEMA_INVALID
selectGeography(dossier: ProvidersDossier, targetCity: string): DossierGeography // throws PROVIDERS_SCHEMA_INVALID
assertSourcedNumbers(body: string, geography: DossierGeography): void // throws UNSOURCED_NUMBER
assertKnownProperNouns(body: string, allowlist: string[]): void // throws UNKNOWN_PROPER_NOUN
assertMethodologyNote(body: string, criterion: string): void // throws METHODOLOGY_NOTE_MISSING
buildReviewProperNounAllowlist(geography: DossierGeography, persona: unknown): string[]
// RefusalReason += "unsourced_number" | "unknown_proper_noun" | "methodology_note_missing"
// PerSiteDispatchHandoff += { providers_path: string; target_city?: string }
// ContentWeaveHandoffInputs += { providers_path: string }
```

## Checklist (ordered)

1. Arch templates + mapping: rewrite `templates/review-provider.json` per D1; update `mapping.json` provider_review cell and review forbidden list per D1-D2. → criterion 1
2. Arch slot/token cleanup: `slots.md`, `schema.schema.json` slot enum, delete `name-pools/reviewers/`, process.md (drop step 23, token rule 4, error code; extend resolve list + token rule 5 per D4), `entity-intake.md` (drop reviewer section + error row), SKILL.md (`providers_path` input, seed reword). → criteria 1, 2
3. Arch fixture: regenerate `fixtures/examples/review_or_comparison.example.json` provider_review page (Organization + WebPage/about-LocalBusiness with real provider URL, no Review/Person/rating slot). → criterion 1
4. Writer contract: implement D5-D7 in `scripts/content-weaver-contract.ts` (dossier types, loader, geography select, three checks, allowlist builder, RefusalReason codes). → criteria 4, 5
5. Writer dispatch: `scripts/per-site-dispatch.ts` handoff fields, load-once + geography select, per-review-page checks before manifest update, refusal records, aggregated throw after manifest/refusals written. → criteria 3, 5
6. Writer docs (agent docs, one line each): SKILL.md required `providers_path` + catalog key-inputs touch-up for the three review kinds; `preflight.md` parse/validate + `MISSING_INPUT`/`PROVIDERS_SCHEMA_INVALID`; `per-site.md` provider context per page + allowlist derivation; `post-weave.md` three checks on written bytes; `page-kind-provider_review.md`, `page-kind-topn_list.md`, `page-kind-comparison.md` dossier splice + required `methodology-note`; `dry-run-feasibility.md` manifest gains `providers_path`. → criteria 3, 4
7. Fixture + map + resolver: `test/fixtures/` two-geography `providers.json`; `test/fixtures/page-kind-anatomies.example.json` methodology-note required on topn_list/comparison; `phase-input-map.json` both entries gain `00-network/providers.json`; `orchestrator-wrapper.ts` resolver gains `providers_path` per D9. → criteria 2, 6
8. Tests: new `test/review-page-contracts.test.ts` (criterion 1 template-render/slot-parity/example-validation; criterion 5 three dispatch-driven failures + sourced-credential pass; criterion 6 two-geography weave with cross-geography number absence); add inactive-dossier `providers_path` (+ `target_city` where review pages exist) to the two existing dispatch handoffs; update `orchestrator-wrapper.test.ts` pinned lists per D10. → criteria 1, 5, 6
9. Manual skill run: execute `arch-discover-page-schema` process.md by hand on a review fixture (sitemap provider_name + fixture dossier) and record the rendered real provider website URL in the implementation report. → criterion 1 report line
10. Run `bun test ./.claude/skills/write-satellite-content/test/` and `bun run hooks:parity && bun run contracts:verify`. → criterion 7

Human docs: none affected (`runbook.md` row 10 already assigns resolver output wholesale; no README/operator guide names review markup).

## Acceptance criteria (from brief)

1. Grep for `reviewRating|review_rating_value|#reviewer|REVIEWER_POOL|name-pools/reviewers` in the two skills returns nothing; new test renders the three review templates with fixture tokens, asserts no `Review`/`reviewRating`/`Person` node, asserts every `content-weaver:` slot in the rendered graph is declared in both `slots.md` and `schema.schema.json`, validates the regenerated `review_or_comparison.example.json`; report records one real arch invocation rendering a real provider website URL.
2. Arch SKILL.md gains optional `providers_path` required for `review_or_comparison`; process.md rule 5 resolves `provider.name` from sitemap and `provider.website` from the dossier; `phase-input-map.json` `per-site-schema-discovery` lists `00-network/providers.json`.
3. Writer requires `providers_path` in SKILL.md, `preflight.md` (`MISSING_INPUT`/`PROVIDERS_SCHEMA_INVALID`), `per-site.md`, `per-site-dispatch.ts` handoff, and the `content-weave-handoff-inputs` resolver.
4. The three page-kind docs splice geography records with sources; `methodology-note` required on `topn_list`/`comparison` stating `ranking.criterion`, client evidence value, and source; client `provider_review` verdict states the same; allowlist = geography names + persona credentials/affiliations + dossier cities + Google.
5. Post-weave on written bytes fails `UNSOURCED_NUMBER`, `UNKNOWN_PROPER_NOUN`, `METHODOLOGY_NOTE_MISSING`; each driven through `runPerSiteDispatch` with a bad replay response; a sourced credential mention passes.
6. Replay-cache fixture weaves one of each review kind from a two-geography `providers.json` using only the site's geography; every output number appears in that geography with its source URL.
7. `bun test ./.claude/skills/write-satellite-content/test/` and `bun run hooks:parity && bun run contracts:verify` pass.

## Verification

- `bun test ./.claude/skills/write-satellite-content/test/` (new review tests + existing contract/fragment suites)
- `bun run hooks:parity && bun run contracts:verify` (blocking checks)
- `grep -rn "reviewRating\|review_rating_value\|#reviewer\|REVIEWER_POOL\|name-pools/reviewers" .claude/skills/arch-discover-page-schema .claude/skills/write-satellite-content` returns nothing
- Manual arch skill run evidencing a real provider website URL (report artifact, criterion 1)

## Implementation notes (2026-09-22)

- New tests in `write-satellite-content/test/` resolve repo files from `process.cwd()` (repo root under `bun test ./...`), copying `content-weaver-contract.test.ts`, never from `import.meta.dir` assumptions; the criterion-1 test reads arch skill files with `fs`, it does not invoke the arch skill.
- The existing dispatch source-shape test asserts verbatim guard-call lines and their order in `per-site-dispatch.ts`; those lines stay byte-identical and the new review checks slot after the per-page write, before manifest assembly.
- `RefusalReason` gains the three codes as a union extension only; `renderRefusals` and `halt-handler.ts` need no logic change.

## Repair notes (2026-09-22, check.fix round 1)

- Reviews A (nits) and B (fix) agree the dossier loader is looser than the locked shape in two spots; both refine D5, no decision changes: evidence must be exactly one entry per provider (reject extras, not just duplicates-plus-coverage), and `google_review_count` must be an integer per the design's `Sourced<integer>` (`google_rating` stays a plain number).
- A's N2 (numeric misattribution) is the D7 algorithm as specified and stays; A's N3 (no persona in dispatch handoff) stays as the recorded limitation; A's N4 (closure/duplication cosmetics) stays untouched.

## Notes / limitations

- Open limitation (held, per design): a false qualitative claim with no number and no unknown name is not caught deterministically; the prompt forbids it and this is recorded as accepted, not checked.
- Credentials: none. Verification uses the replay provider; `ANTHROPIC_API_KEY` stays a consumer-side concern. No `.env` check applies.
- Ordering dependency: none. `content-weave-ban-inputs` (the recorded blocker) is merged, so its resolver exists at base. Parallel leaves needing rebase alignment, not waiting: provider-dossier (adds the `00-network/` `phaseInputPaths` rule and produces the real dossier; if its path base differs from D9, the second merger aligns); layout-plan-retirement (shared additive files SKILL.md, preflight.md, per-site-dispatch.ts); planner-provider-file (untouched).
- Out of scope per design: planner, `info_or_blog`/`local_qa`/`partner_business` templates, Places client, unrelated `reviewRating` mentions outside the two skills. Downstream suites pinning the old review shape (e.g. `test-audit-satellite-network` fixtures) are not in the verification set and stay untouched.
