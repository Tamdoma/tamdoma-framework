# Review A: verify-subject-allowlist (check.review)

- Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`
- Reviewed head: `cded0abe2a54a0d865073ddc00060a1d05ad637d`
- Debate: no — positions-A/rebuttal-A absent as expected.

## Diff scope

6 files: `content-weaver-contract.ts`, `prepare-briefs.ts`, `verify-network.ts`, and their three test files. No `AREA.md` or docs touched; no files under `issues/` on the branch; worktree clean at head.

## Verified against plan

- D1: `buildPageProperNounAllowlist` is the exact expression prep inlined before (`Set` merge + longest-first sort) extracted into one exported function. Byte-identical rule.
- D2: `briefJson` now calls the builder; `sitemapPage` lookup (`p.slug === fields.slug`) unchanged.
- D3: `checkPage` builds the per-page list from `site.allowlist` + prep-brief `title` (fallback frontmatter title, then slug) + `pagesBySlug.get(slug) ?? {}` — the same inputs prep used, since prep writes `fields.title` into `brief.title` and keys its sitemap lookup by the same slug. Feeds both the paragraph scan and review `ctx.allowlist`; `unknown_proper_noun` dedup in the review loop is preserved.
- D4: `pagesBySlug` rides the existing sitemap read; `pagesBySlug.clear()` in the catch keeps the fallback correct on a partial parse.
- D5: both `repairBrief` fallbacks call the same builder. The `dilutor_choice` title `'Dilutor choice ' + slug` yields no title entities (single-capitalized-word run fails the regex) and no `dilutor-choice-*` slug is a sitemap page, so `{}` — identical to prep's `?? {}`.
- D6: (a) 3 builder unit blocks, (b) 3 gate tests (own-subject clean / foreign noun fails / sibling isolation) with fail-first evidence in the report, (c) equality test on real prep output asserting the contract against an independent recomputation, as specified.
- D7: no change to finding codes, repair envelope, assembly, live-replay, or docs. Confirmed.

## Docs

No `AREA.md` in the diff. SKILL.md:110 describes only the brief's `proper_noun_allowlist` composition — still accurate; the verify gate's allowlist source is not documented anywhere, so no documented behavior changed and no claim is wrong.

## Evidence

- `bun ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — all ok incl. 3 new builder blocks.
- `bun test verify-network.test.ts prepare-briefs.test.ts content-weaver-contract.test.ts` — 62 pass, 0 fail (36 incl. 3 D6b, 26 prep).
- `bun test prepare-briefs-live-plan.test.ts` — 2 pass (B2.1/B2.2 + D6c, 1308 expects).
- `AKROGON_BASE=67f9c6f64 bun run hooks:parity && bun run contracts:verify` — parity green, `contracts: ok` (pre-existing test-audit warnings only).
- `bun run test:satellite-fixture-network` — all suites PASS, determinism 352 files / 0 mismatches.
- `bun run hooks:typecheck` — clean.
- `framework:verify` lint claim checked: the 6 touched files carry 3 errors / 30 warnings — a reconstructed base worktree of the same 6 files yields 3 / 30, and all 3 error lines (620, 679, 995 in content-weaver-contract.ts) are outside the diff hunks. Repo-wide: 11 errors, all in untouched files or pre-existing lines. Report's pre-existing-failure evidence holds; remaining info-level bump (+10 `useTemplate` infos in new test code) is non-blocking.
- The 4 write-satellite-content suite failures in the report sit in `phase-close` (hooks pretool) and `readable-outbound-links-e2e` (assembly anchor judgment) — outside this diff's blast radius; base-reproduction evidence accepted.

## Concrete scenario

A page titled `Custom Shower Systems And Body Sprays` whose paragraph-1 names that subject: prep now writes the subject into `proper_noun_allowlist`, verify recomputes the identical list, `unknownProperNoun` strips it — D6b test asserts `repairs: []`. The same name on a sibling page yields `unknown_proper_noun` — D6b sibling test asserts it. AC1/AC2/AC3 verified; AC4 holds under the leaf-verifiable reading (no new failures in touched code; all repo reds pre-existing).

## Findings

None. No Fix, no Nit.

## Verdict

ready

## Merge (slot A)

- Rebase: `origin/main` already ancestor of `cded0abe2` — no rebase needed, `AKROGON_BASE` unchanged (`67f9c6f64`).
- Checks at merge head `cded0abe2`:
  - `hooks:parity` — 17 pass, 0 fail.
  - `contracts:verify` — `contracts: ok` (pre-existing test-audit warnings only).
  - `hooks:selftest` — 1850 pass, 0 fail.
  - `test` / `test_changed` — covered: both resolve to the same parity+contracts commands above, run under `AKROGON_BASE=67f9c6f64`.
- B verdict: ready (`review-B.md`). Aggregate: merge.
