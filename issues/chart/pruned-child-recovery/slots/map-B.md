# Independent territory map, slot B

Scope: #378, #379 and #380 only. Read all three intake files and inspected the named implementation surfaces and homepage leaf briefs/designs. Conclusions below distinguish source verification from consumer observations. No consumer state, image, finished page, transcript or live network was available for independent reproduction. No tests, API calls or paid sessions were run. No repository files were edited. Existing unrelated working-tree changes were left alone. Lessons are observations, not authority.

## #378: Recover completion after lifecycle evidence was pruned

### Destination and split

Recover an exact historical dispatch when surviving evidence establishes that its children were terminal before its recorded parent stop, then replay through the existing completer. Missing evidence must remain unresolved with a useful reason, without treating absence as success or requiring forged state.

One chart. Evidence reconstruction and replay are one outcome, not separate destinations. Implementation may split into an evidence reader and its replay integration if the evidence reader warrants independent review. First resolve whether available historical artifacts can actually prove the required events. Do not promise automatic recovery for every pre-fix state.

### Verified facts

- F378.1. Confirmed forward-only retention. `.claude/hooks/infrastructure/hook-state-tracking.ts`, `pruneAgentLifecycle`, retains fresh entries, agents referenced by surviving dispatches, and existing descendants transitively. It neither recreates missing descendants nor stores a terminal tombstone for deleted entries.
- F378.2. Confirmed missing child blocks. Same file, `evaluateAgentStopBefore`, requires each launched child's latest event strictly before `beforeAt` to be a terminal stop. Missing entries produce `child-not-terminal`. `.claude/hooks/tests/lifecycle-prune.test.ts`, test `C2e: a missing child still reads child-not-terminal`, expressly protects that behavior. Changing missing to terminal would break a deliberate safety property.
- F378.3. Confirmed deferred replay refuses the stored verdict. `.claude/hooks/scripts/recheck-completion.ts`, `replayKind`, chooses deferred progression before suspended replay. `replayDeferred` calls `ledgerRefusal`, which rejects a latest suspended stop without re-judging it. Therefore merely repairing child evidence would still leave this route blocked unless replay consumes the repaired proof.
- F378.4. Refuted the broad claim that replay never re-judges stored stops. `replaySuspended` already calls `evaluateAgentStopBefore` using the retained parent stop and frozen offer evidence. That path is distinct from the deferred path and still cannot recover pruned children.
- F378.5. Confirmed existing transcript support is insufficient for this recovery. `.claude/hooks/infrastructure/effort-evidence.ts`, `inspectWorkerTranscript`, recognizes successful final handbacks and closes authenticated completed Bash notices, but leaves background Agent launches open. `recheck-completion.ts`, `legacyTerminalEvidence`, rejects those launches and is used only without a ledger entry. `deriveAgentTranscriptPath` in `hook-state-tracking.ts` can locate child files but does not reconstruct lifecycle evidence.
- F378.6. The report's exact release, nine agents, missing eight entries, and live error are unverified consumer observations. Current source does support the reported failure mechanism. Neither the report nor the inspected recovery code proves the eight children were terminal before the parent stop.

### Material forks

- D378.1. What proves recovered terminality?
  - O378.1: Missing child means finished. This unblocks immediately but can approve an active or resumed child after any future data loss. Reject.
  - O378.2: Reconstruct historical child evidence from authenticated host records or transcripts, tied to session, agent, stop time, launches and later starts. This preserves terminality but requires proving what those records actually attest. Pick, conditional on inspecting real retained artifacts.
  - O378.3: Keep refusal and require a fresh legitimate parent execution/stop when historical proof is unavailable. This cannot restore the original stop and may repeat work, but is the honest unresolved branch. Establish the supported rerun path rather than telling an operator to edit JSON.
  - Reason: the current terminal-stop rule already catches incomplete children. Recovery should restore its inputs, not weaken it. A final message or handback alone does not prove all descendants and shells were terminal.
- D378.2. Which time does recovery judge?
  - O378.4: Judge all children now. Later child completion could retroactively authorize an earlier parent stop and silently change the existing contract.
  - O378.5: Judge the retained stop at its historical boundary and reject later parent starts. Pick. `evaluateAgentStopBefore` and `noStartAfterStop` already define this behavior. If later completion should authorize a new stop, that is a fresh stop or a separate operator decision, not historical repair.
- D378.3. Where does recovered proof enter replay?
  - O378.6: Add a second CLI or special bypass for deferred records. This duplicates selection, locking and completion policy and invites drift.
  - O378.7: Feed evidence-backed terminal judgment into the existing exact-attempt replay under its lease, preserving effort, context, gates and idempotency. Pick. Reuse the existing evaluator across the affected replay routes. Decide during planning whether a provenance-bearing overlay suffices or durable recovered records are needed. Do not mutate the original verdict merely to satisfy `ledgerRefusal`.

### Practitioner questions

- Q378.1. Do the actual retained child transcripts or host receipts contain authenticated stop/start events and timestamps, or only a final message? Can they establish nested Agent and shell completion?
- Q378.2. Can every missing ID be attributed to this parent and session? What happens with a truncated transcript, missing grandchild, failed handback, or child resumption?
- Q378.3. Does the parent have deferred progression plus a suspended stop, or only a suspended record? Which exact attempt selector and evidence paths survive?
- Q378.4. Is a verified fresh parent stop supported after children finished later, without duplicate content writes or progression? This is necessary if historical proof is impossible.

### Lifetime pitfalls and what removes them

- R378.1. Historical timestamps alone may not preserve host write order, especially equal timestamps. Preserve the existing strict-before and event-index rules unless an explicit contract change is chosen. Include equality and resumed-child negatives.
- R378.2. A generic transcript “done” detector would convert untrusted prose into authority. Parse attributable host evidence, with provenance and explicit unresolved results for missing proof.
- R378.3. Recovery can race with resumed work or target a replacement attempt. Keep `resolveSelector`, lease locking and the final state recheck in the existing CLI. Repeated replay must not progress twice.
- R378.4. A retention change cannot repair deleted data. Keep the #361 retention fix and its negative tests. Test recovery separately with truly absent children, not merely old retained entries.

### External operations likely needed

Read-only collection of the affected consumer's exact dispatch snapshot and relevant host/child transcripts is needed to establish feasibility. Likely implementation verification uses sandboxed Bun hook tests for deferred and suspended replay, missing evidence, nested children, temporal ordering, later starts and duplicate replay. `.claude/hooks/AREA.md`, Non-obvious patterns, forbids running real hooks against the checkout cwd. A live recovery would use the existing `recheck-completion.ts --step ... --session ... --window ... --opened_at ...` on the authorized consumer workspace after the evidence path is proven. No API or paid model call is inherently needed.

### Surprising or contradictory

The report combines two different replay paths. A re-judge already exists, but deferred selection precedes it. Also, “the children really finished” and “the ledger proves they were terminal before this stop” are different claims. The second remains unproved for this incident. Confidence is high in the source defect and low in universal recoverability.

## #379: Hero images tile on an older or locally modified renderer

### Destination and split

A valid hero photo fills its hero box without repeating at desktop and phone widths, including photos narrower than the viewport. Current official source and frozen 1.10.3 already remove the reported CSS-background mechanism. Do not open a second hero implementation chart before checking the consumer's bundle provenance and supported upgrade to that version.

Treat this as verification of an existing delivery first. A separate leaf is justified only for a demonstrated residual gap, such as missing narrow/portrait regression proof or a defect in the upgrade path. Do not widen it into the homepage design epic or a photo minimum-size policy.

### Verified facts

- F379.1. Confirmed for frozen 1.10.2. `.claude/skills/dev-render-satellite/renderers/1.10.2/render.js`, `heroModule`, emits inline `background-image`. Its hero styling lacks cover/no-repeat behavior, consistent with the reported tiling mechanism. The consumer PNG and exact seam were not reproduced.
- F379.2. Refuted for current source and official frozen 1.10.3. `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `heroModule` and `heroBgImg`, emit a sized eager/high-priority `<img class="hero-bg">` with derivative srcset. `templates/styles.ts`, `tokensToStylesheet`, emits `.hero-has-photo .hero-bg` with absolute positioning, full width/height and `object-fit: cover`. Official `renderers/1.10.3/render.js`, `heroBgImg` and its CSS builder, contain the same mechanism. A grep for `background-size` is no longer a valid regression test because the hero is an image element.
- F379.3. Confirmed no hero minimum width in photo validation. `scripts/photo-gate.ts`, `buildPhotosDoc`, calls `scripts/photo-image.ts`, `validatePhotoEntries`. That checks format, readable positive dimensions, longest-side maximum, alt and target. It does not require viewport-width images. This does not require correction to prevent tiling once cover rendering is used.
- F379.4. Confirmed related regression coverage exists. `test/hero-photo.test.ts`, suites `criterion 5: hero-background renders a prioritized <img> with WebP srcset` and `criterion 3: hero text sits white on the dark scrim over the photo`, cover all four variants, eager image emission and hero-box coverage at 360/1440 in light/dark schemes. Narrow landscape and portrait coverage specifically is not established by this map. Tests were inspected, not run.
- F379.5. Confirmed frozen-version behavior matters. `scripts/render-sites.ts`, `RENDERER_VERSION`, is 1.10.3. `resolveRendererVersion` prefers explicit site upgrade, otherwise the existing build-record version, otherwise current. Updating framework source alone does not migrate a pinned 1.10.2 site.
- F379.6. Confirmed review can misattribute a renderer defect to a photo. `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`, Photos and finding map, allows a photo finding for a visibly broken placed image. `test-audit-satellite-network/scripts/verify-rendered-review.ts`, `mergeReviewFindings`, blocks photo findings without producing repair entries, while module defects halt as renderer defects. Refuted a stronger interpretation that the code automatically sends photo failures through an automated photo-gate repair.
- F379.7. Inspected overlap: `issues/open/satellite-homepage-design/design-render-path/brief.md`, What/Done-criteria, and `design.md`, Leaf architecture, reserve 1.11.0 for saved homepage designs and preserve prior frozen bundles. Designed homepages bypass `heroModule`; inner pages keep it. The other four leaves own display copy, design generation, network comparison and the single paid chain recording. None calls for changing old frozen hero bundles or accepting tiled inner-page photos.

### Material forks

- D379.1. Where should the remedy land?
  - O379.1: Edit 1.10.2 or the consumer's custom bundle in place. This destroys the meaning of a version pin and later byte comparisons.
  - O379.2: Verify official 1.10.3 and use the supported explicit upgrade with rebuilt captures. Pick. The existing renderer already removes the fragile CSS repeat path and fixes the related loading issue.
  - O379.3: Ship another renderer version. Only choose if a residual defect reproduces on official 1.10.3. Otherwise this duplicates delivered work and creates another migration.
- D379.2. Should the photo gate reject small heroes?
  - O379.4: Minimum 1440 width. It rejects usable portrait/cropped images, remains insufficient for wider displays or taller hero boxes, and confuses sharpness with repetition.
  - O379.5: Let the renderer cover the box and let visual review judge actual quality. Pick. A future minimum-resolution requirement needs its own quality decision, not this seam fix.
- D379.3. How much review-routing work belongs here?
  - O379.6: Redesign finding taxonomy/repair routing. This expands into an independent review-policy change.
  - O379.7: Confirm the shared renderer cause and use the existing module-defect finding when the evidence establishes it. Pick. Correct narrow wording only if needed after a controlled review proves repeatable misclassification. Do not infer a mandatory taxonomy overhaul from one reported judgment.

### Practitioner questions

- Q379.1. Does the consumer's “1.10.3” bundle hash match the official frozen bundle? The intake explicitly says it was a local dark-mode-only patch, so its label does not establish official behavior.
- Q379.2. Does the same narrow/portrait image cover every legacy hero variant at 360 and 1440 on the official bundle? Are crop, Explore-card links and text contrast still usable?
- Q379.3. What upgrade intent and build-record version did the affected site actually use? Will it receive the official bundle if its current record already says 1.10.3?

### Lifetime pitfalls and what removes them

- R379.1. A local bundle shares an official version number. Compare bytes/provenance before assuming either a fixed or broken renderer from the label. Consumer reconciliation details remain unverified.
- R379.2. Fixing only homepages hides the bug on contact and topic pages. Verify `heroModule` consumers on inner pages. The 1.11.0 design route intentionally does not replace those.
- R379.3. Header-only or markup-only tests can miss crop/stacking defects. Use existing browser coverage with a narrow landscape and portrait input, plus existing contrast/click checks. A separate new capture framework is unnecessary.
- R379.4. Relaxing review to pass tiled images would conceal the defect. Keep visual failure semantics, rebuild the correct version, then recapture/review.

### External operations likely needed

Read-only compare consumer bundle/build-record bytes with official frozen 1.10.3. Use existing Bun renderer tests and browser rendering/capture at 360/1440 for narrow and portrait photos in a disposable fixture. If consumer repair is requested, run its existing explicit `renderer_upgrade`, rebuild, recapture and rendered review. No photo-generation API, upscale job, new paid design run or frozen-bundle mutation is needed.

### Surprising or contradictory

Official 1.10.3 is materially different from the report's locally named 1.10.3. Its eager covering image already eliminates hero tiling, so the report remains credible for its own bytes without proving an outstanding upstream implementation defect. The homepage design documents still describe 1.10.3 as a prerequisite and some “now 1.10.2” values, while current source has already advanced. Treat those as design-time statements, not runtime evidence.

## #380: Supply usable sourced topic facts to satellite writers

### Destination and split

Info and Q&A pages answer their titles with relevant claims supported by supplied source evidence. Writers retain a clear prohibition on invented claims, but receive actual topic facts and provenance rather than only identity fields and outbound links.

One chart, likely two dependent leaves: research/prep produces a versioned topic-evidence contract, then the content lane consumes it through briefs, writing, assembly, verification and repairs. Keep the shared interface settled before parallel implementation. A thin-content rewrite of the reported 272 pages is a consumer operation after the source path works, not an automatic expansion of framework scope.

### Verified facts

- F380.1. Confirmed the limiting instruction. `.claude/skills/write-satellite-content/kit/quickref.md`, Writing brief, allows facts only from `supplied_facts`, `provider_context`, subject entities and the noun allowlist, and directs unsupported causes/risks/outcomes/costs/timelines/rules into checks or questions. Allowed names are not evidence for arbitrary claims about those names.
- F380.2. Confirmed no structured topic-fact path in supplied facts. `scripts/content-weaver-contract.ts`, `SuppliedFacts`, and `data/page-brief.schema.json`, `supplied_facts`, allow only author name, narrator headcount and background. `prepare-briefs.ts`, `main`, reads these from site config. `siteInputs` derives geography from the provider dossier, and `briefJson` emits that geography as `provider_context`. `background` is free prose, so saying it is technically impossible to put any topical sentence anywhere is too absolute. It is not a sourced topic-evidence contract and should not be abused as one.
- F380.3. Confirmed citations are not source bodies or fact records. `.claude/skills/arch-discover-providers/scripts/build-pools.ts`, `citationRejection`, `assertCitationsAccepted`, and `buildFiles`, accept probed reachable non-error/non-bot-check pages, then write URL, fetched title, optional publisher and observation provenance. `schemas/citations.schema.json`, citation definition, has no claim, excerpt or source body. Link validation does not validate a particular claim.
- F380.4. Confirmed the normal writer cannot inspect those URLs. `prepare-briefs.ts`, `siteInputs` and `briefJson`, carry allocated dilutor URL/title pairs, not citation page content. `.claude/skills/write-satellite-batch/SKILL.md`, Work, limits reads to item paths and Bash to assembly/hashing. The zero-API batch design therefore requires prep to supply usable evidence.
- F380.5. Confirmed no relevant page-kind escape hatch in the inspected templates. `subroutines/targeted/page-kind-article.md`, `page-kind-question_detail.md`, `page-kind-topic_hub.md`, `page-kind-topic_cluster.md`, `page-kind-geo_cluster.md` and `page-kind-blog_post.md`, LLM Template, explicitly inherit quickref's facts. Question detail requires a direct answer, while article permits a source note only for provided authority context. Structure asks for answers the factual inputs cannot reliably support.
- F380.6. Existing mechanical validation does not prove arbitrary factual truth. `content-weaver-contract.ts`, `assertClaimBindings`, resolves provider/dossier bindings and requires coverage for printed numbers present in that dossier. It does not establish every claim or detect every invented number. `assemble-page.ts`, `main`, and `verify-network.ts`, `checkPage`, run it against `EMPTY_GEOGRAPHY` when provider context is absent. New source evidence needs both correspondence checks and a thinking judgment of source support.
- F380.7. History confirms introduction, not an exact #187 causal link. Commit `a45313d84` introduced the narrow source list, and `d57ecec4a` added the explicit check/question instruction on 2026-10-08. The available #187 mirror is `issues/chart/client-voice-writing/INTAKE.md`, R13 and R21: it records an earlier overrestrictive facts rule, permission to research, thin/repetitive copy without supplied research, and unsupported clinical claims. This supports the failure pattern. The inspected commit messages do not explicitly identify #187 as the cause.
- F380.8. The 40 sources, 13 completed batches, 100 sampled/finished pages, 293-word example and empty live provider dossier remain unverified consumer observations. The code verifies an input/rule gap, not the claim that every page produced by every network must be thin. A mixed network could have geography evidence, but that is still provider context rather than a general topic corpus.

### Material forks

- D380.1. Where does research happen?
  - O380.1: Give every batch writer browsing access. It enables answers but creates repeated fetches/research, variable evidence across pages, and a new batch tool/cost model.
  - O380.2: Gather relevant source-supported topic facts during research/prep and include the page-relevant subset in briefs. Pick. It preserves the cheap batch lane, reusable provenance and reproducibility while repairing the absent input.
  - O380.3: Let writers use background knowledge without supplied evidence. It is cheapest but weakens the stated sourced-fact guarantee and repeats the invented-science risk. Not the pick for this destination.
- D380.2. What is supplied?
  - O380.4: URLs and titles only. A writer barred from fetching cannot know what supports the answer, and reachable sources can be irrelevant. Reject as insufficient.
  - O380.5: Bounded, attributable claim records with source evidence, source URL, observation date and stable IDs, carrying scope/qualifications the writer must preserve. Pick. A source excerpt or retained source passage supports review and prevents the title from standing in for evidence. Set the exact schema during charting rather than inventing a second provider dossier.
  - O380.6: Full documents in every brief. This preserves context but duplicates large inputs and invites truncation/cost growth across hundreds of pages. Use only where bounded evidence cannot preserve meaning.
- D380.3. Does a topic source have to occupy a dilutor slot?
  - O380.7: Facts may use only the already allocated dilutor URLs. This preserves current counts mechanically but can force irrelevant sources or prevent the direct answer because link allocation and evidential support solve different problems.
  - O380.8: Keep evidence eligibility distinct from promotional/dilutor allocation and explicitly decide how source attribution appears in prose. Pick. Reuse a URL when it serves both roles, without duplicate links. This requires addressing `assertClaimBindings`'s current `OUTBOUND_LINK_UNPLANNED` rule and dilutor exact-once checks. Do not just add source links and discover assembly rejects them later.
- D380.4. How much can verification establish?
  - O380.9: Detect truth with exact claim-string matching or require every possible fact sentence to fit a syntax. This rejects valid paraphrases and still cannot establish meaning.
  - O380.10: Mechanically check IDs, provenance and evidence consistency, then have an agent judge whether the answer is supported without losing qualifications. Pick. Reuse existing content review rather than introducing repeated unbounded audit loops. Explicitly leave truth beyond source support unclaimed.

### Practitioner questions

- Q380.1. Do the existing citation pages actually support the planned titles, or does research need additional authoritative sources? Forty checked links are not necessarily coverage for 272 questions.
- Q380.2. Which claims are general topic facts, provider-specific facts, author experience or local/legal facts? Can the evidence preserve population, geography, dates, uncertainty and exceptions without a new general-purpose research platform?
- Q380.3. What does prep do when a title has no supported answer: halt that unit, request targeted research or return an explicit unresolved unit? Pick a visible outcome instead of quietly shipping a question list.
- Q380.4. How do fresh briefs, repair briefs (`verify-network.ts`, repair-brief construction), resumed batches and existing completed pages receive the same evidence contract? Which input change invalidates prior evidence?
- Q380.5. Does `home-display-copy` consume topic facts and bindings once available? Its brief/design already require the same content checks and factual context. Coordinate that interface, but do not widen #380 into display or design implementation.

### Lifetime pitfalls and what removes them

- R380.1. Source laundering: adding a citation does not make its attached sentence true. Retain source evidence and judge claim support, especially qualifiers and numbers. URL/status/title checks alone cannot do this.
- R380.2. A permissive `background` field or provider-fact hack would blur authorship and general knowledge. Give topic evidence its own typed contract and preserve existing meanings.
- R380.3. Blanket source packs inflate every batch and make stale context harder to notice. Select relevant evidence per page and preserve stable source/claim identity. Do not add uniqueness quotas or require different facts merely to make pages different.
- R380.4. Updating writer instructions alone leaves assembly, link policy, repair briefs and verification inconsistent. Trace producer to brief to body/evidence to assembly to final verification, including source-link handling, in one end-to-end fixture.
- R380.5. General topic facts may be time- or jurisdiction-bound. Record scope and observed source version/date, and make any chosen refresh explicit. Automatic recurring research is outside this task.
- R380.6. A new sourced-claim binding can drift from the in-flight display-copy field check. Reuse the shared factual rule at those boundaries. The existing provider numeric validator must not be advertised as a universal fact checker.

### External operations likely needed

A likely research leaf fetches authoritative pages and uses the existing research session to extract supported claims once, then freezes bounded evidence for writers. Existing `probe-source.ts --url ...` and `build-pools.ts` verify reachability/provenance only and remain useful for that narrower role. A live acceptance case should run a small info/Q&A set through prep, batch writing, assembly and verify, including an unsupported-answer negative, valid paraphrase, qualified claim and a source URL outside current dilutor allocation. Record costs and use disposable consumer roots. Tests can use recorded HTTP/model artifacts through existing infrastructure. A real paid writer/research run requires its own scoped grant, not the homepage epic's unrelated single paid test.

### Surprising or contradictory

The report correctly identifies an absent sourced-fact route, but conflates checked links with checked facts. The historical #187 R13 record also explicitly describes research being banned by an overrestrictive interpretation and the operator permitting it. Repeating “never invent” without providing evidence or a research route recreates that known failure. Fix the missing input while retaining source support, rather than merely lifting the sentence ban.
