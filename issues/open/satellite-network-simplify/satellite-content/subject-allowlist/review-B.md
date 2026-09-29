# Review-B: subject-allowlist

Blind initial review; peer review not read. No debate artifacts exist (debate: no, expected).

- Base: `3a6ad12d27c887883cfc897e72d455c634289018`
- Reviewed head: `e03b5ac4e3a6d132ea6d7a6a070f9674013c6786`
- Verdict: `nits`

## Decisions vs diff

- D1: assembly untouched — `assemble-page.ts`, `assertKnownProperNouns`, `unknownProperNoun` absent from diff. Pass.
- D2/D3: helper extracts title runs with assembly's pattern verbatim (`content-weaver-contract.ts:1004` vs `assemble-page.ts:190` and `:1021`, identical save the `g` flag `matchAll` requires) plus verbatim `city`/`geo_scope`. Pass.
- D4: `buildReviewProperNounAllowlist` unchanged (diff is pure addition around it); merge lives in prep. Pass.
- D5: single write site `prepare-briefs.ts:715`; `SitemapPage` extended; `sitemapPage` in scope from line 704 with `?? {}` covering update-cycle paths. Pass.
- D6: Set dedupe, trim/skip blanks in helper, longest-first sort at both levels. Pass.
- D7/D8: real-prep test with `rita-ranch` service_city page + sibling, assembly oracle, foreign-noun control on both briefs. Pass.
- D9: SKILL.md sentence extended; second build-source claim in `page-kind-about.md:18` also fixed. My grep confirms these are the only two build-source enumerations and kit/prep.md carry zero allowlist claims. Pass.

## Criteria vs tests

- AC1-AC3: asserted literally in the U3 test (contain / not-contain / oracle null / oracle non-null ×2) plus schema validation of both briefs. No mocks of the unit under test; real prep binary and real assembly oracle.
- AC4: report pastes fail-first evidence (`Expected to contain: "Rita Ranch" / Received: [ "Client Co", "Tucson" ]` with the merge reverted, 26/26 restored). Non-vacuous.
- AC5: blocking `checks` (parity, contracts) green; hooks:typecheck, fixture-network, live-plan, skills:scan green. The 4 skill-suite failures and 11 lint errors are proven pre-existing by detached base worktrees with identical counts, documented in the report. No material report gap.
- AC6: diff is exactly 6 files; schema, assembly, verify, live-replay untouched; offline only. Pass.
- Design exclusions respected. No AREA.md in diff. Ponytail: minimal additive diff, pattern reuse justified (a shared constant would touch frozen assembly files).

## Reviewer verification (own runs on reviewed head)

- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` → 26 pass, 0 fail.
- `bun test ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` → exit 0, 49 `ok`, zero `not ok`.
- Pattern/write-site/scope/doc greps pasted in the pass transcript; all match the claims above.

## Findings

- N1 (Nit): `page-kind-about.md:18` now nests parentheses ("subject entities (sitemap title and `city`/`geo_scope`)" inside the outer "(built from …)"). Accurate and renders fine; slightly awkward to read. Reason for Nit: cosmetic only, not worth a repair round.

No Fix. No reusable lesson (the stale catalog count is an instance of already-recorded red-baseline drift, not a new mechanism).
