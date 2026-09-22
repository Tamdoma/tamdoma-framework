# Implementation report: review-page-contracts

Base: `92c08936e48657d5876b21bd13b4aef49ac3ebe9`. Head: `fcc5cff32f7886c3cf9bea1a40f8cfa4e02df07b`. Branch: `review-page-contracts`. Delegated mode, six sequential workers (briefs 1-6), plus a two-line B repair (criterion-1 grep tripwire in the new test file).

## Changed files and reasons

Arch skill (no more fabricated reviewer/rating):
- `templates/review-provider.json` — `@graph` is now Organization publisher + WebPage whose `about` is an inline LocalBusiness (`{{provider.name}}`, `{{provider.website}}`); Review/Person nodes and `#review`/`#reviewer` ids deleted.
- `mapping.json` — provider_review cell `entities: [Organization, WebPage, LocalBusiness]`; review forbidden list gains Review + Person `any_depth`; LocalBusiness exception path moved to `payload[*].about`.
- `slots.md`, `schema.schema.json` — dropped `content-weaver:review_rating_value`; `knownSchemaType` unchanged.
- `name-pools/reviewers/default.json` — deleted (dir gone).
- `SKILL.md` — optional `providers_path` (required for `review_or_comparison`); seed reworded to identity-binding only.
- `process.md` — resolve list gains `providers_path`; reviewer-draw step and `seeded.review.author.name` rule deleted; provider token rule resolves name from sitemap, website from the dossier geography; error list drops `REVIEWER_POOL_EXHAUSTED`.
- `entity-intake.md` — reviewer-draw section and error row deleted.
- `fixtures/examples/review_or_comparison.example.json` — provider_review page regenerated in the new shape with provider URL `https://www.sunwardair.example/`.

Writer:
- `scripts/content-weaver-contract.ts` (+268) — dossier types, `loadProvidersDossier` (`MISSING_INPUT`/`PROVIDERS_SCHEMA_INVALID`), `selectGeography`, `assertSourcedNumbers`, `assertKnownProperNouns`, `assertMethodologyNote`, `buildReviewProperNounAllowlist`, `isReviewPageKind`; `RefusalReason` gains the three codes.
- `scripts/per-site-dispatch.ts` (+69) — handoff gains `providers_path` + optional `target_city`; dossier loaded once; per-review-page checks on written bytes before manifest update; failures become refusal records; aggregated `POST_WEAVE_CHECKS_FAILED` throw after manifest + refusals written.
- `SKILL.md`, `preflight.md`, `per-site.md`, `post-weave.md`, `dry-run-feasibility.md` — required `providers_path`, dossier parse/validate codes, per-page provider context, allowlist derivation, post-weave check step.
- `targeted/page-kind-provider_review.md`, `page-kind-topn_list.md`, `page-kind-comparison.md` — geography splice rules, literal prose rule, required `methodology-note` on topn_list/comparison, client verdict states criterion + direction + evidence value.
- `test/fixtures/providers.json` (new) — Phoenix (rating desc) + Tucson (count desc) geographies, client strictly best in both, one null count.
- `test/fixtures/page-kind-anatomies.example.json` — `methodology-note` required on topn_list/comparison.
- `test/content-weaver-contract.test.ts` — two dispatch handoffs gain inactive-dossier `providers_path`.
- `test/review-page-contracts.test.ts` (new) — 9 bun:test tests for criteria 1, 5, 6.

Orchestrator + hooks:
- `phase-input-map.json` — literal `00-network/providers.json` appended to `per-site-schema-discovery` and `per-site-content-weave`.
- `orchestrator-wrapper.ts` — `ContentWeaveHandoffInputs` gains `providers_path` (`networkArtifactRoot(networkId)/00-network/providers.json`); builder/resolver take `(networkId, siteId, siteRoot)`.
- `hooks/tests/orchestrator-wrapper.test.ts` — six-entry map pin, `providers_path` absolute + suffix asserts, and a bounded slice (`slice(3, 3 + len)`) in the neighboring framework-inputs test so the appended entry does not trip its `existsSync` loop.

## Commands run with results

- `grep -rn "reviewRating\|review_rating_value\|#reviewer\|REVIEWER_POOL\|name-pools/reviewers" .claude/skills/arch-discover-page-schema .claude/skills/write-satellite-content` → no output, exit 1. (B repair: the new test file initially spelled `reviewRating` twice; reworded to a lowercase key comparison. No other hits.)
- `bun test ./.claude/skills/write-satellite-content/test/` → 14 pass, 0 fail, 127 expects across 3 files.
- Fail-first: same new test file with `REVIEW_CONTRACTS_TEMPLATE_DIR=<HEAD templates in /tmp>` → 7 pass, 2 fail (render + slot-parity tests catch the old shape); /tmp staging deleted after.
- Dispatch failure codes observed through `runPerSiteDispatch`: `POST_WEAVE_CHECKS_FAILED: sunward-air-review UNSOURCED_NUMBER: 9`, `... UNKNOWN_PROPER_NOUN: Mesa Verde`, `... METHODOLOGY_NOTE_MISSING: google_rating` (topn_list + comparison); each wrote manifest + refusal record first. Single-token `EPA-certified` + `Source:` footnote passes with empty refusals.
- Two-geography weave (`target_city: Phoenix`): passes; outputs contain none of the Tucson-only names/numbers (`Tucson`, `Old Pueblo Cooling`, `Rincon Air Works`, `tucson-reviews.example`, `486`, `377`, `264`, `4.8`, `4.5`, `4.1`).
- `bun run hooks:parity` → 17 pass, 0 fail. `bun run contracts:verify` → `contracts: ok` (only pre-existing `test-audit-backlink-portfolio` warnings).
- `bun test --isolate ./.claude/hooks/tests/orchestrator-wrapper.test.ts` → 17 pass, 0 fail, 77 expects. `bun run hooks:typecheck` → clean.

## Manual arch skill run (criterion 1 report line)

Hand-executed `arch-discover-page-schema` process.md in `/tmp/arch-manual-run` (deleted after; outputs in worktree `.temp/brief-6-evidence/`, gitignored) on a review sitemap (`provider_name: Sunward Air`) with the fixture dossier. Rendered provider_review payload:

```json
[
  {"@type": "Organization", "@id": "https://review-site.test#publisher", "name": "Desert Cooling Reviews", "url": "https://review-site.test/"},
  {"@type": "WebPage", "@id": "https://review-site.test/sunward-air-review/#webpage", "url": "https://review-site.test/sunward-air-review/",
   "name": "Sunward Air Review",
   "about": {"@type": "LocalBusiness", "name": "Sunward Air", "url": "https://www.sunwardair.example/"},
   "description": {"$ref": "content-weaver:page_description"}}
]
```

`about.url` is the dossier `website.value`, not the satellite page URL. Artifact validated against `schema.schema.json`.

## Known limitations

- Multi-word persona credentials through dispatch fail `UNKNOWN_PROPER_NOUN`: the dispatch handoff carries no persona, so its allowlist is dossier names/cities + `Google` only. Production prose follows the full allowlist via subroutine docs; recorded for review, not fixed here.
- `00-network/` has no `phaseInputPaths` rule until provider-dossier merges; the new map entries resolve under `siteRoot` by the default branch. Harmless today (nothing hashes those phases yet).
- Held by design: a false qualitative claim with no number and no unknown name is not caught deterministically.
- `content-weaver:review_body` remains declared though no template references it (brief scoped deletion to the rating slot).
- The sitemap schema has no `providers` field; per-site.md documents the design-verbatim fallback (sitemap `providers` when present, else dossier) without a schema change.

## Unverified criteria

None. All seven brief criteria verified with the evidence above.

## Repair round 1 (check.fix)

Before: `fcc5cff32f7886c3cf9bea1a40f8cfa4e02df07b`. After: `5da9e197571b08be369822499fdd07bc6dd5b59c`.

- Review-B F1: `validateDossierGeography` now rejects `evidenceNames.length !== names.length` (`PROVIDERS_SCHEMA_INVALID: geography <city> extra evidence entry`); regression test appends a ghost evidence entry and asserts the throw.
- Review-A N1 (second half): `validateDossierProvider` requires `Number.isInteger` on non-null `google_review_count.value` (`google_rating` untouched); regression test uses a `4.5` count. A's N2 (D7 as specified), N3 (recorded limitation), N4 (cosmetics) intentionally unchanged.
- Review-B N1: stale `'seeded.review.author.name'` entry removed from the test file's `TOKEN_VALUES`.
- Verification after repair: `bun test ./.claude/skills/write-satellite-content/test/` → 16 pass, 0 fail; criterion-1 grep → no hits, exit 1; `bun run hooks:parity` → 17 pass; `bun run contracts:verify` → `contracts: ok`.
