# Plan: archetype-copy-rules

Two changes inside `.claude/skills/write-satellite-content/`: a deterministic
cross-site heading floor in `scripts/verify-network.ts` emitting
`cross_site_heading_repeat` routed to `paragraphs`, and removal of the
page-level `Source:` citation line from the three review page-kind
subroutines. `content-weaver-contract.ts` stays unchanged, so recorded bodies
with page-level lines still verify. Scope is detection and routing only;
convergence belongs to #505.

## Read first

- `brief.md`, `design.md` (this leaf)
- `docs/reference-index.md`
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — ITEM_KIND map, `collectPageCopy`/`collectAffectedCopy`/`collectPeerCopy`, `collectCopyEvidence` serialization, `repeatFindings`, main's verdict/evidence flow
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `sectionRoots`
- `.claude/skills/_shared/libraries/ranked-list.ts` — "ranked list" heading locator
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` — `assertClaimBindings`, `claimSentences`, `assertNumberCoverage`, `assertPageLinks`
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — ranked-list first-item check, `runReviewPageChecks` call site
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — fixture spine (`makeRepo`, `headingSite` added beside `writePage`/`writeEvidence`/`writeWeaveManifest`, `runVerify`, `writeVerdict`)
- `.claude/skills/write-satellite-content/test/assemble-page.test.ts` — top-N fixture shape (`baseBrief`, `writeDraft`, `expectedFinalBody`)
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-paragraphs.md`, `subroutines/phases/verify.md` step 2
- `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-{provider_review,comparison,topn_list}.md` — citation rule bullets, top-N rank-item rule
- `learnings/LESSONS.md` — no reusable lesson beyond the already-applied leaf-worktree `bun install` note

## Decisions

- D1 · Heading floor beside `repeatFindings`: a new `headingRepeatFindings(buckets, sites, collected)` in `verify-network.ts` groups `page.headings` by `normalizeSentence` text into `norm -> { text, bySite: Map<siteId, Set<slug>> }`, skipping empty norms and norms in the page's own `section_root_titles` set. Norms carried by ≥2 distinct sites emit one `cross_site_heading_repeat` item per carrying affected page (slug set per norm, same as `repeatFindings`); detail is `JSON.stringify(first-seen raw heading) + ' also on ' + others.join(', ')`; read-only peers contribute occurrences, never items. `ITEM_KIND` gains `cross_site_heading_repeat: 'paragraphs'` so findings take the existing paragraphs repair route. Call site: next to `repeatFindings` in `main`.
- D2 · Section-root titles on `CollectedPage`: `CollectedPage` gains `section_root_titles: Set<string>` (normalized). `collectPageCopy` takes the site's section-root display titles and the page's own display title as separate inputs — `(entry, body, evidence, suppliedFacts, sectionRootTitles, pageTitle, clientTerms)` — reusing the titles `collectAffectedCopy` (from `site.chromeRoots`) and `collectPeerCopy` (from `sectionRoots(sitemap.pages, sitemap.site_type)` + sitemap `display_title` map) already compute; the page title and root titles merge into `marks` exactly as today so the sentence `exemptNorms` set is unchanged.
- D3 · Evidence shape unchanged: `section_root_titles` is collected for the floor only and is not serialized into `copy-evidence.json`, so `evidence_sha256` covers the same serialized sites array as today and recorded bound verdicts stay valid. (Answers the design's open question, taking the preferred branch.)
- D4 · No code-reader update needed: nothing enumerates copy finding codes outside `verify-network.ts` (`batch-lane.ts` and `write-satellite-batch` map repair kinds only; `arch-define-entity/scripts/check-leaf-9-dependency.ts` names the unrelated `cross_site_content_overlap_threshold` config key). No status/log reader needs the new code. (Answers the design's open question.)
- D5 · No other instruction mirror: the page-level `Source:` line appears only in the three page-kind files; `kit/quickref.md`, `SKILL.md`, `subroutines/{shared,units,phases}` and `write-review-copy/` carry none. (Answers the design's open question.)
- D6 · `repair-paragraphs.md` gains one resolving line for `cross_site_heading_repeat`: rewrite the named heading in the site's own voice so it no longer matches the listed sites; a heading on a ranked-list section keeps its required "ranked list" ending.
- D7 · `verify.md` step 2's sentence on what the mechanical floor emits names `cross_site_heading_repeat` alongside `cross_site_sentence_repeat`; the restated rule and exempt bullets stay unchanged.
- D8 · Page-kind citation rules: in all three files the two bullets drop the page-level line in both shapes and read: a provider number is cited by linking the supporting words in its sentence to the provider's Google profile URL, or — for a website-sourced fact or a provider with no profile — by naming the host in plain text in that sentence. `page-kind-topn_list.md` additionally replaces "Put profile source lines and dilutor links outside rank-item lines, in intro or blurb prose" with inline profile citations and dilutor links in intro or blurb prose (K2), and instructs that rank-item lines print no provider numbers, dates or named credentials — every such value appears in methodology, intro or blurb prose with its inline citation there (K8).
- D9 · Test placement: criteria 1–3 in `test/verify-network.test.ts` (new `cross-site heading floor` describe beside the sentence-floor tests, reusing the fixture spine via a small `headingSite` writer); criterion 4–5 in `test/cross-site-copy-rule.test.ts` (instruction-agreement home for these files); criterion 6 in `test/assemble-page.test.ts` beside the planned-topN case. Criterion 7 needs no new test.
- D10 · Brief/design conflict — none found. Design's `source_url`/`observed_at` binding contract and `planned_topn_slug` handling are used as specified.

## Waves

One wave, three units; units share no owned paths, no shared test resource beyond the already-committed test files, and no ordering dependency. Test fixtures are temp-dir only.

- U1 — `scripts/verify-network.ts` (D1–D3). Proves criteria 1–3 via `heading-floor-criteria`.
- U2 — `subroutines/targeted/repair-paragraphs.md`, `subroutines/phases/verify.md` (D6–D7). Proves criterion 4 via `citation-rule-agreement`.
- U3 — `subroutines/targeted/page-kind-provider_review.md`, `page-kind-comparison.md`, `page-kind-topn_list.md` (D8). Proves criteria 5–6 via `citation-rule-agreement` + `topn-inline-citation`.

## File/criterion checklist

- `scripts/verify-network.ts` — D1–D3; criteria 1–3.
- `subroutines/targeted/repair-paragraphs.md` — one bullet/line; criterion 4.
- `subroutines/phases/verify.md` — step-2 floor sentence; criterion 4.
- `subroutines/targeted/page-kind-provider_review.md` — citation bullets; criterion 5.
- `subroutines/targeted/page-kind-comparison.md` — citation bullets; criterion 5.
- `subroutines/targeted/page-kind-topn_list.md` — citation bullets, rank-item rule sentence (K2), no-numbers-in-rank-items rule (K8); criteria 5–6.
- `test/verify-network.test.ts` — new `cross-site heading floor` describe (tests committed first).
- `test/cross-site-copy-rule.test.ts` — new floor-description test + `review page-kind citation agreement` describe.
- `test/assemble-page.test.ts` — new inline-citation top-N test.

Agent and human docs affected: `repair-paragraphs.md`, `phases/verify.md`, and the three `page-kind-*.md` files are the only instruction edits; no agent doc, no human doc, no quickref/SKILL mirror changes.

## Verification (criterion → observation)

| C | Test & command | Boundary & before/after | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `verify-network.test.ts` `criteria 1/2` — `akrogon run-check --name heading-floor-criteria -- bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'criteria 1/2\|criterion 2: a heading\|criterion 3: a heading'` | In-process `verifyMain` on a temp three-site network; repairs written to `briefs/repairs/<slug>.json` + `repairs.json` envelope. Before: three carriers (one page carries the heading twice) + peer carrier + punctuation-only heading + same-site-only heading. After: exactly `site-1/page-01`, `site-1/page-02`, `site-2/page-01`, kind `paragraphs`, one `cross_site_heading_repeat` item each naming the heading and other sites; peer untouched. Catches: floor absent, slug-per-page overcount, code not routed to paragraphs. | seconds | any edit to `verify-network.ts` collection/floor/ITEM_KIND or to `headingSite`/fixtures |
| 2 | same run, `criterion 2` test | Two-site network; site-2 renames its `/topics` root to `Field Notes` so `## Topics` is a plain heading there but a root title on site-1; `## Shared frame` is the positive control on both sites. After: both pages get exactly one heading item naming `Shared frame` and never `Topics`. Catches: missing section-root drop (root title becomes a carrier), exempt heading poisoning the other site's copy. | seconds | same |
| 2 (peer) | same run, `criteria 1/2` test | `peer-9` in the ledger, outside the config's affected set, with its own content dir; shares the heading. After: only affected units; no `briefs/` written under the peer; peer manifest bytes unchanged. | seconds | same |
| 3 | same run, `criterion 3` test | Hand-written verdict bound to collected evidence (the normal protocol): run → items on both pages → verdict bound → site-1 heading rewritten → `COPY_VERDICT_STALE` exit 1 → fresh bound verdict → pass with `repairs: []`. Catches: floor not recomputing, evidence not rebinding, item surviving a legit repair. | seconds | same |
| 4 | `cross-site-copy-rule.test.ts` `the floor description and the paragraphs repair resolve cross_site_heading_repeat` — `akrogon run-check --name citation-rule-agreement -- bun test --isolate ./.claude/skills/write-satellite-content/test/cross-site-copy-rule.test.ts` | Reads `repair-paragraphs.md` and `verify.md` from disk; asserts `cross_site_heading_repeat` on both and `ranked list` in the repair line. Catches: new code unrouted in the repair instructions or unnamed in the floor description. | seconds | edits to those two files |
| 5 | same file, `review page-kind citation agreement` describe — same command | Reads the three page-kind files; asserts no `Source: <name-or-host>, <ISO date>` shape remains, inline forms still named, rank-item link ban kept; builds the real `topn_list` writer context via `buildContext` and asserts the same there plus no `profile source lines` rule. Catches: page-level line re-taught anywhere the top-N writer reads. | seconds | edits to page-kind files or context-build routing |
| 6 | `assemble-page.test.ts` `a top-N body citing provider numbers inline outside rank items assembles clean` — `akrogon run-check --name topn-inline-citation -- bun test --isolate ./.claude/skills/write-satellite-content/test/assemble-page.test.ts -t 'citing provider numbers inline'` | In-process `assembleMain` on a temp site; session body carries `[[BODY_LINK_HOST]]` item 1 (planned page), `## Our ranked list`, inline GBP links and plain-host citations in methodology/blurb prose, zero numbers in rank items. Before: draft + brief + bindings on disk. After: exit 0 `ASSEMBLY_OK`, page file written. Catches: inline-only citation forms failing claim binding, rank-item link ban regressions, K8 contradiction. | seconds | edits to `content-weaver-contract.ts`, `assemble-page.ts`, or the fixture |
| 7 | Existing tests, unedited (K4): `readable-outbound-links-e2e.test.ts` over `test/fixtures/readable-outbound-links/bodies/best-tucson-hvac.body.md`; `content-weaver-contract.test.ts` `CLEAN_BODY` (`Source: [Alpha Services](GBP), 2026-09-01`); `verify-network.test.ts` Source-line link-count case | Recorded body with `Source: [Name](profile-url), YYYY-MM-DD` and `Source: host, YYYY-MM-DD` passes claim binding plus assemble/verify unchanged. No new test per plan rule (existing coverage). | minutes (e2e) | edits to `content-weaver-contract.ts` Source-line handling |

Red evidence at planning (missing behavior):

- `check heading-floor-criteria: 1` — `check-heading-floor-criteria-1793302621735-4172862.log`: all three tests fail (repairs empty; criterion-3 sees 0 repairs where 2 expected).
- `check citation-rule-agreement: 1` — `check-citation-rule-agreement-1793302621256-4172864.log`: the floor-description test and both citation-agreement tests fail (new code unnamed; `Source:` lines still offered).
- `check topn-inline-citation: 0` — `check-topn-inline-citation-1793302491791-4034312.log`: criterion-6 test passes at planning. The checker contract it proves is unchanged product behavior (recorded-body route); the instruction edit it guards is separately proven red by criterion 5's context assertions. Deliberate-break companions exist in the same file (a rank-item number already fails claim binding; `planned_topn_slug` negatives already fail), so no additional red is forced.
- Deliberate-break companions for implementation: removing the heading floor keeps criteria 1–3 red; removing the section-root drop flips criterion 2's `not.toContain('Topics')` assertions.

## Condition checks (decision → condition → case/traced reason)

- D1 grouping: `bySite.size >= 2` counts distinct sites only → case: `## House style` on two pages of site-2 alone (criterion-1/2 fixture) never appears in items; shown red with the floor absent.
- D1 item cardinality: one item per carrying page even when the heading prints twice → case: site-1/page-01 carries `## Why this site exists.` twice; exactly one item.
- D1 empty norm skip: punctuation-only heading `## ---` → case: criterion-1/2 asserts no item names it (item set is exactly the shared heading).
- D1/D2 section-root exemption scoped to own site: heading equal to own site's root title is dropped before grouping and never poisons the other site's plain copy → case: criterion-2 test with `## Topics`/`## Topics!`; shown red by missing floor (positive control `Shared frame` fails too).
- D1 peer direction: peers contribute occurrences, receive no items, no writes → case: peer-9 in criterion-1/2; manifest bytes compared before/after.
- D2 marks unchanged: page title still exempts sentences exactly as before → traced: `titles` array is constructed identically (root titles + page title) before `pageSentences`; no branch changes behavior.
- D3 serialization unchanged → traced: `serialized` object literal in `collectCopyEvidence` lists fields explicitly; the new field is simply absent from it; `evidence_sha256` cannot change shape.
- D8 K8 consistency: rank items carry no dossier numbers so `assertNumberCoverage` needs no same-sentence citation there (which `assertPageLinks` would forbid) → case: criterion-6 body has numbers only in methodology/blurb prose and assembles; the contrary shape (number in a rank item) is already covered by existing claim-binding negatives.
- D6 repair line scope: the resolving line covers any `cross_site_heading_repeat` item including a ranked-list section heading → case: `ranked list` literal asserted present in `repair-paragraphs.md`.
- Staleness between runs (criterion 3): `evidence_sha256` recomputed from bodies each run → case: verdict bound → body edit → `COPY_VERDICT_STALE` → rebind → clean; mirrors the existing `copy verdict body binding` test pattern.

## Env/grants/models

`env_names: []` in `akrogon status` — nothing missing, no grants, no model stage, no live run. Instruction files edited here are model-facing text only; no recording keys on their bytes.

## Notes for review

- Round-1 design Q2/2a is withdrawn: `cross-site-copy-rule.md` and the verify.md exempt bullet stay untouched (deterministic floor instead).
- `assertClaimBindings` keeps crediting the page-level `Source:` line for recorded bodies — intentionally unchanged (Q3).
- Criterion-6 test passing at planning is expected: the checker contract is old behavior; see red-evidence note above.
