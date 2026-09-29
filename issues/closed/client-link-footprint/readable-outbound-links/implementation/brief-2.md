# Brief U2: citation validator core (content-weaver-contract)

## 1. Goal

Implement plan D5 (contract part), D9 (dossier side), D12 (schema), D13, D14: remove
title injection, carry GBP through the dossier, add claim bindings, and replace the
number check with the link-aware citation validator.

## 2. Numbered acceptance criteria

- AC2.1: `injectDilutors`, `DILUTOR_TOKEN_PATTERN`, and placeholder handling are gone
  from `content-weaver-contract.ts`. `injectClientLink`, `bodyLinks`, and the
  proper-noun/methodology checks are unchanged in behavior.
- AC2.2: `DossierProvider` gains `google_business_profile` (null or
  `{value, source_url, observed_at}`); `validateDossierProvider` enforces the D9 URL
  rule (`^https://www\.google\.com/maps/place/\S+`, or `/maps/search/?` with
  `api=1`, nonempty `query`, nonempty `query_place_id`); violations throw
  `PROVIDERS_GBP_INVALID` naming the provider.
- AC2.3: `page-evidence.schema.json` gains `claim_bindings[]`, each
  `{claim, provider, dossier_ref: {kind: fact|google_rating|google_review_count|ranking_evidence, key}, source_url, observed_at}`.
- AC2.4: `assertClaimBindings(body, bindings, geography, {dilutorUrls, clientUrl, pageKind})`
  fails with the exact codes below and nothing strips links before checking:
  `RAW_URL_IN_TEXT` (bare URL or code-span URL outside link targets),
  `CLAIM_BINDING_MISSING`, `CLAIM_BINDING_UNKNOWN_FACT` (no matching dossier
  fact/measurement or `source_url`/`observed_at` mismatch),
  `CLAIM_BINDING_WRONG_PROVIDER` (shared-number sentence bound to a provider not
  among the sentence's inline profile links or page-level shared lines),
  `PROVIDER_LINK_WRONG_TARGET`, `PROVIDER_WEBSITE_LINKED`, `RANK_ITEM_LINK_FORBIDDEN`
  (rank item = line matching `^\d+\.\s` on `topn_list`; items 2+ link-free, item 1
  only client-URL links), `CLIENT_LINK_MISPLACED`, `DILUTOR_LINK_MISSING`,
  `DILUTOR_LINK_DUPLICATE`, `DILUTOR_ANCHOR_EMPTY`, `DILUTOR_ANCHOR_IS_URL`,
  `OUTBOUND_LINK_UNPLANNED` (absolute http(s) target outside planned dilutors,
  planned client URL, dossier profiles; relative links ignored).
  Sentence rule: each body sentence containing a number equal to a dossier value
  needs a binding whose provider is covered by an inline profile link or a
  page-level `Source: [Name](profile-url), YYYY-MM-DD` line; website-form facts
  (binding `source_url` host equals a dossier provider website host, or provider
  profile null) need the bare host in plain text outside link spans instead.
- AC2.5: a fetched title reused as anchor text passes (no title-equality rejection).
- AC2.6: `runReviewPageChecks` runs the new validator; `content-weaver-contract.test.ts`
  and `review-page-contracts.test.ts` are updated only where they assert removed
  behavior (old `Source: <url>` form, injected titles, stripped-link numbers) and pass.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`
- `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`
- `learnings/history/2026-09-22-sourced-number-value-keyed-misattribution.md`
- Copy the existing `bodyLinks` parser and `*_INVALID` throw style in the contract.
- This skill folder's `ponytail.md` (ask B for path if unreachable; reuse first,
  smallest diff, no new abstractions).

## 4. Change list and needed interfaces

Files owned (no other unit touches these):
`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`,
`.claude/skills/write-satellite-content/data/page-evidence.schema.json`,
`.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`,
`.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`.

- Delete `injectDilutors`, `DILUTOR_TOKEN_PATTERN`; keep `DILUTOR_MIN/MAX`-style
  range enforcement to callers (U3).
- `DossierProvider` plus `validateDossierProvider`: D9 field and rule.
- Export `assertClaimBindings` with the section 2 signature; export a
  `rankItems(body)` helper returning `[{item, line}]` for `^\d+\.\s` lines (U3/U5 reuse).
- Keep `assertSourcedNumbers` deleted (replaced); keep `stripMarkdownLinks` only for
  the proper-noun check.
- No prerequisites must land first. U3 consumes `assertClaimBindings`,
  `ClaimBinding`, `rankItems`, and the D9 dossier field from this unit.

## 5. Do-not, reasons and exceptions

- Do not touch `assemble-page.ts`, `verify-network.ts`, `prepare-briefs.ts`, or
  `finalize-network.ts`: U3 owns them. Exception: none.
- Do not add title-equality rejection: plan D14 forbids it. Exception: none.
- Do not change proper-noun or methodology check behavior: out of scope.
  Exception: none.
- Do not change scope or an interface on conflict: return a mismatch with evidence
  to the plan author instead. Exception: a revised brief from B authorizing it.
- Restated: stay inside the four owned files, forbid no title reuse, keep sibling
  checks intact, and mismatch rather than rescoping.

## 6. Ordered steps

1. Validator tests first (AC2.4): one failing test per fail code plus the
   shared-number wrong-provider case; show red.
2. Contract edit (AC2.1, AC2.2, AC2.4, AC2.5): delete injection, add GBP and
   `assertClaimBindings`, rewire `runReviewPageChecks`; show green.
3. Evidence schema `claim_bindings` (AC2.3): schema test first, then edit.
4. Existing contract/review tests (AC2.6): update only removed-behavior assertions.
5. Run section 7, then reread section 8 and fill the report.

Advisory size: about 4 files and under 20 turns; work clearly beyond it returns a
mismatch with evidence, not a hard cutoff.

## 7. Commands

From the worktree root, after `bun install`:

```bash
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks (with `./` prefix):
`bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`
`bun test ./.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`
Do not run the full suite; B runs it.

## 8. Done-when, evidence and report

Done when AC2.1-AC2.6 hold with red/green evidence and section 7 passes. Commit only
owned paths in the worktree and return the commit ID with pasted command results.
Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
