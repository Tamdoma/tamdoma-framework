# Review B: emdash-launch

Verdict: **fix**. Initial blind review, `check.review`, slot B.

Base: `e756948db7c46ca57e353214c46ecd2ec0225ef2`.
Reviewed head: `1c29370ab373e4308c88d8491b078d2185574819`.
Worktree was clean before and after verification. No implementation files changed.
Debate is off, so positions/rebuttal artifacts are absent as expected. Peer review was not read.

## Verification

- Read the plan, implementation notes, locked design, brief, implementation report, C8 summary and first-boot evidence before judging the diff. Followed `docs/reference-index.md`, skills/hooks area entry points, the skill routes and their phase docs, affected blueprints, conversion label generation, content-update return contracts, and installed EmDash revision behavior.
- `bun run test:emdash-launch`: **74 pass, 0 fail, 305 expectations**, 56.81 seconds. Rerun addressed concerns about CLI coverage and first-boot state checks. The suite passes despite F3–F9 below.
- Executed the documented preflight, launch, recovery, go-live, client-acceptance and label-check command shapes against nonexistent input paths and reserved invalid URLs. The first five exited 0 with empty output and no evidence directory. The label check exited 2 before network access. Results are in `review-B-evidence/documented-cli.json`.
- Read-only request to the C8 Worker returned **404**, consistent with its recorded deletion. The deleted fixture cannot supply the missing final-commit live proof. No new live launch or external mutation was attempted. C8 evidence records the operator stop.
- Accepted the report's final C10 battery evidence, including `implementation/evidence/c8/framework-verify3.log` ending in `SHUTDOWN_PROOF PASS`, final scans/contracts and hooks typecheck. No unrelated failed check was produced during this review, so no detached-base rerun was required. The reported unrelated `skills:typecheck` errors are outside C10 and were not rerun.
- No `AREA.md` appears in the reviewed diff. The changed documented launch behavior was reviewed through the new extension/phase docs and existing conversion/import docs. Existing index authorship remains with A.

## Blocking findings

### F1 — Required live proof and cleanup remain incomplete

**Source/trace:** The actual C8 launch on `emdash-launch-c8`, recorded in `implementation/evidence/c8/C8-SUMMARY.md`, `first-boot.json` and `crawl-live.log`. First boot is explicitly `ok=false`. Acceptance and label checks never ran, the custom domain was never attached, and go-live/domain checks never ran. R2 and the stray personal GitHub repository remained. The import-receipt persistence fix landed after launch run 7, so that launch is not proof at the reviewed final code. The report confirms these gaps.

**Consequence today:** The leaf lacks its required deployed proof for first boot, edits/reverts, cache purge and domain cutover, and lacks list-proven complete cleanup. Unit success cannot establish these external contracts.

**Criterion:** C8 and checklist 20 expressly block until the full agent-owned run, final-commit evidence and cleanup are complete. This finding does not demand the human GitHub sign-in or real client invite, which C8 excludes. The recorded operator stop explains the gap but does not satisfy the criterion.

### F2 — C9 spine implementation is absent

**Source/trace:** `.claude/skills/dev-build-emdash/scripts/spine.ts:459` still exports only `conversion`, `local-import`, and `content-fixes`. The file and `test/spine.test.ts` have no diff from base. Stage 2 still obtains a dev-bypass token and performs the ungated local import. The report states U8 was not run.

**Consequence today:** `bun run spine:emdash` never exercises the gated launch, real setup claim or launch checks. It cannot produce the required four-stage real/recorded proof.

**Criterion:** C9, D10 and checklist 21. Complete the specified stage replacement/addition and its proof rather than accepting the old runner's green result.

### F3 — Five documented route commands are successful no-ops

**Source/trace:** The actual commands agents are instructed to execute in `subroutines/launch/{launch-preflight,launch,gate-close-recovery,go-live-checks,client-acceptance}.md`. `scripts/launch-core.ts`, `verify-go-live.ts`, and `verify-client-acceptance.ts` export functions but contain no CLI argument handling or `import.meta.main` execution. Direct execution reproduced exit 0, no output and no evidence for all five routes. See `review-B-evidence/documented-cli.json`.

**Consequence today:** Following the registered extension does not write preflight config, launch the site, close a stranded gate, check the domain or send/verify the client invite. It silently presents success to the runner. The live report used separate in-process drivers, so it does not establish these documented entry points.

**Criterion:** C1/C3/C4/C6/C7 route behavior, D3/D4/D11 and checklist 5. Wire the documented commands to their real functions, provide their required inputs, write the specified evidence and propagate failures. Add functional command coverage that catches the no-op.

### F4 — First boot leaves the published marker and noindex state behind

**Source/trace:** The normal first-boot route mutates the imported home entry in `verify-first-boot.ts:514–548`. It publishes using `noRev` at line 521, discards the returned revision, then sends the pre-publish `noRev` to the noindex revert at line 535. Installed EmDash validates `_rev` against version/updatedAt (`node_modules/emdash/dist/api-BBZlif0y.mjs:55–100`), and publish increments version (`content-RzEXY3QX.mjs:1644`). The revert therefore receives a conflict, which the `if (offRes.ok)` branch silently ignores. `revAfterPublish` remains older still, and `applyContentFix` at line 627 returns `returned_for_review` on conflict. That return is also ignored. Real C8 output in `crawl-live.log` shows `FIRSTBOOT-612658` remained on `/`; the summary records the residue.

**Consequence today:** Running a verifier changes client-visible content and can leave the homepage hidden from search. A rerun's comparison fails on the marker. Even a resolved `returned_for_review` revert can leave the verifier with no revert finding.

**Criterion:** C5 check 4, C8 edit/publish/revert, D8 and the restart boundary calling these verifiers rerunnable. Preserve each returned revision, require a successful revert result, restore original SEO/content and prove the restored served state. The current stub increments revisions but never rejects stale tokens and does not assert final restored state.

### F5 — Field checking requires test content on the client's homepage

**Source/trace:** `verify-first-boot.ts:632–670` does not create or round-trip field fixtures. It requires `/` to contain `č`, `Col1`, `Nested 1a`, `/about` and `Hero body first paragraph`. The actual C8 two-page site came from `test/fixture-simple-banner`, and its first-boot evidence fails with `home missing fixture č`. This is ordinary converted client content, not a fixture round-trip failure.

**Consequence today:** Correct English sites and sites without those exact phrases cannot pass first boot. The code also does not prove omitted dates or both boolean values through a write/read cycle.

**Criterion:** C5 check 5 and C8. Exercise the specified field fixtures separately and clean up their mutations. Existing tests supply the same hardcoded homepage text, so they do not catch this production mismatch.

### F6 — First boot checks a static logo instead of EmDash media

**Source/trace:** `verify-first-boot.ts:355–369` always fetches `/images/brand/logo.svg` and requires the EmDash image-cache policy. The consumed kit contract in `dev-build-astro/kit/emdash/pattern-emdash-middleware.ts:20` applies `public, max-age=3600` to `/_emdash/api/media/file/` and `/_image`. C8 actually returned `public, max-age=0, must-revalidate` for the static SVG and failed. Preflight also permits non-SVG logos, making the literal path invalid for accepted projects.

**Consequence today:** A correct converted site fails on an unrelated static asset while its real uploaded/resized media is never checked by this first-boot test.

**Criterion:** C5 image-header check, C8 and the locked media 2a contract. Verify an actual EmDash media/image response. This is a consumer-path defect in this leaf, not evidence that the kit must change its static-asset policy.

### F7 — Label acceptance rejects valid project languages and schemas

**Source/trace:** `acceptance-labels.playwright.ts:34–36,63–66,90–116` hardcodes Croatian field/collection/block names, requires a locations collection and five block types, and requires exactly two select options. Real conversion selects labels from the project's HTML language in `build-seed.ts:506–507` and generates only approved composition/family schemas. The C8 source `fixture-simple-banner/src/layouts/BaseLayout.astro` is English; the kit's `labels/en.json` supplies `Locations`, `Pages`, `Site` and `Blocks`. Valid landing pages need not have locations or all five blocks. `build-seed.ts:559–569` also adds readable project kind options beyond its initial pair.

**Consequence today:** Correct English projects, smaller approved schemas and valid additional select values fail acceptance even after sign-in works.

**Criterion:** Locked admin-branding 2a (client working language), scope's conditional collections, and C8 label check. Obtain expected labels/options from the actual converted schema/project and verify their dropdown, selected-value and list presentation.

### F8 — Documented browser-check invocations omit their required client credentials path

**Source/trace:** `subroutines/launch/acceptance.md:41` invokes the label CLI without `--client-env`, which `acceptance-labels.playwright.ts:171` requires. Exact command execution returned `USAGE`, exit 2. `subroutines/launch/first-boot.md` likewise omits `--client-env`; first boot accepts that omission and `verify-first-boot.ts:677` returns before admin sign-in and signed-in cache proof. The full passing recording exercises this skip.

**Consequence today:** The registered acceptance phase always halts at argument parsing, and the documented first-boot phase never runs its mandatory admin browser check. Generated credentials live in the client project, not at the session helper's default `.emdash-client.env` path.

**Criterion:** C5/C8, D9 and checklist 5. Carry the client project credential-file path into the documented commands and make required browser proof unable to pass by omission. Verify commands functionally, without comparing prose wording.

### F9 — Tests do not catch the required stale warm-sitemap scenario

**Scenario/trace:** C5 explicitly names a warm sitemap unchanged after publish, noindex or delete. `first-boot.test.ts:76–79` returns the same home-only sitemap for every successful fetch, and its `complete recording passes` case is green. Its negative sitemap case returns HTTP 500 instead of a stale HTTP 200 body. Production code only checks HTTP success after the first publish (`verify-first-boot.ts:504–508`), explicitly skips homepage noindex membership (`:527`), and does not first establish the temporary entry's presence in a warm sitemap before deleting it (`:568–603`).

**Consequence today:** A sitemap that never refreshes can pass the accepted test and these checks. Publish/noindex/delete invalidation has no functional regression proof.

**Criterion:** C5's named `SITEMAP_STALE` scenario. This is a missing-test Fix under the done-criterion rule, not a request for extra coverage. Establish the relevant URL's before/after membership on warmed responses and make the unchanged-200 case fail.

### F10 — The domain route omits the required post-switch crawl/cache and purge proof

**Source/trace:** Agents follow `subroutines/launch/go-live-checks.md`, which calls only `verify-go-live.ts`. That module makes domain reads for sitemap/robots, manifest, admin redirect, media and users, but never runs the full deployed crawl/comparison, public-page cache check, or a content mutation and served-page purge proof. There is no project input for the required crawl. Neither another called subroutine nor C8 evidence fills the gap.

**Consequence today:** After switching the real domain, the agent cannot establish that its pages match the verified site, retain public cache behavior or refresh after content changes.

**Criterion:** C8 explicitly requires checks 2 and 3 rerun on the domain. Locked phase behavior and the go-live verifier design also require the L9 domain purge proof. Complete those calls as part of the agent-owned domain verification with the required pinned resolution, then include their evidence in C8.

## Nit

### N1 — DoH answer selection may choose a CNAME as an IP

`verify-go-live.ts:174–176` takes the first answer whose data contains `.` or `:`, without checking the DNS record type. A CNAME-first answer would become curl's `--resolve` address. Deferred because this leaf has no captured response from a real fixture custom domain showing that answer shape. Promote to Fix when a supported real domain's DoH output shows a CNAME preceding its A record, with the resulting curl failure. Current A-only stubs do not establish that source.

## Disposition

Request `check.fix` with verdict `fix`. C1/C2 registration and splice behavior have passing evidence, and C7's real local auth/session suite passed in this review. Those proofs do not discharge the required live/spine work or the concrete route/verifier defects above. The command owns aggregate routing and may first record this verdict while the other initial seat is outstanding.

## Repair re-check B — 2026-10-01

Repair baseline: `1c29370ab373e4308c88d8491b078d2185574819`.
Reviewed head: `d3689b44d0c76e29424ab76495aff29455095f3e`.
Registered base remains `e756948db7c46ca57e353214c46ecd2ec0225ef2`.
Reviewed only the repair diff, its callers/contracts and its evidence. No peer review was read, no implementation file changed, and no credential file was opened. No `AREA.md` changed. Reviewed the changed command docs and the installed media API contract.

### Earlier findings

| Finding | Re-check result |
| --- | --- |
| F1 | **Open.** Fresh r10 launch proves the documented launch CLI and gate close, but first boot never passes, the remainder of C8 has no final-head live proof, and list-proven cleanup remains incomplete. |
| F2 | **Open.** Spine and its tests remain unchanged. C9 is still unrun. |
| F3 | Closed. All five route entry points now invoke their functions. Fail-closed CLI cases are registered, and r10 provides real launch-CLI evidence. |
| F4 | Closed for the reported stale-revision defect. The repaired path tracks returned revisions, checks revert results and verifies restored served content. Tests reject stale revisions and assert restoration. Full live proof remains F1. |
| F5 | Closed for the homepage-fixture defect. Field checking now creates, publishes, verifies and deletes an isolated entry rather than requiring fixture phrases on the client's homepage. |
| F6 | **Open with a new failure caused by its repair.** The static-logo check was replaced by an SVG upload that the installed media API rejects. Details below. |
| F7 | Closed for the reported language/schema assumptions. Expectations now derive from the converted seed and working language. Real English/Croatian fixtures and smaller-schema/extra-option cases pass. |
| F8 | Closed. Command docs carry `--client-env`, and missing browser credentials fail first boot instead of skipping the mandatory check. |
| F9 | Closed. The repaired tests reject stale HTTP-200 sitemap responses, including publish, noindex and deletion membership failures. |
| F10 | The missing domain crawl/cache/purge calls are implemented. The new cache call has regression F11, and full domain live evidence remains F1. |
| N1 | Unchanged and deferred. No real CNAME-first domain answer was captured. |

### F1 confirmation — live proof and cleanup are still incomplete

The actual r10 run in `implementation/report.md:106–132` reached gated launch successfully but never reached a passing first boot. `implementation/evidence/r10/firstboot-r10b.log` records the media-upload 400. Agent acceptance, go-live, domain checks and spine remained unrun. The report records retained r10 Worker/D1/KV/R2/repository/triggers, and its close-out still names the prior R2 bucket and personal repository residue. There is no final-head full C8 capture or list-proven cleanup. The read-only live probe returned HTTP 200 with no first-boot marker, but that does not establish the missing stages. C8/checklist 20 therefore remain unsatisfied. As in the initial F1, this does not require human GitHub sign-in or a real client invite.

### F2 confirmation — C9 is still absent

Neither `scripts/spine.ts` nor `test/spine.test.ts` appears in the repair diff. The report explicitly confirms they are untouched and U8 was not run. D10/C9/checklist 21 remain unsatisfied.

### F6 confirmation — the replacement upload uses a forbidden MIME type

**Actual source/trace:** The repaired documented first-boot command uploads a generated SVG, without `fieldId`, at `scripts/verify-first-boot.ts:414–420`. The installed EmDash media handler uses its global allowlist when `fieldId` is absent (`node_modules/emdash/dist/astro/routes/api/media.mjs:142–145`). That allowlist explicitly excludes `image/svg+xml` (`node_modules/emdash/dist/media-allowlist-isqF1gAh.mjs:5–26`). The real r10 first-boot log records `FIRST_BOOT_IMAGE_HEADERS: media upload status 400`.

**Consequence today:** Every default configured EmDash media API rejects this verifier upload before it can fetch and check the image response. The passing media-upload test stubs successful upload without enforcing the installed API's MIME contract.

**Criterion:** C5's image-header check and C8. Use an image accepted by the real media API and prove the response headers and cleanup. This repairs the verifier's input, not EmDash's allowlist.

### F11 — the new domain cache check runs after its own crawler warms the page

**Actual source/trace:** The documented go-live route now runs the real crawler first (`scripts/verify-go-live.ts:474–480`). The crawler iterates the converted project's page map and fetches each deployed route, including `/` (`scripts/crawl-compare.ts:273–277`, `scripts/lib/compare.ts:78–86`). Immediately afterwards, the verifier reads `/` twice and requires the first response to be `MISS` and the second `HIT` (`scripts/verify-go-live.ts:489–497`). It does not invalidate that warmed page before these reads. This is the real registered caller sequence for the imported home route, not a synthetic input. The read-only r10 probe also confirms that the current deployed page is already in a warm `UPDATING` state.

**Consequence today:** A correctly cached domain returns a warm response after the crawler and is rejected with `GO_LIVE_CACHE`. The successful tests hide the sequence by returning exit 0 for the crawler without issuing its reads (`test/go-live-checks.test.ts:121–132`), then providing a fabricated MISS/HIT pair.

**Criterion:** C8's required post-switch cache check and F10's repaired route. Establish the cold-cache precondition before asserting MISS/HIT, and test the real ordering with a crawler that warms the homepage.

### N2 — motion-script normalization discards a whole module by marker strings

`scripts/lib/compare.ts:241–249` drops any inline module containing two of three motion strings. The real r10 capture shows executable motion code is being excluded, rather than only a generated hash or wrapper. A module could retain those strings while changing motion behavior or gaining other bundled behavior. Deferred because no real repaired build with such a behavior change was captured. Promote to Fix with a real converted bundle whose functional difference disappears from comparison. The new handcrafted marker tests alone do not provide that source.

### Repair verification

- `bun run test:emdash-launch`: **117 pass, 0 fail, 461 expectations**, seven files, 105.78 seconds. Log: `review-B-evidence/repair-launch-tests.log`.
- Read-only deployed r10 homepage check: two HTTP-200 responses, `cache-control: no-cache`, no cache tag, no first-boot marker, both `cf-cache-status: UPDATING`. Evidence: `review-B-evidence/repair-live-read.json`. No external mutation or new launch was attempted.
- Accepted the report's final-head hooks typecheck, hooks parity, contracts, scan and comparison-test evidence. Reran the full framework command because it had no repaired-head proof. That run failed in `gate wiring: 08-undeclared-sitemap-url verdict loads declared additions through the join reader`, timing out after 300000 ms. It also materialized a previously absent root activation sentinel. Removed that test-created sentinel after recording the failure. Log: `review-B-evidence/repair-framework-verify.log`.
- The deployment test, its unchanged-gate fixtures/capture code and the sentinel guard are unchanged by the leaf. The touched access-gate/cf-rest paths have no plausible cause for this fixture-capture timeout. Ran the required identical `bun run framework:verify` in detached base `e756948db7c46ca57e353214c46ecd2ec0225ef2`, installing with `bun install --frozen-lockfile`. **Base exit 0**, ending in `SHUTDOWN_PROOF PASS`. The same sitemap test passes on base, and there is no base sentinel-preservation failure. Logs: `review-B-evidence/repair-base-framework-verify.log` and `repair-base-install.log`.
- The detached base checkout `/tmp/tmp.kWw004pW1J` was removed before disposition. Temporary review logs were copied to the leaf evidence directory and removed. Worktree remains clean at the reviewed head, and the test-created activation sentinel is absent again.

### Repair disposition

Verdict: **fix**. F1, F2 and F6 remain open. F11 was introduced by repair. C10 also has a recorded non-zero framework run on the reviewed head, despite the identical command passing on base. The base-red stop rule does not apply. Request `check.fix`; the command owns the actual phase transition.

## Repair round 2 re-check B — 2026-10-01

Repair baseline: `d3689b44d0c76e29424ab76495aff29455095f3e`.
Reviewed head: `21047002d0b5e1ed489a999097cc9fef741e16a3`.
Registered base: `e756948db7c46ca57e353214c46ecd2ec0225ef2`.
Reviewed only this repair diff and the contracts/callers it consumes. Worktree clean before and after verification. No implementation changes, peer-review reads, credential-file reads, or external mutations. No changed `AREA.md`. Read the existing design's spine and first-boot contracts, the spine command documentation, recording README and installed EmDash upload/content lifecycle implementation.

### Earlier findings

| Finding | Re-check result |
| --- | --- |
| F1 | **Open.** The report explicitly records no final-head C8 run, no passing live first boot or domain proof, and no complete cleanup. The operator's no-mutation rule explains this but does not satisfy C8. |
| F2 | The absent stage implementation is repaired: real setup/import now run in stage 2, and stage 4 exists with source/mode reporting. C9 remains blocked by the new replay defect F12 below. |
| F6 | Closed for the upload-MIME defect. The verifier uses an allowlisted PNG. Its chunks have valid CRCs and its compressed image data decodes. The suite rejects the old SVG input and accepts the repaired path. Live first-boot proof remains F1. |
| F11 | Closed for the warm-cache false failure. The verifier publishes before the MISS poll, and tests model the crawler warming the home page plus successful/failed purge. The new publish precondition introduces F13 below. |
| C10 failure from prior re-check | The report records `framework:verify` exit 0 at this head, ending `SHUTDOWN_PROOF PASS`, plus the isolated formerly timed-out test passing in 5.5 seconds. Accepted that final-head evidence. The report says the full log was scratch-only, so it is not presented as a retained reviewer-run log. |
| Other earlier findings/nits | F3–F5 and F7–F10 retain their prior disposition. N1 and N2 remain deferred and unchanged. |

### F1 confirmation — final-head live proof and cleanup are still absent

The actual round-2 report explicitly says no Cloudflare/R2/GitHub/domain mutation was allowed and no live run happened. First-boot `ok=true`, agent acceptance, go-live and domain verification remain unproven at the reviewed head. It records all retained r10 resources plus the old R2/personal-repository residue. Read-only capture confirms the retained r10 worker still serves the same banner-fixture home body as the new recording, but cannot establish the missing launch checks or cleanup. C8/checklist 20 remain unsatisfied. No human GitHub sign-in or real client invite is required by this finding.

### F12 — stage 4 replaces the recorded full crawl check with a shared-status check

**Actual source/trace:** The real `bun run spine:emdash` uses committed `test/fixture` and succeeds with four stages. At `scripts/spine.ts:696–710`, `recordedCrawlSpawn` substitutes for the real crawl/comparison. It intersects the stage-1 manifest with the r10 recording, checks only status and some relative redirects, and accepts success whenever at least one route overlaps. It reads neither recorded bodies nor their hashes, and does not run `comparePages` or use a matching approved r10 static capture. `runLaunchChecks` injects this substitute as check 2 at line 755.

The actual review run's 17-route manifest loses eight routes through that intersection, including `/about`, `/products/widget-a`, `/locations/south-ville` and the approved old URLs. The shared home is from two different fixture builds: the local title is `Home | Fixture Site | Fixture Site`, while the recorded/live r10 title is `Home | Banner Fixture Site | Banner Fixture Site`. Their home hashes differ. The spine nevertheless reports recorded check 2 as successful. See `repair2-crawl-manifest.json`, `repair2-crawl-trace.json`, `repair2-spine-report.json` and `repair2-spine.log` under `review-B-evidence/`.

**Consequence today:** C9 reports that the deployed crawl was checked while it never evaluates that check's page-content, script, form or complete-route contract. Stage 1's real local comparison proves the local fixture only. It cannot establish equality for the recorded r10 deployed site. A successful real run already demonstrates the unrelated/incomplete recording being accepted, without a handcrafted failing input.

**Criterion:** D10/C9/checklist 21 require check 2 on recorded deployed responses, preserving check 2's full crawl/approved-build comparison. Replay the real check with the complete matching response and approved-build evidence. The new spine tests only assert the positive stage/source report and a stage-1 failure, so they do not catch this substituted check.

### F13 — the new cache precondition publishes an author's pending homepage draft

**Actual source/trace:** A supported admin saves homepage edits as a draft, leaves them unpublished and releases the editor lock. The documented domain verifier then reads that home entry with its admin token and passes its current `_rev` straight to `publishRevision` (`scripts/verify-go-live.ts:502–514`). There is no pending-draft check. Installed EmDash's content GET includes drafts for an admin (`node_modules/emdash/dist/astro/routes/api/content/_collection_/_id_.mjs:43–45`). The publish route promotes drafts (`.../_id_/publish.mjs:27–35`), and its repository implementation explicitly chooses `existing.draftRevisionId || existing.liveRevisionId`, writes that revision's fields to live content and clears the draft (`node_modules/emdash/dist/content-RzEXY3QX.mjs:1617–1644`). The `_rev` fence prevents a subsequent conflicting write. It does not distinguish an already-existing draft from the live revision.

**Consequence today:** Merely running the repaired cache check publishes the author's unfinished changes. The new code's claim that this changes no content and needs no revert is false in this permitted state. A later cache/proof failure does not restore the prior published revision or pending draft. This is a new unconditional publication path added by round 2, before the later marker proof.

**Criterion:** The verifier's edit/revert contract and L9's pending-draft boundary, which returns `pending_draft` rather than publishing an author's changes (`scripts/content-update.ts:434–452`). Establish cold-cache behavior without promoting a pending draft. Add a case using the real saved-draft lifecycle, rather than only published-entry responses in the cache model.

### Round-2 verification and disposition

- `bun run test:emdash-launch`: **121 pass, 0 fail, 490 expectations**, seven files, 105.83 seconds. Evidence: `review-B-evidence/repair2-launch-tests.log`.
- `bun run spine:emdash --scratch-root <temporary directory> --report <leaf evidence path>`: **exit 0**, four stages. The generated report preserves each real/recorded mode and replay source. Evidence: `repair2-spine.log` and `repair2-spine-report.json`. Its green result does not discharge F12.
- PNG validation: valid IHDR/IDAT/IEND CRCs and successful zlib decompression of its single image row. Installed API accepts `image/png` by default.
- Read-only r10 GET: HTTP 200, body hash equals the committed recording, banner-fixture title/heading. Saved with the real scratch comparison trace. No new launch or external mutation.
- Accepted the report's final-head framework, hooks parity, contracts and hooks typecheck results. No failed check was produced during this re-check, so no detached-base rerun was triggered.
- Saved verification artifacts under the authoritative leaf, removed the review scratch project and temporary logs, and confirmed the worktree is clean at `21047002d0b5e1ed489a999097cc9fef741e16a3`.

Verdict: **fix**. F1 remains open. F12 and F13 are defects introduced by this repair. Request `check.fix`; the command owns the resulting phase.

## Repair round 3 re-check B — 2026-10-01

Repair baseline: `21047002d0b5e1ed489a999097cc9fef741e16a3`.
Reviewed head: `de169a2ff0d8492bfbaba915100446392cf6c8b8`.
Registered base remains `e756948db7c46ca57e353214c46ecd2ec0225ef2`.
Reviewed only the repair diff, affected documentation/recordings and its callers. No peer review or credential file was read. No implementation file changed or external resource was mutated. No `AREA.md` changed.

### Finding disposition

| Finding | Result |
| --- | --- |
| F12 | **Closed.** The shared-status substitute is deleted. Check 2 now replays the result of a real r10 crawl against its matching approved build, with command, date, version, exit code, comparison report and crawl manifest. The recording has three approved page routes and zero issues. The real/recorded spine runs successfully with this recording. |
| F13 | **Closed for the domain cache-precondition publication defect.** Both cache-precondition callers now request `/compare` and refuse to publish when `hasChanges` is true. The domain test asserts the current homepage revision is not published. Later domain content proof uses real L9 `applyContentFix`, which independently checks `/compare` and returns `pending_draft`. The existing `_rev` publication fence handles a draft created after the precondition read. |
| F1 | **Open, operator-blocked.** No final-head full C8 run or list-proven cleanup exists. The report explicitly states live mutations were not authorized and identifies operator authorization as necessary. The retained r10 worker still returns HTTP 200. |

F2's missing implementation and subsequent C9 replay gap are now discharged by the repaired four-stage run. Other earlier closed findings retain their disposition. N1 and N2 remain deferred. No new blocking code defect was found in this repair diff.

### Verification

- `bun run test:emdash-launch`: **123 pass, 0 fail, 501 expectations**, seven files, 104.89 seconds. Log: `review-B-evidence/repair3-launch-tests.log`.
- `bun run spine:emdash --scratch-root <temporary directory> --report <leaf evidence path>`: **exit 0**, four stages with real/recorded sources. Evidence: `repair3-spine.log` and `repair3-spine-report.json`.
- Read the changed recording README and followed its replacement pointer to `check2-crawl-compare.json`. The recording uses the real comparison result rather than reconstructing success from unrelated route statuses.
- Checked pending-draft handling against the real L9 caller and installed EmDash publication contract. The repair's tests exercise refusal before the cache-precondition publish.
- Accepted the implementation report's final-head framework, hooks parity, contracts, skills scan and hooks typecheck results. No failed check was produced here, so no detached-base rerun was triggered.
- Read-only r10 homepage GET returned 200 with the same recorded body hash. Evidence: `repair3-live-read.json`. This confirms that at least the Worker remains, and does not establish the missing first-boot/domain proof or cleanup.
- Saved logs/report to the authoritative leaf, removed temporary review logs and scratch project, and retained a clean worktree at the reviewed head.

### Operator blocker and exact action

**Blocker:** C8/checklist 20 still require a final-head live launch through the agent-owned first-boot, acceptance, go-live/domain checks and list-proven cleanup. Round 3's report explicitly states that Cloudflare, R2, GitHub and domain mutation was not authorized. More code repair cannot provide those external results.

**Operator action:** Authorize one C8 live run at the reviewed implementation on retained r10 or a fresh fixture, including the required provider/domain mutations. Authorize cleanup of its Worker, custom domain, D1, R2, KV, repository and Builds triggers, plus the old c8 R2 bucket and `ivanjuras/emdash-launch-c8` repository residue. Require list read-back proving every fixture resource is gone. Record final-head commands/results and evidence. Human GitHub sign-in and a real client invite remain outside C8's required agent-owned run.

Review verdict: **fix**, solely F1. Operational disposition: request **failed**, because the remaining work requires operator permission. The check-issue skill explicitly says that when a step physically requires the operator, the seat records the blocker/action and runs `akrogon phase <slug> failed --reason ... --slot B`. No further implementation handoff is requested while that authorization is absent.

## Repair round 4 re-check B — 2026-10-02

Repair baseline: `de169a2ff0d8492bfbaba915100446392cf6c8b8`.
Reviewed head: `818d1d0b4d0d15cd15020465f0d102c010fec256`.
Registered base: `e756948db7c46ca57e353214c46ecd2ec0225ef2`.
Reviewed only the six-file repair diff, its affected contracts and the new live evidence. Read the brief's C5/C8/C9, design's acceptance/domain contracts, plan and implementation report. No peer review or credential file was read. No implementation changes or external resource mutations. No changed `AREA.md`.

### Earlier findings

F1 remains open. The new live run substantially advances it: first-boot output is `ok=true`, scheduled tail events are present, label verification succeeds, domain cutover succeeds after the production `SITE` correction, and Cloudflare fixture cleanup has list read-back. However, the evidence does not complete C8. F12 and F13 retain their closed disposition. Other closed findings and deferred N1/N2 are unchanged.

### F1 confirmation — required acceptance, domain proof and cleanup remain incomplete

**Image acceptance:** `implementation/evidence/r10-live/acceptance.json` records `image-change` as `ok:false`, because the real fixture has no image object field. The report confirms that a temporary altered runner recorded this failure and continued, while the committed runner would stop. This is not a passing run of the committed acceptance command. C8 explicitly requires image change.

**Domain proof:** `go-live-checks.json` has `ok:false` with `GO_LIVE_OAUTH_UNLINKED`. At `scripts/verify-go-live.ts:473`, any finding returns before the crawl at line 479, cache proof at line 490 and purge proof at line 555. Therefore the report's claim that crawl, cache and purge passed is unsupported: this invocation never ran them. The operator's human-sign-in stop is respected and is not itself a C8 defect. The permitted agent-owned domain checks still need actual evidence before that boundary, as required by C8's checks 2 and 3.

**Cleanup:** The Cloudflare list read-back is accepted for Worker/domain/D1/KV/R2/trigger/DNS cleanup, and the org fixture repository has deletion evidence. The private `ivanjuras/emdash-launch-c8` repository remains. The report records deletion returning HTTP 403 because `gh` lacks `delete_repo`. Reviewer read-back independently returns its name and `private:true`, saved in `review-B-evidence/repair4-github-residue.json`. A registry PAT's 404 for a private repository it cannot see does not prove absence. C8 requires full list-proven cleanup.

### F14 — the repair changes cache keys to evade a real publish failure

**Actual source/trace:** The authorized r10 first-boot run records `FIRST_BOOT_PUBLISH_SLOW: temp not visible after publish` in `implementation/evidence/r10-live/c8-firstboot2.log`. The real acceptance run records `ACCEPTANCE_FAILED: draft-publish: draft not served` in `c8-acceptance.log`. The repair report traces both to an anonymous draft GET caching a 404 that publication did not invalidate. These are real deployed-fixture outputs, not a handcrafted reproduction.

The repair changes the pre-publication read to `?first-boot-draft-probe=1` (`scripts/verify-first-boot.ts:738`) and `?acceptance-draft-probe=1` (`scripts/run-acceptance.ts:177`). The post-publication checks still read the unqueried URL at lines 755 and 181 respectively. The code explicitly says it uses a distinct cache key because the edge retains the old 404. The new tests model a 404 that remains cached after publication and now expect success instead of detecting that failure.

**Consequence today:** The launch verifier passes the known failing deployment by reading a fresh URL after publication. It no longer checks that publication updates the same anonymous URL fetched while the page was a draft. The observed cached-404 failure is hidden rather than repaired, and the resulting green first-boot/acceptance output cannot establish that lifecycle.

**Criterion:** C5 requires publication visible within 10 seconds, and C8 requires hidden-draft publication with warm-page refresh. Keep the pre/post publication cache key the same and repair the supported publication behavior, or retain the failure result until that contract is satisfied. Tests must reject the actual retained-404 behavior rather than bless avoiding it. This finding concerns the verifier regression introduced by R12/R13, not an added requirement on unrelated code.

### Verification

- `bun run test:emdash-launch`: **127 pass, 0 fail, 508 expectations**, seven files, 127.25 seconds. Log: `review-B-evidence/repair4-launch-tests.log`.
- `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'emdash go-live'`: **4 pass, 0 fail, 34 expectations**, 235 filtered. Log: `repair4-deploy-go-live-tests.log`. Verified the production `SITE` write and read-back occur before the production build trigger.
- Accepted the report's final-head framework (`SHUTDOWN_PROOF PASS`), full deploy-core suite, hooks parity, contracts, skills scan and hooks typecheck evidence. Its full framework log was scratch-only and is not presented as retained reviewer evidence.
- Read-only Worker GET using Bun returned HTTP 404. Python's separate request returned 403. Both captures are retained; neither replaces provider list read-back. No external mutations were attempted.
- Reran the real spine because first-boot code changed. It exited 1 in stage 1's `script-execution` gate: `SCRIPT_EXECUTION_ADAPTER_FAILED: navigate: prefix_not_found`, target `F086A710` absent from the adapter's two listed candidates. The tail reports **15 pass, 1 fail, 0 skip** and `error: script "spine:emdash" exited with code 1`. Log: `review-B-evidence/repair4-spine.log`. The gate implementation and `.claude/browser-core` are unchanged from the registered base, and the repair's six files cannot explain a disappearing browser target.
- Ran the identical `bun run spine:emdash --scratch-root /tmp/tmp.ZbZUB4B5KM --report /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-cms/emdash-build/emdash-launch/review-B-evidence/repair4-spine-report.json` once in detached base `e756948db7c46ca57e353214c46ecd2ec0225ef2`, after `bun install --frozen-lockfile` exited 0. Reset only the review-created scratch directory between runs. **Base exit 1**, same `script-execution` gate. Its tail reports `SCRIPT_EXECUTION_ADAPTER_FAILED: open_tab: browser_launch_failed`, Chrome exiting before announcing DevTools (`code=0, signal=null`), followed by **15 pass, 1 fail, 0 skip** and `error: script "spine:emdash" exited with code 1`. Logs: `review-B-evidence/repair4-base-spine.log` and `repair4-base-install.log`. No third run or browser repair was attempted.
- Removed detached base `/tmp/tmp.9O73C1Fqj9`, review scratch `/tmp/tmp.ZbZUB4B5KM` and temporary logs before disposition. The two generated Astro processes have exited. Worktree remains clean at the reviewed head. No new implementation test failure is attributed to the leaf by the base-red result.

### Operator blocker and exact actions

- **A1:** Resolve the shared managed-browser launch/target failure and redispatch `check-issue emdash-launch slot=B phase=check.review` for C9 verification. Both reviewed head and registered base failed the same configured spine command, so the skill requires a failed-phase stop rather than check.fix or merge.
- **A2:** The authorized repository cleanup cannot finish with the current credential scope. Run `gh auth refresh -h github.com -s delete_repo`, then `gh repo delete ivanjuras/emdash-launch-c8 --yes`. Confirm authenticated read-back and repository listing prove absence. This is the report's recorded HTTP-403 permission blocker, independently confirmed as existing by the reviewer.
- **A3:** Complete the remaining C8 proof with an image-bearing fixture and actual domain crawl/cache/purge execution before the human sign-in boundary, retain final-head command results, and prove cleanup of any replacement fixture. Repair F14 before relying on first-boot/acceptance success. Human GitHub sign-in and a real client invite remain outside the required agent-owned C8 run.

Review verdict: **fix**, F1 and new repair defect F14. Operational disposition: **failed**, because the required identical spine command is red on registered base. The repository deletion also requires operator-granted scope. The check-issue skill's base-red rule takes precedence over requesting a repair handoff. The detached base was removed before the phase command.

## Direct repair and verification B — 2026-10-02

Before: `818d1d0b4d0d15cd15020465f0d102c010fec256`. After: `7c882d1f8e219056a92b3c8bff18ce7e201a8ca2`. Registered base: `e756948db7c46ca57e353214c46ecd2ec0225ef2`.

The operator instructed B to perform the fixes instead of returning them. No failed-phase command was submitted for the preceding review. B performed the necessary repairs, validated the worker returns, cherry-picked their three commits, removed their worktrees and ran final-head checks. No peer review or credential file was opened. No changed `AREA.md`.

- F14's code defect is closed: the shared 404 cache owner is repaired and the strict verifiers use the same pre/post-publication URL. The installed Astro/Cloudflare cache regression proves 404 is not retained, while valid 200 pages still cache. Live acceptance records hidden draft and publication passing on the committed runner.
- F1's skipped domain-proof defect is repaired: unsafe domain preconditions still stop writes, while the expected human OAuth finding permits actual crawl/cache/L9 proof execution and remains a failure in full verification. The fresh domain result is evaluated separately below.
- The base-red browser blocker is resolved under the operator's direct repair instruction. Native Node coverage and real isolated canonical navigation prove the corrected engine invocation. Final spine and framework runs pass.

Final-head proof: 130 launch tests and 2017 hook self-tests pass. The installed cache regression passes. Hooks parity, contracts, skills scan and hooks typecheck pass. The real/recorded spine has four passing stages. Full framework verification exits 0 and ends `SHUTDOWN_PROOF PASS`. Retained logs and worker reports are indexed by the implementation report's direct-repair section. No code changed after these checks.

Earlier closed findings retain their disposition. N1 and N2 remain deferred. The supplied final-head changes and documented route behavior were reviewed directly, including the shared cache and adapter callers authorized by the operator.

### F1 live follow-up — TLS transport repaired and proof completed

The first fresh domain invocation contained both the expected OAuth finding and a crawl failure. The standalone real pinned crawl trace is `implementation/evidence/r16-live/domain-crawl-red.log`: HTTPS was rewritten to `188.114.96.8`, producing `ERR_TLS_CERT_ALTNAME_INVALID`. The stale prior workers.dev comparison was not domain proof. B repaired this L7 path in `7c882d1f8` by reusing the existing curl transport while preserving native binary stdout. The CLI regression executes the real crawl/comparison, with curl replaced only at its external boundary, and validates original-host pinning plus image digests. Red and green logs are retained.

Final-head crawl/domain suites: 33 pass, zero fail, 346 expectations. Final launch suite: 130 pass, zero fail. Final spine: four stages, exit 0, 99 seconds. Final full framework: exit 0, 888 seconds, ending `SHUTDOWN_PROOF PASS`, including 2017 passing hook tests. Parity, contracts, scan and hooks typecheck pass. Evidence is in `implementation/evidence/r16-live/tls-*.log` and the spine report.

C8 now has the required real result. The image-bearing two-page fixture passes all 16 local gates, a full gated launch/claim/import/close, all 13 strict acceptance steps including image change/revert and same-URL publication, label checks, two actual scheduled events, and first-boot `ok=true` with no findings. Go-live succeeds. At final head the real pinned domain crawl has three routes, zero issues and the correct domain origin. The full domain verifier retains only `GO_LIVE_OAUTH_UNLINKED`. Its crawl/cache/L9 proof paths execute and no other finding exists. Full human OAuth verification is not claimed complete and remains outside C8, as does the real client invite.

The TLS commit changes local tool transport only. The unchanged deployed Worker, setup/import, acceptance, label, first-boot and cron evidence at `351b6667e` is reused with its source commit stated in the report. The affected domain stage and its consumers were rerun at `7c882d1f8`.

Cleanup is complete. Fresh read-back has no fixture Worker, domain, D1, KV, R2, DNS or gate resources. Both trigger IDs return 404 and the trigger listing is empty. Repository connection deletion is recorded. The org repository deletion returns 204, its read-back 404, and the authenticated org listing has no match. The old personal c8 repository was transferred then deleted with existing authorized credentials, with zero owner-list matches. No credential scope was added. The early cleanup interruption and domain restoration are recorded in the implementation report.

**F1 and F14 are closed.** Earlier closed findings remain closed. N1 and N2 remain deferred. No required check or agent-owned criterion is unverified. No framework merge or push occurred.

Review verdict: **nits**. B completed the recorded repairs directly under the operator's instruction. Request merge after recording that completed repair through the command-owned lifecycle, without returning implementation work.


### Command-owned repair closure — 2026-10-02

B's completed initial verdict was recorded with `akrogon phase emdash-launch merge --slot B --verdict nits`, which returned `moved check.fix` because A's existing verdict was fix. At that point A's recorded findings were read for the repair audit. The latest A-F1 (strict committed acceptance including image change) is closed by r16 `acceptance.json`: all 13 steps pass, including image-change and image-revert, with warmed cache. The latest A-F2 (old personal GitHub fixture residue) is closed by r10 `repair5-github-cleanup.json` and `repair5-github-list-after.txt`: deletion/read-back and zero matches, using existing credentials. Earlier A-F1 through A-F7 are already closed in the recorded history and the final C8/C9 results above. No additional code repair is needed.

This session completed the repairs directly under the operator's instruction. The lifecycle cycle records that completed work instead of returning it to another implementation pass. Final head remains `7c882d1f8e219056a92b3c8bff18ce7e201a8ca2`; final-head checks and affected live proofs remain valid. Temporary projects, owned browser runtimes and worktree evidence symlinks were removed. `implementation/evidence/r16-live/final-temporary-cleanup.json` records all owned paths absent. The authoritative evidence files remain saved.


### Final B re-check of completed repair cycle

`akrogon phase emdash-launch check.review --slot A` returned `moved check.review`. The repair head is unchanged at `7c882d1f8e219056a92b3c8bff18ce7e201a8ca2`, so the repair diff and checks already reviewed above are reused. Both current A fixes and B's F1/F14 are closed. No defect introduced by the repair remains. Verdict: **nits**, with N1/N2 deferred as already recorded. No implementation handoff is needed.


Final lifecycle result: `akrogon phase emdash-launch merge --slot B --verdict nits` returned **`moved merge`**. Repairs, final-head verification, live C8 proof and cleanup are complete. The issue is ready for merge; this session did not merge or push the framework branch.


## Merge verification — 2026-10-02

Prior reviewed head: `7c882d1f8e219056a92b3c8bff18ce7e201a8ca2`. Rebase target and refreshed AKROGON_BASE: `946c697cadcb2d0d25328c223e337a371f1e2e67`. Rebased head: `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`.

Fetch and rebase completed without conflicts. `merge-evidence/range-diff.log` shows all 39 reviewed patches unchanged. Live C8 evidence and fixture cleanup from the reviewed implementation are reused because no launch-path patch changed. Integration checks are rerun against the advanced main branch.

- `bun run hooks:parity`: exit 0, 0.91 seconds. `merge-evidence/parity.log`.
- `bun run contracts:verify`: exit 0, 0.16 seconds. `merge-evidence/contracts.log`.
- `bun run hooks:parity && bun run contracts:verify`: exit 0, 1.06 seconds. `merge-evidence/test.log`.
- `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`: exit 0, 1.08 seconds. `merge-evidence/test_changed.log`.
- `bun run hooks:selftest`: exit 0, 86.6 seconds. `merge-evidence/selftest.log`.
The full framework merge check is still running. No push has occurred. The reusable DNS record-type Nit was recorded under the registered checkout learnings and left for the operator to commit.


Merge verification complete at `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`: every configured check and merge check passed. `bun run hooks:selftest`: 2059 pass, 0 fail. `bun run framework:verify`: exit 0, 891.11 seconds, ends `SHUTDOWN_PROOF PASS`. Command results and logs are retained in `merge-evidence/results.json` and `merge-evidence/framework.log`. Owned browser daemons were stopped successfully and test runtime cleanup is recorded in `merge-evidence/temporary-cleanup.json`. The worktree is ready for the fast-forward push.


Fast-forward push confirmed: `git push origin HEAD:main` succeeded, advancing main from `946c697cadcb2d0d25328c223e337a371f1e2e67` to `ac98d5c13991aa8455a7a42ba0e8a5a591e3b50f`. Independent `git ls-remote origin refs/heads/main` read-back matches the pushed head. All completion-owner leaf briefs were gathered before the lifecycle completion command.


Completion result: `akrogon phase emdash-launch merged --slot B` returned **`moved merged`**. It did not print `issue complete` or `epic complete`, so no broadcast was sent. The leaf is merged, with all required checks green and the remote main commit confirmed.
