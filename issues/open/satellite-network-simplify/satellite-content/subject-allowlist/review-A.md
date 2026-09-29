# Review A: subject-allowlist

- Base: `3a6ad12d27c887883cfc897e72d455c634289018`
- Reviewed head: `e03b5ac4e`
- Verdict: **ready**
- Debate: `no` — no positions/rebuttal artifacts, expected.

## Evidence

Blocking checks re-run on this lane (all exit 0):

- `AKROGON_BASE=3a6ad12d… bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok`; only pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio` docs.
- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts ./.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts` — 26 pass, 0 fail; new helper and AC1–AC4 cases green.

AC6 verified directly: `git diff --stat` shows only `content-weaver-contract.ts`, `prepare-briefs.ts`, `SKILL.md`, `page-kind-about.md`, and the two test files. `assemble-page.ts`, `page-brief.schema.json`, `verify-network.ts` untouched. Schema requires `minLength: 1` strings — helper skips empties, so brief stays schema-valid (test asserts `validateBriefSchema`).

## Criteria check

- **AC1** ✔ Test seeds `rita-ranch` `service_city` page (`display_title`/`city` "Rita Ranch"), asserts allowlist contains it and `unknownProperNoun` on a subject-naming body returns `null`.
- **AC2** ✔ Sibling `plain-page` brief asserts `not.toContain('Rita Ranch')`.
- **AC3** ✔ "Copper Canyon" body asserts non-null `unknownProperNoun` on both briefs.
- **AC4** ✔ One test runs real `runPrep` (real `prepare-briefs.ts` on tmp repo via `writeSite`); U3 fail-first evidence in report (`Expected to contain: "Rita Ranch"`, received `["Client Co","Tucson"]`).
- **AC5** ✔ Every gate this diff affects is green (report + re-run above). The 4 skill-suite failures and 11 `framework:verify` lint errors are proven base-red on a detached base worktree — pre-existing, unrelated.
- **AC6** ✔ See Evidence.

## Plan decisions verified

- D1/D4: `extractPageSubjectEntities(title, { city, geo_scope })` exported pure from `content-weaver-contract.ts`; `buildReviewProperNounAllowlist` untouched.
- D2: title runs + verbatim `city`/`geo_scope`; no new geography lookup.
- D3: regex `\b[A-Z][^\s]*(?:[ \t]+[A-Z][^\s]*)+` is byte-identical to the `unknownProperNoun` pattern in `assemble-page.ts:190`.
- D5: `SitemapPage` gains optional `city`/`geo_scope`; `briefJson` reuses the existing `sitemapPage` lookup (line 704, same pattern as `contact_pair`); merge at the single write site line 715.
- D6: Set dedupe, trim, skip-empty, longest-first sort.
- D7/D8: test lives in `prepare-briefs.test.ts` using the existing `writeSite` harness (writes `03-ia/sitemap.json`, matching `prepare-briefs.ts:206` read path), assembly oracle, foreign-noun control.
- D9: `SKILL.md:110` sentence now names page-subject entities. `page-kind-about.md` also corrected — it carries the same "(built from …)" claim and would otherwise state a false build-source list. Report documents this was brief-4-authorized.

## Live-surface check

Real sitemaps carry the fields: `generate-sitemap.ts:641/644` emits `city` for `service_city` (required) and `geo_scope` for `geo_cluster` (required); `sitemap.schema.json` enforces this. Update-cycle paths extract from `fields.title` (frontmatter title `prepare-briefs.ts:425`, idea title `fallbackFields`), matching D5.

Other `proper_noun_allowlist` glosses in `page-kind-{comparison,provider_review,topn_list,home,service}.md` are descriptive source lists, not build-source claims; they were already non-exhaustive pre-leaf (omit `supplied_facts.author_name`). Report's judgment to leave them stands.

## Findings

No Fix. One observation recorded for completeness:

- Nit-level note: the diff touches `page-kind-about.md`, which the plan's own `git diff --name-only` grep filter does not whitelist. The change is a legitimate doc correction authorized by the brief-4 revision note, so no defect.

## Lessons

None new; repo conventions (bun `./` prefix, leaf-artifacts) already recorded.

## Merge evidence (slot A)

- Worktree clean; `git fetch origin` — `origin/main` still at `3a6ad12d2` (the recorded base). Rebase no-op; HEAD `e03b5ac4e` is already ahead of `origin/main`. `AKROGON_BASE` after refresh: `3a6ad12d27c887883cfc897e72d455c634289018` (unchanged).
- All configured `checks` re-run on lane after fetch:
  - `bun run hooks:parity` — 17 pass, 0 fail.
  - `bun run contracts:verify` — `contracts: ok`; pre-existing `outputs_written` warnings in `test-audit-backlink-portfolio` only.
  - `test` (`parity && contracts`) — combined run exit 0.
  - `test_changed` (`AKROGON_BASE` set + parity + contracts) — exit 0.
  - `bun run hooks:selftest` — 1850 pass, 0 fail, 122 files.
- Push: `git push origin HEAD:main` → `3a6ad12d2..e03b5ac4e` fast-forward, accepted.
