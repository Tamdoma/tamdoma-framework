# Review B: readable-outbound-links (check.review)

Base: `58f3701efdbd29ea2381cf6e6d6c6d02b16350a9`
Reviewed head: `de5ffc48cf484513a80a573a1f0aa1956766346d`
Blind review; peer review not read. No AREA.md in the diff, so no area-path check
applies. Design exclusions hold: no diff in `link-allocator.ts`, `network-plan.ts`,
`dilutors.schema.json`, JSON-LD templates, or the renderer.

## Findings

### F1 (Fix): validator rejects bindings to non-numeric dossier facts

`resolveBinding` in `content-weaver-contract.ts` throws `CLAIM_BINDING_UNKNOWN_FACT`
when a bound fact claim contains no digits. Reproduced at the reviewed head: a
binding to the existing fact "EPA-certified technicians" with matching provider,
`source_url`, and `observed_at` throws
`CLAIM_BINDING_UNKNOWN_FACT: fact EPA-certified technicians for Acme Air`, even
though the sentence links the provider's recorded profile.

This contradicts the documented rule and the brief: the three review page-kind files
and `per-site.md` require a matching `claim_bindings[]` entry for "every number,
date, or named credential printed about a provider", and named credentials are
routinely non-numeric. Brief criterion 5 requires one binding per sourced claim with
no numeric restriction. Following the documented rule breaks validation, so either
writers omit required bindings or valid pages fail.

Cites: brief criterion 5, plan D12/D13. Fix: drop the `numbers.length === 0` failure
in the fact branch so numberless bindings resolve (validating fact existence plus
`source_url`/`observed_at`) and cover no number; the sentence loop already treats
empty `numbers` safely via `includes`.

### N1 (Nit): unused import in verify-network.ts

`CLAIM_CHECK_KIND` is imported from `assemble-page.ts` but never used (verify maps
kinds through its own `ITEM_KIND`). Dead import only; remove it during repair.

## Verified without findings

- Probe CLI, `POOLS_SOURCE_REJECTED` naming all URLs, and frozen title from fetched
  title match D1-D4; rejection keys only on `probe.*`.
- GBP field shape, URL rule, and `PROVIDERS_GBP_INVALID` in builder plus dossier
  loader match D9; research docs teach resolve-and-confirm.
- Writer-written dilutor links, D6/D7 acceptance, D8 writer anchors in assembly and
  finalize, and the QK-O1 planned-page exemption threading
  (`pageSlug`/`plannedTopnSlug`, fail-closed null) match the plan and notes.
- E2E runs real pool build, providers, assembly, verify, and renderer with no mocks
  of units under test; all criterion-8 positive and negative cases pinned with named
  errors; temp stdout path recorded in the report.
- `claim_bindings` required on final evidence is consistent: assembly writes `[]`
  when the draft omits it, verify reads tolerantly, and number-bearing pages without
  bindings still fail `CLAIM_BINDING_MISSING`.
- Greps confirm no `[[DILUTOR_PLACEHOLDER_N]]` outside the inert config key and no
  `Source: <url>` under live skills.

## Verification evidence

- Blocking checks at reviewed head: `hooks:parity` 17/0, `contracts:verify` ok.
- Suites at reviewed head: arch 55/0, e2e 10/10, write-satellite-content 150 pass
  with 3 `phase-close.test.ts` failures reproduced identically at clean base
  (pre-existing, unrelated); `run-fixture-network.ts` and cast `run-fixtures.ts`
  fully green; `hooks:selftest` 1895/0.
- F1 reproduction script `/tmp/repro-nonnum.ts` throws as quoted above.

## Verdict

`fix` (F1 blocks; N1 rides along).
