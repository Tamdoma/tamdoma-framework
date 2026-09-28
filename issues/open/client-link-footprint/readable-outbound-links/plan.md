# Plan: readable-outbound-links

Direct synthesis (`debate: no`). Sources: `brief.md`, `design.md`, live tree at
`issues/worktrees/readable-outbound-links`. No credentials (brief: none; design names
no variables), so no env check applies. No dependency: `one-client-link` runs in
parallel and owns client-link counting; this leaf only enforces rank-item shape.

Brief/design conflict note: design QG-O1 bans every provider-website link while QJ
(also carried by the design) keeps the client's #1 rank-item website link. Design wins
and the two reconcile exactly as brief criterion 5 states: the item-1 client-URL link
is the single exemption. No other conflict found.

## Read-first

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts`
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts`
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`
- `.claude/skills/arch-discover-providers/schemas/pool-observations.schema.json`
- `.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json`
- `.claude/skills/arch-discover-providers/schemas/providers.schema.json`
- `.claude/skills/write-satellite-content/data/page-evidence.schema.json`
- `.claude/skills/write-satellite-content/data/page-brief.schema.json`
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json`
- `.claude/skills/write-satellite-content/test/review-page-contracts.test.ts`
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md`
- `learnings/history/2026-09-22-sourced-number-value-keyed-misattribution.md`
- `learnings/history/2026-09-27-grep-absence-check-self-match.md`
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md`

## Decisions

- D1: New checked-in probe script
  `.claude/skills/arch-discover-providers/scripts/probe-source.ts`, usage
  `bun scripts/probe-source.ts --url <https-url>`. One fetch attempt, 20s timeout,
  redirects followed. Exit 0 prints one JSON object
  `{url, http_status, final_url, fetched_title, probed_at}` where `fetched_title` is
  the first `<title>` trimmed (`""` when absent) and `probed_at` is `YYYY-MM-DD`.
  Exit 1 `PROBE_TRANSPORT_FAILED` only when no HTTP response arrives; research then
  drops the candidate and records nothing. Research runs it through Bash once per
  citations-pool candidate and pastes the JSON into the observations file.
- D2: `pool-observations.schema.json` `citationEntry` gains required
  `probe: {http_status: integer, final_url: uri, fetched_title: string,
  probed_at: date}`. A citation without probe output halts `POOLS_SCHEMA_INVALID`.
  Probe scope is citations-pool entries only; provider-fact `source_url` values stay
  session-reported (see L2).
- D3: `build-pools.ts` rejects a citation when `probe.http_status` is not 2xx or
  `probe.fetched_title` matches the D4 list or is empty. Rejection keys only on
  `probe.*`, never on the session `title`. All rejections in one run halt together
  as `POOLS_SOURCE_REJECTED` with detail `url -> reason` per URL. Frozen
  `citations.json` keeps its shape with `title` set to the fetched title.
- D4: Rejection title match is case-insensitive substring on: `attention required`,
  `just a moment`, `verify you are human`, `access denied`, `forbidden`,
  `not found`, `page not found`, `403`, `404`. Reasons: `http-status-<code>`,
  `bot-check:<match>`, `error-page:<match>`, `empty-title`.
- D5: The writer emits dilutor links directly as Markdown `[worded anchor](url)`.
  `DILUTOR_TOKEN_PATTERN`, `injectDilutors`, and every `[[DILUTOR_PLACEHOLDER_N]]`
  path in scripts, docs, and fixtures are removed. `dilutors[]` in plan files, briefs,
  and schemas keeps `{url, title}` with the title as writer context only.
- D6: Assembly accepts a page only when every planned dilutor URL is linked exactly
  once with nonempty anchor text that is not a URL (fails when the anchor matches
  `^https?://` or equals the target). Findings: `dilutor_link_missing`,
  `dilutor_link_duplicate`, `dilutor_anchor_empty`, `dilutor_anchor_is_url`.
- D7: Any absolute `http(s)` link in reader text must target a planned dilutor URL,
  the brief's planned client URL, or a dossier `google_business_profile` value.
  Anything else is `outbound_link_unplanned`. Relative links keep existing behavior.
- D8: `finalize-network.ts` manifest dilutor entries record `anchor_text` parsed from
  the final body, not the planned title. `weave-manifest.schema.json` is unchanged.
- D9: `provider-observations.schema.json` and `providers.schema.json` gain required
  `google_business_profile`: `null` or `{value, source_url, observed_at}`.
  `build-providers.ts` passes it through and rejects a non-null value unless it
  matches `^https://www\.google\.com/maps/place/\S+` or
  `^https://www\.google\.com/maps/search/\?\S+` with query params `api=1`, nonempty
  `query`, nonempty `query_place_id`. Named error `PROVIDERS_GBP_INVALID` naming the
  provider. `loadProvidersDossier`/`validateDossierProvider` enforce the same shape.
  Research resolves share links to one of these forms and confirms the profile belongs
  to the provider and city; that confirmation is session judgment, recorded by the
  observation existing at all.
- D10: Review citation form on `provider_review`, `topn_list`, `comparison`:
  (a) a sourced provider fact links its supporting words to that provider's recorded
  profile URL; (b) several facts on one profile may share one page-level line
  `Source: [Name](profile-url), YYYY-MM-DD`; (c) a fact whose binding `source_url`
  host equals a dossier provider website host names that host in plain text with no
  link and no scheme (e.g. `sunwardair.example`), inline or as
  `Source: host, YYYY-MM-DD`; (d) a provider with null profile gets form (c) for
  website facts and no link otherwise. Original `source_url` stays in evidence only.
- D11: On `topn_list` pages a rank item is a line matching `^\d+\.\s`. Items 2+
  contain no link of any kind. Item 1 contains links only when every link target
  equals the brief's planned client URL. Facts inside rank items still need bindings;
  profile source lines and planned dilutors sit outside rank-item lines. No separate
  root-page marker: `one-client-link` owns which briefs carry the planned client link,
  this leaf only enforces the shape above.
- D12: `page-evidence.schema.json` gains `claim_bindings[]`, each
  `{claim, provider, dossier_ref, source_url, observed_at}` where `dossier_ref` is
  `{kind: fact|google_rating|google_review_count|ranking_evidence, key}` (`key` is
  the fact claim text or the measurement name). Bindings are covered by the existing
  `generation.body_sha256` hash: assembly and verify run binding checks only after the
  body-hash checks pass, so a body edit after binding fails first as a stale hash.
- D13: `assertClaimBindings(body, bindings, geography, opts)` in
  `content-weaver-contract.ts` replaces `assertSourcedNumbers`; nothing strips links
  before checking. `opts` carries planned dilutor URLs, the planned client URL, and
  the page kind. Fail codes:
  `RAW_URL_IN_TEXT`, `CLAIM_BINDING_MISSING`, `CLAIM_BINDING_UNKNOWN_FACT`,
  `CLAIM_BINDING_WRONG_PROVIDER`, `PROVIDER_LINK_WRONG_TARGET`,
  `PROVIDER_WEBSITE_LINKED`, `RANK_ITEM_LINK_FORBIDDEN`, `CLIENT_LINK_MISPLACED`,
  plus the D6 codes and `OUTBOUND_LINK_UNPLANNED`. Sentence rule: each body sentence
  containing a number equal to a dossier value for any provider needs a binding for
  that number whose provider is among the sentence's inline profile-link providers
  or page-level shared-line providers; website-form facts need the host in plain text
  outside link spans instead. Whether a paraphrase is supported stays session
  judgment. `runReviewPageChecks` maps these to refusal reason `unsourced_number`
  for the e2e-shaped messages plus the new codes verbatim.
- D14: No title-equality rejection anywhere: a fetched title reused as anchor text is
  accepted when the `anchor-text-probe` session judgment says YES.
- D15: The writer brief for criterion 6 is `per-site.md` step 3 (the instruction the
  writing session follows). It and the three review page-kind files each carry the
  citation form in plain words with one example. `Source: <url>` wording is deleted
  everywhere it appears.
- D16: Unchanged surfaces: `link-allocator.ts`, `network-plan.ts` (title stays
  metadata; rejection happens upstream in D3), `dilutors.schema.json`,
  `link-plan.schema.json`, `arch-discover-page-schema` templates and JSON-LD,
  `dev-render-satellite` (no new frozen renderer version; the e2e asserts on
  tag-stripped rendered HTML), and the inert `dilutor_placeholder_token` config key
  (no code reads it; removal is adjacent cleanup). Per-page-kind
  `dilutor_placeholder_count` labels are renamed to `dilutor_link_count` (prose only,
  meaning brief `dilutors[]` length).
- D17: E2E test at
  `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
  runs real `build-pools` (from recorded probe-outcome fixtures, no network),
  brief shaping, `assemble-page.ts` with checked-in fixture bodies standing in for
  the writer, the validator, and the real renderer on one review site and one
  informational site. Positive render assertions plus one negative case per D13 code
  in criterion 8, each failing with its named error. Stdout is saved under
  `os.tmpdir()` and the implementation report records command, exit result, and path.

## Interfaces

- Probe JSON: `{url: string, http_status: number, final_url: string,
  fetched_title: string, probed_at: YYYY-MM-DD}`.
- Citation observation: existing fields plus required `probe` (D2).
- GBP sourced object: `{value: profile URL per D9, source_url: string,
  observed_at: YYYY-MM-DD} | null`, required key on observations and frozen providers.
- Claim binding: `{claim: string, provider: string,
  dossier_ref: {kind, key}, source_url: string, observed_at: YYYY-MM-DD}`.
- Shared source line: `Source: [Name](profile-url), YYYY-MM-DD` or
  `Source: host, YYYY-MM-DD` (host without scheme or path).
- Validator call: `assertClaimBindings(body, bindings, geography,
  {dilutorUrls, clientUrl, pageKind})`.

## Acceptance criteria

- AC1 (brief 1): fixture pool with a Cloudflare "Attention Required!" page, a 403,
  and a 404 halts `POOLS_SOURCE_REJECTED` naming all three URLs with reasons; no
  rejection keys on a session-reported value.
- AC2 (brief 2): weave accepts a page only when every planned dilutor URL is linked
  exactly once with nonempty non-URL anchor text; manifest records the writer anchor;
  no `[[DILUTOR_PLACEHOLDER_N]]` path remains in scripts or live docs; outbound
  absolute links are limited to D7; title-as-anchor passes with a YES probe judgment.
- AC3 (brief 3): observations and frozen providers carry `google_business_profile`
  per D9; share-link resolution and generic-search/host rejection are covered by
  unit tests with the named error.
- AC4 (brief 4): review/top-N/comparison fixtures show inline profile links, one
  shared source line, one plain-text website-only fact, no provider-website link
  except the exempt item-1 client link, and no link in any other rank item.
- AC5 (brief 5): validator fails each of raw URL (bare and code-span), missing
  binding, wrong-provider binding on a shared number, non-profile provider link,
  provider-website link, competitor rank-item link, misplaced client link, and stale
  body hash with its named code; the exempt item-1 client link passes.
- AC6 (brief 6): the three page-kind files and `per-site.md` step 3 describe the form
  with one example each; `Source: <url>` appears nowhere outside historical issues/.
- AC7 (brief 7): rendered visible text carries no raw source URL; JSON-LD templates
  untouched and `LocalBusiness.url` still holds website URLs.
- AC8 (brief 8): the e2e test runs green, its output file exists under the OS temp
  directory, and the report records command, exit result, and path.
- AC9 (brief 9): `bun run hooks:parity && bun run contracts:verify` passes.

## Ordered file/criterion checklist

1. `arch-discover-providers/scripts/probe-source.ts` (new, AC1): implement D1; verify
   with unit tests using a local `Bun.serve` fixture (statuses, redirect, title
   forms, transport failure) — never external network in tests.
2. `arch-discover-providers/schemas/pool-observations.schema.json` (AC1): add D2
   `probe`; verify by schema unit test (missing probe rejects).
3. `arch-discover-providers/scripts/build-pools.ts` (AC1): implement D3/D4; verify by
   unit test with the three-fixture halt naming all URLs plus a clean-pool pass.
4. `arch-discover-providers/schemas/provider-observations.schema.json` and
   `schemas/providers.schema.json` (AC3): add D9 field; verify by schema tests.
5. `arch-discover-providers/scripts/build-providers.ts` (AC3): pass-through plus D9
   validation; verify by unit tests (null, place URL, search URL, generic search,
   wrong host, bad params).
6. `write-satellite-content/scripts/content-weaver-contract.ts` (AC2, AC4, AC5):
   remove `injectDilutors`/token; extend dossier types plus loader for D9;
   implement `assertClaimBindings` per D13 and rewire `runReviewPageChecks`; verify by
   contract unit tests, one per fail code, plus the shared-number wrong-provider case
   from the 2026-09-22 lesson.
7. `write-satellite-content/data/page-evidence.schema.json` (AC5): add D12
   `claim_bindings`; verify by schema tests.
8. `write-satellite-content/scripts/assemble-page.ts` (AC2, AC5): drop placeholder
   injection; validate writer dilutor links per D6/D7; run `assertClaimBindings` on
   the final body with draft bindings; verify by assembly tests.
9. `write-satellite-content/scripts/verify-network.ts` (AC5): rerun the same checks
   on committed pages; extend `ITEM_KIND` with the new codes; verify by verify tests.
10. `write-satellite-content/scripts/prepare-briefs.ts` + `data/page-brief.schema.json`
    (AC4): pass provider context with GBP through (additive only); verify by prep tests.
11. `write-satellite-content/scripts/finalize-network.ts` (AC2): D8 writer anchors in
    manifest; verify by finalize tests.
12. Agent/human docs (AC6): one line per doc —
    - `write-satellite-content/SKILL.md`: placeholder contract line becomes
      writer-links-directly.
    - `write-satellite-content/subroutines/phases/per-site.md`: step 3 is the writer
      brief; add citation-form prose with one example plus direct-link instructions.
    - `write-satellite-content/subroutines/finalize/dilutor-injection.md`: rewrite for
      writer-written links and assembly validation.
    - `write-satellite-content/subroutines/targeted/page-kind-provider_review.md`:
      new citation prose with one example; drop `Source: <url>`.
    - `write-satellite-content/subroutines/targeted/page-kind-topn_list.md`: same plus
      rank-item link ban with one example.
    - `write-satellite-content/subroutines/targeted/page-kind-comparison.md`: same with
      one example.
    - `write-satellite-content/subroutines/targeted/page-kind-about.md`: tokens become
      direct dilutor links via `dilutor_link_count`.
    - `write-satellite-content/subroutines/targeted/page-kind-article.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-blog_post.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-contact.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-geo_cluster.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-home.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-question_detail.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-service.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-service_city.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-topic_cluster.md`: same.
    - `write-satellite-content/subroutines/targeted/page-kind-topic_hub.md`: same.
    - `write-satellite-content/subroutines/targeted/repair-links.md`: new finding codes.
    - `write-satellite-content/subroutines/targeted/repair-paragraphs.md`: new codes.
    - `write-satellite-content/subroutines/targeted/repair-review.md`: new codes.
    - `write-satellite-content/subroutines/validation/anchor-text-probe.md`: one line
      that title-as-anchor passes on a YES judgment.
    - `write-satellite-content/kit/quickref.md`: evidence draft gains claim bindings;
      writer links directly.
    - `write-satellite-batch/SKILL.md`: worker final-body hashing without injection
      helpers; evidence draft gains claim bindings.
    - `arch-discover-providers/subroutines/discovery/search-pools-citations.md`: probe
      every citation candidate through Bash.
    - `arch-discover-providers/subroutines/discovery/search-providers.md`: capture GBP,
      resolve share links, confirm provider and city.
    - `arch-discover-providers/subroutines/finalize/build-pools-file.md`: document
      `POOLS_SOURCE_REJECTED`.
    - `arch-discover-providers/subroutines/finalize/build-providers-file.md`: document
      `PROVIDERS_GBP_INVALID`.
    - `arch-discover-providers/kit/quickref.md`: probe plus GBP one-liners.
    - No human-facing doc under `docs/` describes this surface; none is affected.
13. Existing tests and fixtures pinning the old form (AC2, AC5): update
    `content-weaver-contract.test.ts`, `assemble-page.test.ts`, `verify-network.test.ts`,
    `review-page-contracts.test.ts`, `finalize-network.test.ts`, `prepare-briefs*.test.ts`,
    `build-pools.test.ts`, `build-providers.test.ts`, fixture bodies under
    `write-satellite-content/test/fixtures/bodies/`, and
    `cast-satellite-status-report/test/run-fixtures.ts` only where they assert removed
    behavior; grep-absence checks must exclude their own guard scope per the
    2026-09-27 lesson.
14. E2E test plus fixtures (AC4, AC7, AC8): implement D17; verify by running it with
    the `./` path prefix per the 2026-09-13 lesson and confirming the temp output file.

## Concrete verification

- `bun test ./<each touched test file>` per item, then the e2e file.
- `bun run hooks:parity && bun run contracts:verify` (AC9).
- `grep -rn "DILUTOR_PLACEHOLDER" .claude/skills/ | grep -v "dilutor_placeholder_token"`
  returns only historical hits under `issues/` (none under live skills).
- `grep -rn "Source: <url>" .claude/skills/` returns nothing.

## Implementation notes (2026-09-28, operator correction QK-O1)

The chart seat corrected the plan's `root top-N page` premise: every review site has a
homepage at `/` plus several top-N lists, and the planner picks one top-N list per
review site whose client `#1` item alone links the client website. `Root top-N page`
in brief criteria 4, 5, 8 and plan D11/AC4/AC5 is read as `the planned top-N page`,
which `one-client-link` records in its link plan. This refines D11 without changing
any locked decision: the validator exemption applies only to the first rank item of
that planned page. Concretely the validator takes the planned page as an explicit
input (`pageSlug` plus nullable `plannedTopnSlug`; exemption iff they match on a
`topn_list` page with the planned client URL target), assembly/verify thread it from
a new optional brief field `planned_topn_slug`, and prep passes it through from the
link plan when present. Populating the link-plan record stays sibling-owned per the
design exclusion. Applied by unit U6 to the contract, call sites, tests, and the
rank-item docs; U5 covers the planned-page e2e cases.

## Repair notes (2026-09-28, check.fix round 1)

Both initial reviews filed the same Fix: `resolveBinding` rejects bindings to real
non-numeric dossier facts (`numbers.length === 0` fail), contradicting the documented
`claim_bindings[]` rule for named credentials and brief criterion 5. Repair drops
that fail so numberless bindings resolve and cover no number. Also repaired: the
unused `CLAIM_CHECK_KIND` import in verify (review-B N1), the
`PROVIDER_LINK_WRONG_TARGET` check firing on relative targets (review-A N1; D7 keeps
relative-link behavior, so the check now applies to `^https?://` targets only), and
the stale `EMPTY_GEOGRAPHY` comments in assembly/verify (review-A N3; behavior is per
plan, comments corrected). Deferred: review-A N2 (raw-URL scan of non-dilutor
anchors is new behavior beyond the plan's link-stripped rule; needs acceptance
criteria, not a repair-round invention) and N4 (schema-required citation `title` is
dead but harmless input). No criterion weakened; no passing test altered except by
the F1 behavior change it pins.

## Open limitations

- L1: the probe is point-in-time; a page can change or bot-wall after probing and the
  pool holds no recheck.
- L2: provider-fact `source_url` values stay session-reported; only citations-pool
  candidates are probe-gated.
- L3: whether a paraphrase is supported by its bound fact stays the writing session's
  judgment; the validator checks attribution shape, not semantic support.
