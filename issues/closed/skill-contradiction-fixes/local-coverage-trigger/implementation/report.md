# Implementation report: local-coverage-trigger

Base: `d0187e139f8248e00233a5a1f8565612e4e16a9c` · Head: `2d95fbc54` (one commit, worker `sa-1` cherry-picked onto lane)

## Row record (K4)

- Old expectation verbatim: Page Type Trigger `homepage AND (service-detail OR industry-detail)`; sentence "the IA page metadata includes a homepage plus at least one service-detail or industry-detail page".
- New expectation verbatim: Page Type Trigger `SERVICE`; sentence "the IA page metadata includes at least one page with pageType `SERVICE`".
- Evidence: fork `components-verifier.md` answer 1a; `arch-create-ia` local templates emit `CUSTOM`/`SERVICE` (`architecture-template-physical-location-business.md:35-40`, landed by pagetype-forms `14e8e0943`); K4 J4 confirmed the old tokens were write-content unit-spec keys, never IA pageTypes, so the old check could never fire.
- Affected readers: verifier script (parses the contract table), gap-analysis step 3.7, write-content step 2.6c, four fixtures. No other parser of the table exists (grep: `contracts-verify.ts` and hooks tests contain no `local-business` references).
- Retained coverage: same four fixtures, same two required component IDs, same HALT string; positive still requires both IDs, three negatives still assert empty.
- Two-direction proof (both must fail):
  - Direction A — base verifier + base contract on new fixtures: `bun scripts/verify-local-business-coverage.ts` in scratch → exit 1, `FAIL plb-plumbing-positive required_component_ids mismatch expected: ["comp-section-client-gallery","comp-section-service-area-grid"] actual: []`.
  - Direction B — head verifier + head contract on old fixtures/text: same run → exit 1, identical `FAIL plb-plumbing-positive` mismatch (`actual: []`).
  - Control — all-base scratch: exit 0.
- No-shrink count: fixture cases 4→4, `required_component_ids` totals unchanged (2 positive), assertions per fixture unchanged.

## Changed files and reasons

- `.claude/skills/design-create-components/scripts/verify-local-business-coverage.ts` — `rowIsSatisfied` now requires `normalizePageType(row.pageTypeTrigger) === "service"` and `pageTypes.has("service")` (normalization needed because `splitMarkdownRow` preserves case); PASS line prints required IDs for readability.
- `.claude/skills/design-create-components/kit/contracts.md` — :110 sentence and :123-124 trigger cells → `SERVICE`.
- `.claude/skills/design-create-components/subroutines/analysis/gap-analysis.md` — :170 precondition → at least one page with pageType `SERVICE`.
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — :198 trigger → IA carries at least one `SERVICE` page (`business.type` kept: it is this skill's local input name).
- Four `kit/fixtures/local-business-coverage/*/handoff.json` — `pageType` values only: `homepage`→`CUSTOM`, `service-detail`→`SERVICE`. `title`, `url`, `contentPath`, `$schema`, `expected.json` untouched.

## Commands and results (head)

- `bun run hooks:parity` — 17 pass / 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in `test-audit-backlink-portfolio`, untouched).
- `bun run test:local-business-coverage` — verifier all-PASS, `2 positive components, 0 inert`; aggregation test 3 pass / 0 fail.
- `bun run test:ecommerce-coverage` — all PASS, 12 positive components.
- `bun run hooks:selftest` — 2206 pass / 0 fail (wall time ~111 s).
- Grep `homepage AND|industry-detail|service-detail` over all touched surfaces — zero matches.
- Fixture diff — only `pageType` values changed (handoff entry format unchanged, criterion 4).

All commands sized seconds except `hooks:selftest` (~2 min).

## Docs

No agent doc affected. Human-doc gap recorded per plan D4: `.claude/docs/llm-context.md:64` still states the old homepage-plus-detail rule — `.claude/docs/` is excluded from leaf scope, not edited. `canonical-data-sources.md:52` verified unaffected (unit-spec keys, not IA pageTypes).

## Known limitations / unverified criteria

- None unverified. `plb-plumbing-negative-no-detail` exercises "no SERVICE page" under the new rule (CUSTOM-only handoff); directory name retained per plan D3.
- Worker return folded: commit `0e6234f` (= `2d95fbc54` post-pick), all five brief criteria verified by worker, no limitations reported.
