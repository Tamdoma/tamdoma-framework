# Slot B territory map

Read independently on 2026-10-28. No other slot file was read. Source revision: main `1e5d7595748d2ea77722c131f74b62c9c6f0de8d`. All six reported mechanisms remain in that revision. This is a map, not an implementation or a claim that the reported consumer networks were rerun.

Evidence tiers below follow chart-issues: `operator` for supplied intake and stated preferences, `better-than-training` for inspected source and local measurements. Every source was read on 2026-10-28. Paths beginning `.claude/` are relative to the framework root. The standing design source is `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

## Findings against HEAD

### F1 · #462: QA selections are still local to each site

**Confirmed in source and a scratch measurement.** `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:532-580` loads the full question, topic and geography pools for each local_qa site. Only page records receive exclusions (`:548`). `_shared/scripts/site-draws.ts:186-215` collects peer record IDs, not peer QA identities; `:630-633`, `:761` and `:781-783` reserve those IDs across affected sites, with no QA equivalent. Thus the existing network draw is the right enforcement boundary, but its exclusion set omits these resources.

The research boundary shares this omission. `arch-discover-providers/scripts/build-pools.ts:315-350` takes the maximum per shared QA file while summing page-record requirements. Its real draw preflight at `:818-834` already calls `previewSiteDraws` and refuses failed draws, so it can catch network shortages once that preview draws disjoint QA records. `subroutines/discovery/search-pools-citations.md`, Procedure, currently tells researchers to satisfy printed shortages. Improve those shortages rather than add another pool checker.

Scratch result using the committed local-qa fixtures and real `generateSitemap`, seeds `0x08` and `0xa`, passing the first site's record IDs as exclusions to the second:

| Kind | First draw | Second draw | Shared slugs |
| --- | ---: | ---: | ---: |
| question_detail | 36 | 31 | 27 |
| topic_cluster | 3 | 3 | 3 |
| geo_cluster | 3 | 1 | 1 |

Tier: better-than-training. This proves omission at the generator boundary, not a full network preflight run. Operator intake supplies the four-site/137-question consumer case and its observed failure at content verify.

### F2 · #463: the anchor sensor still chooses an invisible target

**Confirmed in source.** `_shared/libraries/satellite-site-capture.ts:245-246` uses a source regex for the first h2 ID. `:366-370` makes that ID the longest page's anchor job. `_shared/libraries/page-measure.mjs:1354-1364` correctly sets the final viewport before genuine fragment navigation, then measures the chosen element. `EXPR_ANCHOR_STATE` at `:389-399` correctly reports hidden targets as invisible. The defect is target selection, not the visibility result.

`test-audit-satellite-network/scripts/verify-rendered-review.ts:367-391` still halts on a page_content finding. A reviewer accepting this bad measurement could therefore block a correct page. The hidden-first/visible-later consumer result is operator-tier intake. No live browser reproduction was run for this map. Existing browser proofs include `_shared/libraries/satellite-site-capture.test.ts:350` and `page-measure.test.ts:297`, which protect viewport order and a genuinely covered fragment target.

### F3 · #464: the writer permits process talk, and the semantic sensor misses body coverage

**Confirmed instruction and evidence gaps.** `write-satellite-content/kit/quickref.md`, Writing brief, still directs unsupported points into author actions or reader questions, passes `research_method`, and has no reader-facing rule against narrating missing drafting inputs. `subroutines/targeted/page-kind-thank_you.md`, LLM Template, explicitly requires saying nothing was sent or stored. These support the reported tendency, but source inspection alone does not establish how frequently a current model will produce it.

`subroutines/shared/cross-site-copy-rule.md`, Rule and Exempt matches, simultaneously forbids repeated headings and broadly exempts a markdown heading. `subroutines/phases/verify.md`, Judge, reproduces this ambiguity. The mechanical implementation in `scripts/verify-network.ts:1297-1299` exempts every heading's normalized text, including authored editorial headings, rather than just conventional interface labels.

There is a further material limit: `collectCopyEvidence` at `:1383-1395` serializes headings, the opening paragraph, client mentions and exemptions, but not all authored body passages. Although the exact-repeat floor sees body sentences, a judge following its prescribed evidence cannot assess differently worded process narration in middle or closing paragraphs. Changing the prompt alone leaves that blind area.

Tier: better-than-training for these source facts. The 216/288 flagged pages, headings and reported default-judge miss remain operator-tier consumer observations. Do not promise that a keyword ban or deterministic wording check proves the intended editorial quality.

### F4 · #465: a finding is still treated as a lifetime repair debit

**Confirmed in source.** `write-satellite-content/scripts/verify-network.ts:1524-1534` finds any historical row for the slug and stops a new copy finding when its body hash differs. It does not compare finding identity or detector validity. `recordCopyRepairs` at `:1543-1573` records a finding when a fail envelope is emitted, before any proof that a repair happened. This is a finding record masquerading as completed-repair history.

The ledger's `CopyRepairRecord` in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:57-61` and schema at `schemas/ledger.schema.json:374-401` carry only slug, free-text finding and body hash. A search of all `copy_repairs` uses in skills and ledger code found no reconciliation/reset command. The sentence-extraction fix is present (`ce049ec25`, 2026-10-28), but it does not invalidate past rows. Existing `verify-network.test.ts:2905` explicitly tests the lifetime halt and the same-body re-emit exception.

Tier: better-than-training. The 62 legacy false rows and 55 halted pages are operator-tier intake. A scratch attempt replacing the existing test's historical finding with the reported `"1."` finding could not start because installed `node_modules` lacks the declared `yaml` package. No runtime confirmation is claimed for that probe.

### F5 · #468: directory inventory still overrides current plan membership

**Confirmed in source.** `write-satellite-content/scripts/prepare-briefs.ts:669-711` writes current sitemap briefs or resolves update ideas. Its existing removals handle assignment candidates and resolved choice files, not bodies/pages/evidence/briefs for dropped sitemap slugs. `finalize-network.ts:156-179` scans evidence and briefs directories. More decisively, `slugOrder` at `:193` deliberately appends evidence slugs absent from the sitemap. Finalize can also assemble uncommitted stale evidence before collecting outputs (`main`, evidence assembly loop).

The downstream effect needs precision. `write-review-copy/scripts/check-review-edit.ts:121-126` records both directories, and `:188-192` correctly reports a later deletion as page_missing. However, the current renderer already prevents successful rendering of these orphans: `dev-render-satellite/scripts/site-dist.ts:335-386`, `collectSources`, enumerates markdown and refuses extra routes as `CONTENT_ORPHANED`. Thus stale files pollute manifests and block later stages. This map does not confirm that they ship through a successful build.

Tier: better-than-training. Consumer counts and review disruption are operator-tier intake. A scratch finalize probe with page-02 present on disk but absent from sitemap and selected units was written, but could not load because `yaml` was missing. Static confirmation rests on the explicit extras append, not on that unexecuted probe.

### F6 · #469: the package contract still overrides existing field variety

**Confirmed in source and scratch measurement.** `_shared/libraries/site-design.ts:86` fixes `CONTACT_FIELDS` to name/email/message. `checkContactForm` at `:475-489` requires all three. The designer's `design-satellite-homepage/subroutines/units/site-design.md:47` carries the same contract. A no-action form containing first_name, last_name and phone produces exactly three missing-field violations under the real validator.

There is already a variation producer: `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts:36-104` defines eight field profiles, including callback without email/message, compact without name, and commercial without message. `_shared/scripts/site-draws.ts` assigns contact pairs, and `write-satellite-content/scripts/prepare-briefs.ts:895-896` passes the pair into contact briefs. The package checker contradicts these existing valid choices. Profiles still lack split first/last names and some requested required-state variation.

No submission-provider requirement justifying the three names was found on this satellite path. The package renderer expands authored templates directly (`dev-render-satellite/scripts/site-package-render.ts:370-401`). The checker requires no action, the content contract says messages are not delivered (`page-kind-contact.md`, LLM Template), and the versioned bundle `renderers/1.12.1/render.js:15919-15930` embeds the same validator. Generic Formspark/form_keys machinery elsewhere in the framework is not evidence that satellites use it. Keep provider provisioning outside this fix.

Tier: better-than-training. The operator's requested split-name/optional-field examples are operator-tier intake. This establishes a fixed field contract, not an outside search engine's fingerprint detection.

## System view

1. **S1 · Resource ownership is local while the target is network-wide.** QA pools are reused per site. Contact profiles vary in the planner but a later package invariant forces convergence. Extend or repair the existing network allocation path rather than add an independent diversity service.
2. **S2 · Sensors judge the wrong surface.** Anchor selection sees HTML source while the acceptance rule concerns rendered visibility. The copy judge sees selected snippets while the complaint concerns whole bodies. Measure the actual output that the rule describes.
3. **S3 · Writer/checker drift creates expensive repair work.** The writer permits process explanations and forces repeated thank-you framing. Heading exemptions undermine the repeated-framing rule. Share one semantic rule and keep only deliberate, narrow exemptions.
4. **S4 · Derived state outlives its authority.** Historical findings become permanent repair limits, and old directory files become manifest members after the plan changes. Keep audit history separate from current authority. Sitemap membership and current validation results should decide current work.

The feedback loop currently reacts too late: research/planning creates overlap, content detects a subset, repairs cannot change planned titles, historical limits stop repair, and review sees stale files. Move each correction to the existing producer that owns it. Do not route plan defects to prose rewriting.

## Material forks and picks

### D1 · #462: reserve QA identities at the shared draw boundary

- **O1.1, pick:** reserve question slugs and normalized topic/geography identities across affected draws and existing peers, using the existing preview/generator path. Make pool requirements reflect summed demand per actual shared pool, with group capacity preserved. Preserve deterministic ordering and existing recorded peers.
- **O1.2:** allow repeated plans and rewrite headings later. This leaves shared subjects/routes and requires content workers to change plan-owned data.

**R1:** simple totals can overpromise a feasible topic/question grouping or miss the same geographic scope appearing in different geography files. Remove the trap with real multi-site preview tests, including a shared normalized geography identity and read-only peers. Too-small pools must fail at research with actionable need/have; do not silently shrink draws or rename duplicates.

### D2 · #463: choose a rendered heading, retain real fragment navigation

- **O2.1, pick:** determine the first rendered eligible heading with an ID in the browser at the final capture viewport, then perform the existing fresh fragment arrival. Reuse browser ownership and measurement helpers. Selection eligibility concerns rendered visibility, not whether a heading initially sits inside the viewport.
- **O2.2:** keep the source choice and waive hidden targets during review. This can hide a broken capture behind a passing or waived verdict.

**R2:** replacing fragment navigation with scrollIntoView removes the behavior being tested. Selecting only headings already in the viewport can skip the useful target. No eligible heading must mean an explicit absent anchor case, consistent with the existing no-h2 behavior, not a fabricated success measurement. A visible target covered by a pinned header must still fail. Retain viewport-before-navigation coverage.

### D3 · #464: fix the instructions and the judge's evidence together

- **O3.1, pick:** require topic-focused reader copy, omit unsupported topic claims without narrating unavailable drafting inputs, and remove the positive requirement to print non-delivery explanations on thank-you pages. Preserve truthful no-delivery constraints. Restrict heading exemptions to conventional labels while authored heading framing remains judged. Supply the judge enough body content to assess the stated rule, not only openings and client mentions.
- **O3.2:** add phrase regexes or only tell the current judge to look harder. This misses paraphrases and passages the judge never receives, and creates false positives on legitimate topic-specific source discussion.

**R3:** mandatory ranking methodology, citations and useful source attribution must remain allowed. Do not ban every use of "source", "method" or "this page". Decide by the passage's reader purpose. Whole-body evidence raises token cost, so use the smallest existing judgment batching that covers all passages and required cross-site comparisons. Do not build a new runner for this leaf. A fresh smallest model interaction is necessary because model-facing inputs change. A live target-size acceptable/unacceptable comparison needs an existing runner and a scoped paid-launch grant before it becomes a leaf criterion.

### D4 · #465: remove lifetime gating from historical findings

- **O4.1, pick:** stop using historical copy findings as permanent repair-budget authority. Retain legacy rows as audit data and stop creating new misleading "repair completed" debits on fail emission. Use the existing common repair protocol for current corrective work instead of adding detector generations, reset states and override commands.
- **O4.2:** retain the special cap and introduce scoped attempt identity, reconciliation of old rows, and an audited false-positive invalidation operation. This preserves a strict mechanical cap but adds schema, migration and workflow states.

**R4:** removing a cap must not imply an unlimited autonomous repair loop. `_shared/common-boilerplate.md`, HALT Protocol, already specifies at most two rounds per check/artifact, stopping an identical finding early and recording rounds in execution logs. That is instruction-level control, not proof of a mechanical counter. If the operator requires a mechanically enforced copy-specific budget, choose O4.2 explicitly and scope it to a current repair episode, never the page's lifetime. Do not infer detector identity from arbitrary finding prose. Preserve legacy evidence instead of hand-deleting it.

### D5 · #468: reconcile owned files before writing and review

- **O5.1, pick:** content prep removes only producer-owned files for slugs absent from the current authoritative sitemap, before the new batch/review baseline. Finalize derives current manifest membership from that sitemap and never appends directory extras. Keep valid existing sitemap pages during partial update cycles, even when they are not selected for rewriting.
- **O5.2:** filter only at finalize. This repairs the manifest but leaves review inventories and renderer orphan refusal broken.

**R5:** deleting all content, treating a partial content manifest as the whole site, or clearing repairs indiscriminately can destroy valid pages and active work. Validate all authoritative inputs before removal, distinguish page briefs from choice briefs, scope repair cleanup to obsolete units, and retain non-page support data. Exercise unchanged-slug reruns, dropped pages, read-only peers and partial update additions. Do not weaken check-review-edit's page_missing invariant to accommodate cleanup performed too late.

### D6 · #469: use the existing allocated profiles instead of the global floor

- **O6.1, pick:** remove the universal three-field requirement and make the existing assigned profile the field contract shared by designer and checker. Extend that existing vocabulary only as needed for split names and required-state examples. Keep field names, types and required flags coherent with the chosen profile. Retain exactly one form and the separately owned action rule.
- **O6.2:** give the designer unrestricted field choice and judge only broad visual variety. This is smaller locally but discards an existing deterministic source and leaves its contact_pair allocation misleading.

**R6:** changing TypeScript alone leaves frozen 1.12.1 consumers enforcing the old floor. Publish through the normal new renderer version/freeze path and test its bundle. Do not edit old versioned bundles or force existing pinned networks to silently change. Field-set variety is not guaranteed by two different layouts of the same profile, and a finite profile catalog cannot promise a unique form for any network size. The done-criterion should cover the intended network scale and assigned available shapes, not claim universal non-detectability. #447 owns the existing action-attribute test disagreement and should remain separate.

## Proposed lifecycle split

| Leaf | Sources | Independently checkable outcome | Cheapest sufficient proof |
| --- | --- | --- | --- |
| L1 · disjoint-qa-draws | #462 | Questions, topics and scopes reserve identities across the network and peers; research refuses insufficient real capacity. | Real preview/preflight with sufficient multi-site grouped pools and undersized pools, in existing anatomy/plan/provider suites. Include an actual target-size network rather than only two one-page sites. |
| L2 · rendered-anchor-target | #463 | Hidden first heading is skipped for a rendered target, with correct fresh fragment arrival and explicit no-target handling. | Existing page-measure/site-capture browser harness with hidden-first, no-eligible, and visible-but-covered cases. Trace/artifact because CSS layout is the behavior. |
| L3 · reader-focused-copy | #464 | Writer and checker use a consistent reader-purpose rule, including authored headings and whole-body semantic coverage. | Real evidence production and judge consumer on acceptable/unacceptable cases, including interior process narration and legitimate methodology. Fresh smallest model recording under a grant, replayed through existing consumers. |
| L4 · copy-finding-lifetime | #465 | Legacy false findings do not block new valid repair work, and current repair exhaustion still follows the selected policy. | Existing verify fixtures with a legacy list-marker row, unrelated later finding, identical rerun, and current-episode exhaustion policy. No live model needed for this state mechanism. |
| L5 · current-plan-content | #468 | Re-prep removes dropped owned artifacts, finalize excludes them, and valid partial-update pages survive into review/build inputs. | Existing prep/finalize fixtures plus real review inventory and renderer input checks around a changed sitemap. No model needed. |
| L6 · contact-profile-contract | #469 | Assigned varied shapes, split names and required states pass shared and new frozen-renderer validation, with no mandatory global triple. | Existing package/design/renderer tests using real allocated profiles and bundle. Browser proof only if the criterion includes browser validation behavior. |

These are six parallel leaves. Shared files do not make dependencies. L1 can expose L5 in consumer re-planning, and L3 can expose L4 in repair, but each has its own small fixture and can prove its outcome without waiting for the other. Coordinate overlapping verify code at merge. No extra integration leaf is justified by this map. If a chosen L3 criterion needs missing orchestration machinery, that machinery becomes an explicit prerequisite leaf per standing design, rather than hidden work inside L3.

Existing verify reach: package.json routes anatomy via `framework:verify:rest-c`, plan/provider via `rest-b`, content via `rest-d`, and render/audit via `framework:verify:core`. Keep regression cases in those existing consumer suites. Shared library proofs must actually be reached by a registered check, not merely placed beside source. Do not claim `framework:verify` passed from focused probes.

Standing design additionally requires browser proofs through headless Playwright with traces and no video. The named capture tests identify existing behavior coverage, not proof that their current capture adapter satisfies that requirement. Establish an existing compatible proof path before locking L2's criterion. If absent, a machinery prerequisite is required rather than building a runner inside L2.

## Measurements and limits

All measurements ran in a disposable copy under `/tmp/satellite-map-B-gg14rbsn`, using Bun 1.4.4. Only copied tests were extended. The copy used the framework's installed node_modules read-only through a symlink; no dependencies were installed or changed. Scratch files are removed after this map is saved.

- **M1:** `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts` passed the seven existing tests. A scratch-only test selected the next feasible different seed and printed the F1 overlap counts. Command: the same file with `-t 'map B probe'`. One probe passed.
- **M2:** `bun test --isolate ./.claude/skills/_shared/libraries/site-design.test.ts -t 'map B probe'` passed a scratch-only assertion that a first_name/last_name/phone form receives exactly the three F6 violations.
- **M3:** Existing `site-design.test.ts -t 'the contact rule'` fails on its `/sent` action expectation. This is the already separate #447 intake, not evidence that flexible fields work or a new issue to absorb here.
- **M4:** Focused scratch finalize and legacy-copy-limit probes could not load because package `yaml` is absent from installed dependencies, despite its package.json declaration. Their results are unproven. No source fix, dependency repair, full verify, live browser, model, provider or consumer-network run was performed.

The central recommendation is to repair the existing allocation, measurement and state-ownership boundaries. Adding more late-stage review rules alone leaves the producers creating the same failures.
