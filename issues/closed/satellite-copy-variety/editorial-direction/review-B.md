# Slot B review

Date: 2026-10-26
Phase: check.review (initial, blind)
Base: `9a1a71726e53a89bb27b356143702338fcde0011`
Reviewed head: `6cae1769cea68dcfe4caf4a855a6be2d1dccd2d5`
Verdict: **fix**

## Findings

### F1 — Fix: stored pre-direction briefs cannot complete a repair

Source: an existing site's stored prep brief, copied into a page repair by `verify-network.ts:1311`. That branch returns the stored brief with only `provider_context` refreshed. It does not add the five newly required fields. The no-stored-brief branch also explicitly omits direction for pre-direction sites (`verify-network.ts:1349`). The design preserves existing snapshots, and the loader explicitly supports sites without a direction file.

Consequence today: the repair worker must invoke `assemble-page.ts` on that repair spec, but its schema validation (`assemble-page.ts:327`, `data/page-brief.schema.json:19`) rejects the missing `direction`, `tone_of_voice`, `temperament`, `writing_instructions` and `voice_seed` before the repaired body can be processed. Regenerating every checked-in old brief makes the suites green while leaving real stored briefs incompatible.

Evidence: the actual pre-leaf captured `satellite-write/recording/briefs/home.json` validates against the base schema. Copying it exactly as the repair copy branch does and calling real assembly on its captured body returns `ASSEMBLY_BRIEF_SCHEMA_INVALID`, exit 1, naming all five missing fields. The temporary fixture was removed and absence checked.

`check review-b-legacy-assembly: 0 implementation/check-review-b-legacy-assembly-1793041799361-2292314.log`

Gap: the design's existing-snapshot boundary and the real repair-to-assembly contract. Preserve usable repairs for stored snapshots without rewriting read-only briefs. Add a reproduction at that boundary using a pre-change stored brief. The current criterion-3 test only starts with a brief already containing the new fields.

### F2 — Fix: hand-edited model recordings retain false capture provenance

Source: commit `a1dbe88d4` edits the captured satellite writer's home/about bodies, rewrites the resulting evidence/pages, and edits the captured review output and log derived from them. Those files are consumed as real model recordings by the unchanged client-voice spine tests. The fixture README identifies `bodies/`, `evidence/`, and `pages/` as the real writer's output and requires recapture after changes to the writer prompt or seed.

Consequence today: a green replay no longer proves that the recorded session produced the replayed artifacts. For example, the preserved writer transcript contains `## How it researches` and never contains the replacement `## Where the writing comes from`. The current body contains the replacement. The same mismatch exists for all seven changed home/about headings. `meta.json` still claims the 2026-10-23 capture at revision `2fa2ef6839def2672b96fa10f0f598b683fcb149`.

`check review-b-recording-provenance: 0 implementation/check-review-b-recording-provenance-1793041767352-2278430.log`

Gap: standing-design's recorded-output rule explicitly requires model output to be re-recorded, never hand-patched. The leaf's interpretation permits a labelled hand-written direction fixture, not rewriting captured writer/reviewer output while retaining its provenance. Criterion 6 justifies changing ordinary positive fixtures that use forbidden labels, but does not establish a new model capture. Correct the proof inputs and claims under the existing no-paid-run boundary. A proof/expectation correction belongs with A under the repair split. No model launch was attempted or authorized during this review.

### F3 — Nit: assembly and verify disagree on title-case headings

Reproduction: the newly added clean assembly case uses `## What the Rating Means for Your Home`. Assembly now downcases heading lines before `unknownProperNoun` (`assemble-page.ts:405`), so that case passes. Verify still scans the original heading (`verify-network.ts:615`) and reports `Rating Means` as an unknown proper noun. The retained diagnostic calls the same shared detector both ways and shows null versus `Rating Means`.

`check review-b-contract-repro-current: 0 implementation/check-review-b-contract-repro-current-1793041654476-2186865.log`

Deferred because the demonstrated satellite input is hand-written test content, not captured writer output or an observed operator-authored page reaching this path. A captured satellite heading accepted by assembly and rejected by real verify would promote this to a Fix for an unnecessary or repeating repair round. No additional test or issue is requested for this Nit.

## Verification and scope

Read the brief, design, plan, implementation report, ponytail, standing-design and lesson rules. Located the unique leaf under the registered repository. Reviewed the whole base-to-head diff, including test/fixture changes, the affected instruction files, the unchanged writer/worker SKILL contracts, and `docs/reference-index.md` plus its skills-area entry. No `AREA.md` changed or was deleted, and no lesson line changed. The documented behavior changes are the direction-before-prep flow, direction/voice brief inputs, freer page sections, rewritten identity reasons and part-label refusal.

The reported verified head `f808b2998` and reviewed head have identical trees. The later commit adds a missing trailer only. The 20 identity records retain every non-`site_reason` field. The worktree was clean and this review changed no code.

`check review-b-inventory: 0 implementation/check-review-b-inventory-1793041558523-2126531.log`

`check review-b-code: 0 implementation/check-review-b-code-1793041572732-2136352.log`

`check review-b-proof-trace: 0 implementation/check-review-b-proof-trace-1793041731977-2267654.log`

`check review-b-final-audit-current: 0 implementation/check-review-b-final-audit-current-1793041860933-2319788.log`

Read retained logs with `akrogon log`, including the six planned criterion commands, post-rebase content, spine, workspace and renderer runs, and the required cheap check. The report's criterion proofs run the planned `bun test <file>` scopes through run-check, with different descriptive labels. No planned scope or runner was skipped, filtered or disabled. The post-rebase content suite includes the latest criterion-7 fixture edit in `a48fb55d8` and all changed helpers. No proof-command correction was claimed. Existing greens were reused because the reviewed tree is unchanged. F2 limits the model-recording claims despite those greens.

| Criterion | Retained result | Evidence |
| --- | --- | --- |
| C1, C7 | 6 pass | `check proof-c1-c7: 0 implementation/check-proof-c1-c7-1793040021683-1352473.log` |
| C2 | 33 pass | `check proof-c2: 0 implementation/check-proof-c2-1793040025410-1354092.log` |
| C3 | 60 pass | `check proof-c3: 0 implementation/check-proof-c3-1793040026678-1354248.log` |
| C4, shared definitions | 20 pass | `check proof-c4: 0 implementation/check-proof-c4-1793040021948-1353063.log` |
| C5 | 8 pass | `check proof-c5: 0 implementation/check-proof-c5-1793040029270-1354633.log` |
| C6 | 74 pass | `check proof-c6: 0 implementation/check-proof-c6-1793040031149-1354707.log` |
| Latest content suite | 421 pass | `check u8-content-postrebase: 0 implementation/check-u8-content-postrebase-1793041405240-2045395.log` |
| Spine/replay suites | 227 pass, recording qualification F2 | `check u8-cvs-postrebase: 0 implementation/check-u8-cvs-postrebase-1793041428867-2050713.log` |
| Workspace suite | 137 pass | `check u8-workspace-postrebase: 0 implementation/check-u8-workspace-postrebase-1793041383339-2029404.log` |
| Renderer targeted suite | 9 pass | `check u8-render-postrebase: 0 implementation/check-u8-render-postrebase-1793041448943-2061841.log` |
| Required cheap check | green | `check cheap: 0 implementation/check-cheap-1793041475884-2069058.log` |

No configured-check retry or known-red disposition was needed. Two review-only diagnostic commands initially failed because I named a nonexistent test file and imported a non-exported validator. Corrected reads/diagnostics supplied the evidence above. An stdin-based audit produced no output and was replaced by `review-b-final-audit-current`. These were reviewer command errors, not failing product checks.

## Operator actions

None. No environment values were read, no paid operation was launched, and no external state was changed.

## Test-Change assessment

The path rule in akrogon's `src/test-files.ts` was read. All trailers in `9a1a71726e53a89bb27b356143702338fcde0011..HEAD` are listed below by commit. Each listed trailer is judged against these sources:

- Planning criterion tests and new direction seeds: C1–C7 and plan D8. Accepted as new proofs and fixture preparation.
- Existing fixture brief field additions, deterministic recorded prep briefs, fallback fixtures and parity input adaptation: C2/C3 and D3/D8. Accepted for their schema change. F1 separately covers the stored legacy input the updated fixtures no longer exercise.
- Ordinary positive body heading changes and the provider-review word-band correction: C6 and D5. Accepted because the former label headings conflict with the new refusal, while existing body-content checks remain active.
- Identity baseline hashes: C5 and D7. Accepted because non-reason identity fields are unchanged and the report records the old-pool baseline replay.
- Chrome gate count relaxation: D2's added prep gate. Accepted because the chrome-specific gate assertions remain intact.
- `a48fb55d8` criterion-7 input correction and its later trailer in `6cae1769c`: accepted as selecting a pending article so the update-cycle brief assertion exercises a unit. It changes the inspected output path, not the read-only stored-brief assertion. The final content run includes it.
- Every `a1dbe88d4` trailer concerning real writer/reviewer recordings and their derived evidence/pages/log/diff: source C6 explains the renamed headings, but the claimed capture provenance is rejected under F2. Hash rebinding does not replace a model capture.


### aa5d890e0604

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts plan.synthesis slot A: adds the part-label refusal cases for criterion 6; existing expectations unchanged
- Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts plan.synthesis slot A: briefs gain direction and voice fields plus the criterion-3 repair-input case; existing expectations unchanged
- Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts plan.synthesis slot A: writeSite seeds the direction file and a criterion-2 case asserts the new brief fields; existing expectations unchanged
- Test-Change: .claude/skills/write-satellite-content/test/live-plan-run.ts plan.synthesis slot A: livePrepRun writes a direction per planned site so real prep keeps a complete prep phase; no expectation changed
- Test-Change: .claude/skills/write-satellite-content/test/content-batch-negative.test.ts plan.synthesis slot A: writeSite seeds the direction file prep now requires; no expectation changed
- Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts plan.synthesis slot A: the dilutor-cycle prep site seeds a direction file; no expectation changed
- Test-Change: .claude/skills/write-satellite-content/test/page-kind-brief-fields.test.ts plan.synthesis slot A: seedRepo writes the direction file prep now requires; no expectation changed
- Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts plan.synthesis slot A: planAndPrep writes direction files for every configured site before the real prep run; no expectation changed
- Test-Change: .claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts plan.synthesis slot A: direction files written per site before the real prep run; no expectation changed
- Test-Change: .claude/skills/arch-differentiate-satellite-anatomy/test/page-records-e2e.test.ts plan.synthesis slot A: direction files written per site before the spawned prep run; no expectation changed
- Test-Change: .claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts plan.synthesis slot A: direction files written per site before the spawned prep run; no expectation changed
- Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts plan.synthesis slot A: direction files written per site before the prepare-briefs stage; no expectation changed
- Test-Change: .claude/skills/arch-define-entity/test/select-identity.test.ts plan.synthesis slot A: adds the site_reason frame-uniqueness case for criterion 5; existing expectations unchanged

### 946bd201e081

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/direction-gate.test.ts implement A correction: fixture persona satisfied persona.schema.json bounds so the real loadPersona accepts it
- Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts implement A correction: clean case kind article not provider_review; provider_context_missing is a deliberate review-kind refusal

### e1923b694603

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/about.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/article.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/blog_post.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/comparison.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/geo_cluster.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/home.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/provider_review.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/question_detail.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/service.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/service_city.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/topic_cluster.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/topic_hub.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/topn_list.body.md plan.synthesis slot A: heading rewritten to reader-facing text because the new part-label check refuses label-equal headings; no assertion changed

### a48fb55d86cb

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/fixtures/bodies/provider_review.body.md implement A correction: heading word restored so validateGeneratedBodyForKind word-min holds; no assertion changed

### 1b4deedbb459

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts implement worker U6: baseBrief gains direction/voice fields the new schema requires; no existing expectation changed
- Test-Change: .claude/skills/write-satellite-content/test/content-batch-schemas.test.ts implement worker U6: VALID_BRIEF gains direction/voice fields the new schema requires (spread inherits); no existing expectation changed

### 9d10d417fd3d

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs-live-plan.test.ts implement A correction: inline pipeline seeds writeDirectionForSite per site before real prep, matching the new required artifact; no expectation changed
- Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts implement A correction: writeBriefWith fixtures carry direction and voice fields the new schema requires; no expectation changed

### ee5da9c645c5

Accepted against the source assessment above.

- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/home.json implement U7: recorded brief gains the direction and voice fields prepare-briefs now emits; no existing expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/about.json implement U7: recorded brief gains the direction and voice fields prepare-briefs now emits; no existing expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/contact.json implement U7: recorded brief gains the direction and voice fields prepare-briefs now emits; no existing expectation changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/briefs/walking-back-after-a-knee-injury.json implement U7: recorded brief gains the direction and voice fields prepare-briefs now emits; no existing expectation changed

### 25f788033408

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/finalize-network.test.ts implement A correction: brief fixtures gain direction/voice fields required by the tightened schema; no expectation changed

### a1dbe88d4f3f

Rejected capture provenance: F2.

- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/about.body.md implement U8: label-colliding headings renamed to reader-facing text, prose untouched
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/home.body.md implement U8: label-colliding headings renamed to reader-facing text, prose untouched
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/about.json implement U8: anchor_judgments_body_sha256 and generation.body_sha256 recomputed on the renamed-headings final body; rationale wording follows the new heading
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/evidence/home.json implement U8: anchor_judgments_body_sha256 and generation.body_sha256 recomputed on the renamed-headings final body; rationale wording follows the new heading
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/about.md implement U8: stored page body regenerated from the renamed-headings body, frontmatter preserved
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/pages/home.md implement U8: stored page body regenerated from the renamed-headings body, frontmatter preserved
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review-plants.ts implement U8: brief_miss plant find string and section_restored anchor retargeted to the new about headings
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/bodies/about.body.md implement U8: planted before body rebuilt as applyReviewPlants on the renamed-headings stage-4 body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/bodies/home.body.md implement U8: before body matches the renamed-headings recording body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/evidence/about.json implement U8: body shas rebound to the planted final body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/evidence/home.json implement U8: body shas rebound to the renamed-headings final body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/pages/about.md implement U8: stored page regenerated from the planted body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/pages/home.md implement U8: stored page regenerated from the renamed-headings body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/weave-manifest.json implement U8: finalize-owned sha fields rebound for about and home
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/about.body.md implement U8: same heading renames applied; reviewer-restored section heading renamed to a non-label form
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/bodies/home.body.md implement U8: same heading renames applied
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/about.json implement U8: body shas rebound to the reviewed final body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/evidence/home.json implement U8: body shas rebound to the renamed-headings final body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/about.md implement U8: stored page regenerated from the reviewed body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/pages/home.md implement U8: stored page regenerated from the renamed-headings body
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/weave-manifest.json implement U8: finalize-owned sha fields rebound for about and home
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/log.md implement U8: brief-miss edits row quotes the new headings and the renamed restored heading
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/diff.txt implement U8: recorded before/after diff regenerated against the updated trees

### d66c88dc5188

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/briefs/best-tucson-hvac.json implement A correction: fixture brief gains direction/voice fields the tightened schema requires; no assertion changed
- Test-Change: .claude/skills/write-satellite-content/test/fixtures/readable-outbound-links/briefs/phoenix-ac-coil-care.json implement A correction: fixture brief gains direction/voice fields the tightened schema requires; no assertion changed

### f9fc905fd1e4

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts implement A correction: gate count relaxed to >=2 because the leaf adds a third prep gate; the chrome binding assertions are unchanged

### 8d89d8e37c59

Accepted against the source assessment above.

- Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json implement A correction: persona hashes re-recorded after the site_reason rewrite; a rerun under the pre-rewrite pool reproduced the old baseline identically and the field diff shows only site_reason

### f808b29981d7

Accepted against the source assessment above.

- Test-Change: .claude/workspaces/seo/satellite-network/test/body-binding.test.ts implement A correction: baseBrief and parity new-dir briefs gain direction/voice fields; parity old-dir briefs strip them because the pre-change schema forbids them; no expectation changed
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/briefs/helpful-resources.json implement A correction: fixture brief gains the fields the tightened schema requires; no assertion changed
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/briefs/24-7-services.json implement A correction: fixture brief gains the fields the tightened schema requires; no assertion changed
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/04-content/briefs/helpful-resources.json implement A correction: fixture brief gains the fields the tightened schema requires; no assertion changed
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/briefs/24-7-services.json implement A correction: fixture brief gains the fields the tightened schema requires; no assertion changed
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/04-content/briefs/request-service.json implement A correction: fixture brief gains the fields the tightened schema requires; no assertion changed
- Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/04-content/briefs/service-hours.json implement A correction: fixture brief gains the fields the tightened schema requires; no assertion changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/about.json implement A correction: review-lane brief spliced with the recording's new fields; no assertion changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/contact.json implement A correction: review-lane brief spliced with the recording's new fields; no assertion changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/home.json implement A correction: review-lane brief spliced with the recording's new fields; no assertion changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/after/site-1/04-content/briefs/walking-back-after-a-knee-injury.json implement A correction: review-lane brief spliced with the recording's new fields; no assertion changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/about.json implement A correction: review-lane brief spliced with the recording's new fields; no assertion changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/contact.json implement A correction: review-lane brief spliced with the recording's new fields; no assertion changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/home.json implement A correction: review-lane brief spliced with the recording's new fields; no assertion changed
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/before/site-1/04-content/briefs/walking-back-after-a-knee-injury.json implement A correction: review-lane brief spliced with the recording's new fields; no assertion changed

### 6cae1769cea6

Accepted against the source assessment above.

- Test-Change: .claude/skills/write-satellite-content/test/direction-gate.test.ts implement A correction in a48fb55d8: added a case writing the direction file through the fixture writer; no existing expectation changed

## 2026-10-26 check.repair — slot B

Input head: `6cae1769cea68dcfe4caf4a855a6be2d1dccd2d5`.
Repaired head: `8899ebeab2f7785138807adf7cb79591fb9edd2a`.
Read both initial reviews and repaired all three doable Fixes. The worktree is clean. No model calls, environment reads, new machinery, test-expectation corrections or unrelated changes were made.

### Repaired

- **review A F1:** `83cb013ee` documents both blocking prep gates, their scripts and refusal codes in the skill's describing page. The retained diff shows the former "one blocking gate" sentence and its correction. `check repair-a-f1-doc: 0 implementation/check-repair-a-f1-doc-1793042175058-2531024.log`.
- **review B F1:** reproduction commit `dd371f874`, fix `db86b72a4`. Assembly's shared brief schema keeps the direction and voice properties validated when present, while accepting stored pre-direction briefs and the existing no-direction repair fallback. Prep still constructs every new page brief with those fields, proven by the unchanged criterion-2 assertions. This removes the incompatibility at the shared schema boundary without mutating stored briefs or inventing a direction for a built site. The reproduction copies a legacy-shaped stored brief into `briefs/repairs/`, assembles through the real entry point and checks the stored brief stays byte-identical. Red: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1793042190514-2536844.log` (74 pass, the legacy repair fails schema validation). Green: `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1793042214480-2543469.log` (75 pass).
- **review A F2:** reproduction commit `298375b5a`, fix `8899ebeab`. One required-intents lookup now refuses an uncovered kind with `DIRECTION_INVALID`, the site file and `section_intents/<kind>`. Both prep and the no-stored-brief repair fallback use it, removing both `?? []` sites. The prep instruction includes pending new-article kinds. Dilutor-choice inputs omit direction, as plan D3 requires. The regression exercises a permitted cadence `blog_post` idea absent from the sitemap: prep must refuse without publishing the brief, then succeed with the exact supplied intents after coverage is added. Red: `check repair-a-f2-red: 1 implementation/check-repair-a-f2-red-1793042270941-2573622.log` (33 pass, uncovered prep incorrectly exits 0). Green: `check repair-a-f2-green: 0 implementation/check-repair-a-f2-green-1793042292065-2581431.log` (34 pass).

The two reproduction commits each carry their own `Test-Change` trailer citing the review finding's real source. No prior assertion or fixture was changed. The only tests B added are those two bug reproductions. The plan's implementation notes record the previously unplanned snapshot-compatibility step and the brief/design requirements it satisfies.

### Verification

All affected planned proofs were rerun on committed head `8899ebeab`, using the exact planned file scopes. Existing assertions written before this repair still prove each affected acceptance outcome, independently of B's new reproduction cases:

| Proof | Result | Kept output |
| --- | --- | --- |
| C1/C7 direction gate and read-only peer | 6 pass | `check direction-gate: 0 implementation/check-direction-gate-1793042324705-2595286.log` |
| C2 new brief direction and full voice inputs | 34 pass | `check direction-briefs: 0 implementation/check-direction-briefs-1793042324484-2595285.log` |
| C3 repair direction | 60 pass | `check direction-repair: 0 implementation/check-direction-repair-1793042324644-2595288.log` |
| C4 instructions and shared definitions | 20 pass | `check direction-docs: 0 implementation/check-direction-docs-1793042323378-2595287.log` |
| C6 assembly and part labels | 75 pass | `check part-label: 0 implementation/check-part-label-1793042325194-2595291.log` |
| Required checks through `akrogon verify` | green at `8899ebeab2f7785138807adf7cb79591fb9edd2a` | `verify cheap: 0 implementation/check-cheap-1793042353146-2598235.log` |

C5's identity data/test inputs are unchanged, so its earlier green proof is retained. Model-spine provenance remains open under review B F2. No merge checks ran. All cited logs were read back through `akrogon log`. `git diff --check` and final worktree status are clean. `check repair-b-closeout: 0 implementation/check-repair-b-closeout-1793042384645-2615947.log`.

### Handed to A

- **review B F2:** correction of captured test inputs/proof claims is an A exception. C6's ordinary hand-written positive fixtures pass, but the existing writer/reviewer replay needs an honest capture/proof treatment using the current `record-satellite-write-stage.ts` and `capture-review.ts` tooling under the design's no-paid-run boundary. No machinery is missing. B did not edit the recordings or attempt an ungranted capture.

No operator action is open. Review B F3 remains the same deferred Nit, with no new source evidence or test added. Destination requested: `check.fix` for the remaining A item.

## 2026-10-26 check.review — re-check after A's check.fix

Prior reviewed base: `9a1a71726e53a89bb27b356143702338fcde0011`.
Prior reviewed head: `6cae1769cea68dcfe4caf4a855a6be2d1dccd2d5`.
B repair head: `8899ebeab2f7785138807adf7cb79591fb9edd2a`.
Re-reviewed head: `7f87cb4a062ec319fa15e8956fb2c2a588a50157`.
Verdict: **fix**.

Scope: only the repair commits after the prior reviewed head. A's new change is `0888f8c21`, followed by two trailer-only commits. The report records no check.fix branch refresh, and no main commits were added to this repair range, so no range-diff was required. No rejected merge run is involved. The worktree is clean. No code was changed during re-check.

### Earlier findings

- **Review A F1 closed:** the skill page now names both blocking prep gates and their refusal formats.
- **Review A F2 closed:** prep and the repair fallback use the same required-intents lookup. The regression reproduces the permitted cadence input, refuses before publishing an uncovered brief, then succeeds after the direction covers the new kind.
- **Review B F1 closed:** the shared schema accepts legacy stored inputs without rewriting them, while new prep still emits direction and voice fields. The red/green reproduction and current content suite cover the assembly boundary.
- **Review B F2 remains open:** the repair fixes disclosure and preserves the original bytes, but does not fix the model-output proof contract described below.
- **Review B F3 remains a Nit:** no new source evidence was introduced. No new blocking finding is added in this re-check.

### F2 — retained Fix: declared adaptations still replace real model output in acceptance proofs

What improved: the two `post_capture` blocks and READMEs now explicitly say the outputs were adapted, not re-recorded. All 34 `original/` files match their pre-leaf counterparts byte-for-byte. The original capture metadata is therefore no longer silently presented as provenance for untouched current bytes.

What remains wrong: the unchanged real-model spine consumer still reads the adapted `recording/bodies/` and `recording/evidence/` at `client-voice-spine.test.ts:1577`, and adapted reviewer output through `expectSatelliteVerifies` at line 1708. It does not replay `original/`. Its positive acceptance result therefore still depends on edits the captured writer/reviewer never made. The new 733-line adaptation test proves those edits are reproducible, not that the model produced them or that the unmodified capture passes the consumer.

Concrete source and trace: the actual preserved 2026-10-23 home/about writer outputs. Running real assembly on their original briefs and bodies returns exit 1 with `part_label_heading` for `Who writes it`, `What it covers`, `How it researches`, `What it stands for` and `The community connection`. The preserved originals are valid evidence of the intended new refusal. The reported green real-model replay instead obtains its acceptance from renamed body copies and rebound judgments. The temporary diagnostic directory was removed and its absence checked.

`check recheck-b-captured-body: 0 implementation/check-recheck-b-captured-body-1793043431672-3062943.log`

`check recheck-b-snapshots: 0 implementation/check-recheck-b-snapshots-1793043388557-3062670.log`

Consequence today: the model-spine acceptance still credits a captured run with passing consumers that reject that run's actual output. This is the original F2 verification gap, not a new demand to prove substantive model variety. Standing-design requires a model stage to replay output from a real capture, "re-recorded never hand-patched". The design's explicit hand-written exception is the direction artifact; it does not authorize changing captured model bodies and anchor judgments into a positive recording. Disclosure alone does not meet that requirement.

Required correction: keep the no-paid-run boundary. Use the untouched capture to show its actual current outcome, and correct the proof mapping/expectations so any hand-written compatibility example is explicitly separate from claims about recorded model output. A transform list over patched outputs cannot stand in for the required capture. This remains a proof/test-expectation correction for A. No operator-only operation was attempted or added.

### Evidence and proof freshness

Read the updated report, the changed recording READMEs and metadata, the new adaptation test, the preserved originals and the unchanged replay consumer. Reconfirmed B's code/doc repairs. No `AREA.md` or lesson line changed. The snapshot comparison also confirms the current tree is identical to the tree tested at `0888f8c21`; the later commits contain trailers only. The report's refresh block is from initial implementation, not a new check.fix refresh.

`check recheck-b-inventory: 0 implementation/check-recheck-b-inventory-1793043265593-3047438.log`

`check recheck-b-source-context: 0 implementation/check-recheck-b-source-context-1793043390499-3062794.log`

Read these retained runs through `akrogon log`. They are current for their inputs and green, with F2's qualification on what the recording replay proves:

| Run | Result | Evidence |
| --- | --- | --- |
| Adaptation assertions | 4 pass | `check prov-test: 0 implementation/check-prov-test-1793043013712-2967510.log` |
| Spine, adaptations and rework | 192 pass | `check spine-and-provenance: 0 implementation/check-spine-and-provenance-1793043078234-2982006.log` |
| Workspace tests | 192 pass | `check workspace-tests: 0 implementation/check-workspace-tests-1793043177952-3003172.log` |
| Content tests, including all affected planned criterion cases | 423 pass | `check wsc-content: 0 implementation/check-wsc-content-1793043196159-3019254.log` |
| Required checks through verify | green | `verify cheap: 0 implementation/check-cheap-1793043223597-3023378.log` |

No configured check is red, so no retry or known-red disposition was needed. No proof-command substitution was recorded. No unchanged suite was rerun. The additional diagnostic observed the actual output of the real assembly boundary and does not replace any required check.

### Repair Test-Change assessment

The earlier full-range trailer inventory remains above. New trailers in `6cae1769c..7f87cb4a` are listed below. B's two reproduction trailers are accepted against review B F1's actual legacy capture and review A F2's cadence input contract. A's README/meta and snapshot trailers accurately describe disclosure and preservation, which are verified. The new adaptation-test trailer describes its assertions accurately, but those assertions do not close F2. No existing assertion was deleted or weakened in this repair range. The 34 preserved originals are additions, not a new model capture.

No new operator action or reusable Nit was added. Destination requested: `check.repair` for retained F2.

#### Repair trailers dd371f874dc6

- Test-Change: .claude/skills/write-satellite-content/test/assemble-page.test.ts review B F1: pre-leaf captured home briefs lack direction and voice fields; reproduce their repair copy being rejected at assembly without changing existing assertions

#### Repair trailers 298375b5afa5

- Test-Change: .claude/skills/write-satellite-content/test/prepare-briefs.test.ts review A F2: cadence permits blog_post new_article ideas absent from the sitemap; reproduce empty direction intents at real prep and require refusal until the direction covers the kind

#### Repair trailers 3396231d0547

- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json implement A correction: declare post_capture provenance for the adapted recording
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/README.md implement A correction: document the post-capture adaptation layer and original/ snapshots
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json implement A correction: declare post_capture provenance for the adapted recording

#### Repair trailers 7f87cb4a062e

- Test-Change: .claude/hooks/tests/client-voice-spine-adaptations.test.ts implement A correction: replay declared transforms over the recording snapshots
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/README.md implement A correction: document the satellite review recording and its post-capture adaptation
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/bodies/about.body.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/bodies/home.body.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/about.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/contact.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/home.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/briefs/walking-back-after-a-knee-injury.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/evidence/about.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/evidence/home.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/pages/about.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/pages/home.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/after/site-1/04-content/weave-manifest.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/bodies/about.body.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/bodies/home.body.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/about.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/contact.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/home.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/briefs/walking-back-after-a-knee-injury.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/evidence/about.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/evidence/home.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/pages/about.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/pages/home.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/before/site-1/04-content/weave-manifest.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/diff.txt implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/original/log.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/bodies/about.body.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/bodies/home.body.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/briefs/about.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/briefs/contact.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/briefs/home.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/briefs/walking-back-after-a-knee-injury.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/evidence/about.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/evidence/home.json implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/pages/about.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/original/pages/home.md implement A correction: pre-adaptation byte snapshot proving the committed file equals capture output plus declared transforms

## 2026-10-26 check.repair — retained F2 disposition

Head: `7f87cb4a062ec319fa15e8956fb2c2a588a50157`, unchanged from the latest re-check. Read the current brief, design, plan, implementation report, skill references and the latest re-check findings. F2 is the only open Fix. Review A F1/F2 and review B F1 remain closed. No new code, tests or commits were needed in B's repair scope.

The earlier attempt addressed provenance disclosure by preserving original bytes and declaring transformations, but the actual writer and reviewer acceptance consumers still select the adapted bytes. The latest re-check traced both instances: the writer replay at `client-voice-spine.test.ts:1577` and reviewer replay through `expectSatelliteVerifies` at line 1708. Its real-assembly diagnostic already shows the untouched capture's refusal. Adding another adaptation assertion would not correct those proof expectations.

### Handed to A

- **Review B F2:** test-expectation/proof correction, excluded from B repair by check-issue. Using the existing `client-voice-spine.test.ts`, `record-satellite-write-stage.ts` and `capture-review.ts` surfaces, preserve original capture claims and make the untouched capture's current refusal the observed result. Any separate compatibility example must be explicitly identified as such. Keep the design's no-paid-run boundary. No runner, capture tool or prerequisite machinery is missing.

No operator-only action is open. No live or paid action was attempted. The existing green criterion runs and required-check receipt remain current because the head and tree are unchanged. No suite was rerun solely for this handoff, and no new reproduction was added for a test-expectation correction.

`check repair-b-round2-disposition: 0 implementation/check-repair-b-round2-disposition-1793043556743-3077763.log`

Destination requested: `check.fix` for the single A-owned correction.

## 2026-10-26 check.review — re-check of F2 round 2

Prior reviewed base: `9a1a71726e53a89bb27b356143702338fcde0011`.
Prior reviewed head: `7f87cb4a062ec319fa15e8956fb2c2a588a50157`.
Reviewed head: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Verdict: **nits**.

Scope: the five-file repair in `d19628642` plus trailer-only commit `92702840e`. No branch refresh, main commits or rejected merge run were introduced. No range-diff was required. Product code and the planned C1–C7 tests are unchanged.

### Findings confirmed

- **Review B F2 closed:** the writer's untouched body/evidence bytes now drive the real assembly refusal case. Its home/about refusals and contact/article successes are asserted independently. The review lane separately feeds untouched reviewer output through assembly and asserts the same label refusals. Positive adapted copies are explicitly identified as compatibility examples in the test, README and metadata. Capture invariants and article topic bindings read original bytes. The new assertions therefore observe the preserved model output's actual current outcome without treating hand edits as model output or requiring a paid capture.
- **Review A F1/F2 and review B F1 remain closed:** this repair does not alter their fixes or proof inputs.
- **Review B F3 remains a Nit:** assembly prepares heading text differently from verify before the same proper-noun detector. The hand-written title-case example reproduces the difference, but no representative captured satellite page establishes it through both consumers. A real accepted/rejected page would promote it to a Fix. No additional test or issue was created.

No new defect was introduced by this repair. The old positive capture expectation changes are justified by criterion 6 and the actual preserved capture's `part_label_heading` refusals recorded in the preceding re-check. The prior positive pipeline checks remain as the explicitly labelled compatibility case. No planned test or runner was skipped, filtered or disabled, and no proof command was substituted.

### Verification

Read the latest report, repair diff, replay consumer, updated recording READMEs and metadata. Traced both original-byte helpers and their call sites. The complete tree at the reviewed head matches the tree verified at `d19628642`; the last commit only adds trailers. Existing recordings and original snapshots are unchanged in this repair.

`check recheck2-b-diff: 0 implementation/check-recheck2-b-diff-1793043993861-3241346.log`

`check recheck2-b-final-trace: 0 implementation/check-recheck2-b-final-trace-1793044028776-3257866.log`

Read the retained logs with `akrogon log`:

| Run | Result | Evidence |
| --- | --- | --- |
| Current spine, including untouched refusals and labelled compatibility | 186 pass | `check spine-f2: 0 implementation/check-spine-f2-1793043776881-3135598.log` |
| Spine, adaptations and rework lane | 193 pass | `check f2-round2: 0 implementation/check-f2-round2-1793043815097-3151060.log` |
| Required checks through verify at the identical tree | green | `verify cheap: 0 implementation/check-cheap-1793043852810-3160502.log` |

These runs include the latest changed test and unchanged helpers/fixtures. Earlier planned criterion proofs remain current because their inputs did not change. No red configured check requires retry or known-red handling. No unchanged suite was rerun. The model behavior limitation in the design remains explicit: substantive direction variety and writer compliance await the operator's live run.

### Test-Change trailers

The five new trailers in `7f87cb4a..92702840e` are accepted. Review B F2 and the real preserved capture's new refusal justify the test-expectation correction and its describing docs:

- Test-Change: .claude/hooks/tests/client-voice-spine.test.ts implement A correction for review-B F2: spine assertions read untouched capture bytes via captured()/reviewCaptured() and assert the part_label_heading refusal; adapted copies rerun as a labeled compatibility example
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/README.md implement A correction for review-B F2: document the untouched/compat consumer split
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json implement A correction for review-B F2: post_capture names the consumer split
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/README.md implement A correction for review-B F2: document the untouched/compat consumer split
- Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/meta.json implement A correction for review-B F2: post_capture names the consumer split

### Retained Nit and operational state

Before this non-fix verdict, recorded F3's reusable judgment lesson in the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-10-26-shared-detector-input-preparation.md`, left uncommitted for the operator. Matching checked existing causes, not shared keywords. No matching lesson covered this caller-preparation mechanism. It requires semantic judgment and lacks representative source evidence, so no seed issue was filed. The lesson list was read only to match this write, not as review input.

`check recheck2-b-lesson-match: 0 implementation/check-recheck2-b-lesson-match-1793044038903-3262341.log`

The issue worktree remains clean. No code edits, model calls, environment reads or operator actions occurred in this review. Destination requested: `merge` with verdict `nits`.

## 2026-10-26 merge — red wake inspection

Attempt: `9854a064-ab52-4470-9bc7-52d5e06b06b9`.
Rebase target/base: `9a1a71726e53a89bb27b356143702338fcde0011`.
Applied and reviewed top: `92702840eeb64e09b7a9e495794c41f131d338ed`.
Rejected verify run: `52769382-79e9-4ffe-969a-6e1e280c44f5`.
The attempt owns this merge turn, `batch.applied` is true, and the worktree is clean at the recorded top. No fetch, rebase, push or code change was performed by B.

Read the rejected run using `akrogon log`:
`verify verify: 1 implementation/check-verify-1793044551028-3291549.log`.

The failing unit is `test:render-satellite`, whose command is `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`. Its real test `an ignored freeze output can be corrected and retried without a partial freeze` in `freeze-renderer.test.ts` timed out: `this test timed out after 120000ms`, duration 138339.37 ms. The suite records 1166 pass, 1 fail and exit 1. The top-level configured merge invocation is `akrogon verify --attempt 9854a064-ab52-4470-9bc7-52d5e06b06b9`.

The apparent remote-image failure is an expected negative control: the same log records `remote-image proxy control: attempted fetch rejected`, the normal build's `[PASS] no network attempts during build`, and `remote-image: all assertions passed`. Likewise the variant-parity failure examples are passing negative controls. They are not additional red commands.

Cause judgment before any repair: the leaf does not change the freeze test, renderer/freezer scripts, package runner, remote-image code or browser owner. The shared heading detector keeps its H1 contract. No plausible leaf code cause for this elapsed-time failure was found. The whole configured merge verification is therefore being rerun once on the unchanged head under the no-diff-cause retry rule, rather than changing a timeout or expectation.

Retry command: `akrogon verify --attempt 9854a064-ab52-4470-9bc7-52d5e06b06b9`.
Retry run started: `42a6bc15-e280-4c8d-a284-8689433169b5`.

`check merge-b-batch: 0 implementation/check-merge-b-batch-1793044601336-3549953.log`
`check merge-b-failing-boundaries: 0 implementation/check-merge-b-failing-boundaries-1793044643532-3561261.log`
`check merge-b-freeze-deps: 0 implementation/check-merge-b-freeze-deps-1793044654370-3563474.log`

### Merge retry result and gate

Disposition: **inconsistent**, with no code change. The unchanged-head retry passed:
`verify verify: 0 implementation/check-verify-1793045046020-3567024.log`.
Its renderer suite records 1167 pass, 0 fail. The previously timed-out freeze test passed in 75295.96 ms. Both the original red log and the green retry log were read back through `akrogon log`.

The head remains `92702840eeb64e09b7a9e495794c41f131d338ed`. No known-red comparison is needed after a green retry. Ran `akrogon phase editorial-direction merged --slot B --check --attempt 9854a064-ab52-4470-9bc7-52d5e06b06b9`: `ok`. The current attempt therefore has a green merge receipt and a passed merge gate for the tested head.

Gathered all four leaf briefs under the satellite-copy-variety completion owner: editorial-direction, contact-route, network-copy-review and site-nav-routes. The earlier F3 Nit and its uncommitted registered-checkout lesson remain recorded. No broadcast has been sent at this point; a completion line from the final merge call determines whether one is required.
