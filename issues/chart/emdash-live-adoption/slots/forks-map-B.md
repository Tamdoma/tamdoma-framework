# EmDash live adoption: blind map B

Baseline: `origin/main` is `77cde526ff779a551712919dad054e7494c6cece`. Read-only source review. No provider calls or disposable probes run. No env files, runtime orchestrator files, or A's map read. Provider behavior below remains unproved where stated.

Path abbreviations used with line numbers:

| Reference | Repository path |
| --- | --- |
| L | `.claude/skills/dev-build-emdash/scripts/launch-core.ts` |
| D | `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` |
| C | `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` |
| G | `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` |
| V | `.claude/skills/dev-build-emdash/scripts/verify-go-live.ts` |
| W | `.claude/skills/dev-build-emdash/scripts/write-profile.ts` |

## Decisions recommended

- **D1. Use a separate candidate, with separate deployment identity and source isolation.** Keep production static through conversion and candidate acceptance. Retain the old Worker through a recorded rollback deadline. A different Worker name alone is insufficient: prep preserves build IDs, and launch modifies those triggers and pushes the branch (D:490, D:2703, D:2824, D:2851). This is a proposed adoption exception to the existing pre-live flow, not a second permanent production stack.
- **D2. Use a dedicated adoption blueprint that calls existing skill routes.** Keep the ordinary extension attach boundary. Do not add a general late-extension mechanism. Mini-blueprint can already name arbitrary skills and routes, contrary to the intake's base-phase restriction (`admin-design-mini-blueprint/SKILL.md:64`, `:125`). It could express this walk today, but does not supply the missing deployment contracts.
- **D3. Transfer the local config-write/refusal work separately.** The cutover and rollback leaves need real provider proof and the held launch work. Delaying the premature preflight write does not: the write is local (L:232), conversion reads account and canonical host without requiring EmDash runtime (W:262), and launch prep already explicitly requests EmDash (L:599). Coordinate its launch-core edits with the transferred launch-inputs leaf.

## Stock and flow

| Finding | Stock and current writer | What changes before proof |
| --- | --- | --- |
| **F1** | Deployment runtime/review: preflight writes `runtime: emdash` and existing review mode `off` (L:232-239). `runBringUp` selects the runtime branch from this config (D:2938-2945). | The fit check precedes the write (L:212), but conversion comes in the next extension phase (`.claude/extensions/emdash-cms/extension.yaml:7-14`). Conversion failure can therefore leave a static project classified as EmDash. Fit approval is not completed conversion. |
| **F2** | Working source: write-profile starts resetting step records and rewriting the project after fit checks (W:239-260). Launch commits converted files, then bring-up commits Wrangler config and pushes the production branch (L:637, D:2824-2842). | A candidate must not convert the original working tree or feed its changed source into an enabled static build pipeline. Static production triggers select the production branch; preview triggers select other branches (D:2984-3011). A separate branch alone does not isolate all automatic builds. |
| **F3** | Serving Worker and state resources: launch looks up the configured Worker and refuses if absent (L:400-405, L:503). Bring-up allocates resources, persists their IDs, renders the configured name and deploys (D:2787-2809). | On an in-place launch, deployment targets the live Worker before claim/import and acceptance. Acceptance is later in the manifest (`extension.yaml:15-26`). The exact behavior of its existing custom-domain attachments under `routes: []` is not proved by that configuration alone. |
| **F4** | Access: the application targets a **Worker tag**, not just a hostname (G:101-108). Gate probes use the plan's base URL with root/setup GET and setup-admin POST (G:58-60, G:210-217). | Gating the live Worker before conversion deployment risks changing public access. The observed probe target does not establish all custom-domain behavior. On the candidate, prove its workers.dev gate and independently prove the old custom domain still serves public static content. |
| **F5** | Builds: prep retains `builds`; current EmDash bring-up requires the recorded connection/production trigger, deletes the preview trigger, and rewrites SITE/BUN_VERSION (D:490, D:2699-2723, D:2843-2859). | Copying live deploy.yaml and changing its Worker name can modify the old pipeline. New candidate resource names do not make inherited trigger IDs safe. The fresh-bringup decision fixes creation, but adoption still owns selecting the correct identities. |
| **F6** | URL identity: prep sets `emdash.site_url` to workers.dev (D:450). Conversion writes canonical-host.json from config (W:270, W:440). Go-live generates domain `EMDASH_SITE_URL`, custom-domain routes and workers.dev state, commits/pushes, then sets trigger SITE and builds (D:3311-3365). | An in-place live domain can serve the pre-go-live build. The final-origin build is also a new build after candidate acceptance, so earlier acceptance does not prove its origin-dependent output. |
| **F7** | Domain ownership/DNS: confirmed go-live can delete conflicting web records, then attach by a source build or API, then create canonical redirects (D:3597-3640). | DNS mutation can precede the EmDash domain build. This ordering cannot be treated as a proved zero-downtime Worker-to-Worker move. A Workers custom-domain association is also distinct from its DNS record. |
| **F8** | Content and acceptance: the acceptance runner publishes edits and reversions (`scripts/run-acceptance.ts:150-162`, `:201-209`, `:316-333`, under dev-build-emdash). | On the old live Worker these edits become public. Candidate-only acceptance solves that part, but the domain verifier separately publishes a marker (V:558, V:625-661). See Q4 below. |

The broken loop is concrete: local runtime changes select the deployment branch, deployment changes the public serving Worker, and verification comes afterward. The corrected target is “accepted candidate owns the domain, while a known static version remains recoverable,” not “build succeeded” or “some URL returns 200.” The current write/dispatch and verification order supports that distinction (L:239, D:2942, D:2809, `extension.yaml:15-26`).

## Q1: candidate, cutover and rollback

### A1. Isolate the candidate before conversion

Record the old account/Worker tag, deployed version, domain-to-Worker associations, build trigger identities and filters, source commit, config and canonical host. Create a separate candidate working root with its own standard workspace deploy config and evidence. Keep the old config and source available through rollback. The standard shape matters: prep derives the shared registry and forms paths from config location (D:340-341, D:1555-1558), and launch puts `access-gate.json` beside the config (L:517). Two filenames in the same infrastructure directory do not isolate the gate record.

Do not copy the old production/preview trigger IDs into candidate config. Reuse a repo connection only if the provider contract and fresh-bringup implementation establish that sharing it is valid. Give candidate Worker/D1/R2/KV their own identity. Prep derives resource names from Worker name but preserves existing resource IDs (D:439-458), so copied IDs must not defeat that separation.

The smallest existing launch prerequisite is an inert candidate Worker with a tag, followed by the ordinary gate/launch/import routes. Current launch cannot create a gate for a nonexistent Worker (L:400-405). A historical placeholder deployment is recorded in `issues/chart/emdash-cms/forks/deploy-runtime.md:38`; the reusable checked-in placeholder and its proof are held launch-recovery work (`issues/chart/emdash-launch/forks/recovery.md:21-24`). Do not introduce a new unauthenticated EmDash-bootstrap path.

### A2. Stop old build writers before the first risky push

Pause/quiesce the old static pipeline **before candidate source can reach any of its selected branches**, not merely immediately before domain cutover. Launch itself pushes before completing trigger audit (D:2830-2855). Preserve enough trigger configuration to resume static operations after rollback. Candidate builds must be bound to the candidate tag/branch and gated before becoming enabled, following the launch-order decision (`issues/chart/emdash-launch/forks/launch-order.md:16`).

Current client capabilities include create/delete trigger and poll a known build; they do not expose pause/resume or listing/canceling the outstanding build queue (C:7-39, C:48-60). Deleting a trigger is an existing operation (C:299), but is not evidence that already queued jobs cannot deploy. Reuse the quiescence contract from launch-recovery rather than inventing a weaker adoption-only rule (`forks/recovery.md:21` in emdash-launch).

### A3. Launch and accept on the candidate

Reuse conversion, gated launch, first-boot, acceptance, fleet registration/drill and go-live-ready routes (`.claude/extensions/emdash-cms/extension.yaml:7-42`). Scope their inputs and artifacts to the candidate. Check the old public domain during the walk as a negative control, not just the candidate's success.

Fleet registration cannot point at an arbitrary sidecar config: it records repo_root/workspace and resolves that workspace's `infrastructure/deploy.yaml` (`.claude/skills/admin-emdash-fleet/scripts/libraries/fleet.ts:22-45`). Choose the candidate's eventual operational root up front, or explicitly own its later fleet identity update. Do not register a disposable checkout that will disappear after cutover.

### A4. Build the final origin before transferring domain ownership

Reuse the config renderer, trigger variables and pinned-commit build checks, but separate final-origin preparation from attaching an already-owned hostname. Today `attachEmdashGoLiveConfig` puts the domain into routes before pushing and building (D:3323-3356), and `runGoLive` may delete DNS before calling it (D:3600-3612). Adoption needs a ready final-origin candidate followed by the smallest proved ownership change. A literal unmodified `runGoLive` call is not yet that contract.

Existing domain operations are:

- List hostname/service associations (C:270-279).
- Attach by `PUT /workers/domains`, specifying hostname, service, environment and zone (C:548-567).
- Attach through Wrangler config, including the EmDash source-build path (D:3611-3638).

There is no explicit old-owner detach or compare-and-move operation in the client surface (C:7-39). Whether PUT replaces an existing association, refuses, or needs a detach must be proved. Prefer a direct reassignment if supported. Do not prescribe detach-then-attach and label it zero downtime before measuring the gap. Multiple hostnames also need partial-success handling; the API branch attaches them concurrently (D:3635).

### A5. Roll back ownership, not merely DNS

Current precutover evidence contains zone, hostnames and deleted DNS records (D:1299-1315). `restoreDeletedRecords` only recreates those records (D:1408-1411), is called for selected deployment failures (D:1398-1406), and does not run for the separate ReadinessHalt branch (D:3676-3680). It is not Worker-to-Worker rollback and does not restore trigger state, source, SITE, canonical redirect state or the old owner.

Adoption rollback must identify the exact old Worker/version and restore each domain association, prove old public content and canonical identity, and prevent candidate or old queued builds from undoing the result. Keep D1/R2 rather than erasing CMS edits. Record a finite rollback deadline and what happens to CMS writes after cutover. The existing deploy-runtime lock already warns that static rollback serves stale content (`issues/chart/emdash-cms/forks/deploy-runtime.md:29`). Retaining the old Worker is not content synchronization.

### A6. Amend only the necessary locks

Amend runtime-shape's pre-go-live/same-Worker rule (`issues/chart/emdash-cms/forks/runtime-shape.md:89`) to permit this already-live adoption walk. Amend deploy-runtime's existing-Worker bring-up and one-permanent-Worker rules (`forks/deploy-runtime.md:27-29`) to permit temporary old-static plus candidate-EmDash coexistence and bounded retirement. Keep one final EmDash production Worker, one import, existing runtime profiles, candidate agency acceptance, and domain callback checks. The callback checkpoint already exists (`subroutines/launch/go-live-ready.md:35`, under dev-build-emdash).

Do not amend the upload exclusion: refuse recorded `worker.uploads` before candidate conversion, without deleting its declaration to get past the guard (`issues/chart/form-uploads/forks/emdash-scope.md:55-58`).

## Q2: attach options

| Option | Cost and future behavior | Pick |
| --- | --- | --- |
| **O1. Reopen admin-select-extensions for EmDash only** | Changes a command that currently only changes selection state and explicitly cannot move phase state (`SKILL.md:13-27`, `:117-119`). Adding an extension after its completed anchor does not specify how to schedule it without replaying or moving phases. Invites per-extension late-attach exceptions and a second progression rule. | Reject. |
| **O2. Dedicated adoption blueprint using existing routes** | Makes candidate creation, acceptance, cutover, rollback readiness and retirement explicit. Reuses route implementations instead of cloning conversion/launch instructions. It must explicitly include post-go-live checks because the normal website blueprint attaches them conditionally on selected EmDash (`.claude/workspaces/website/blueprints/local-business-website.md:1195`). | Recommend. |
| **O3. Teach mini-blueprint extension phases** | The claimed inability to name those skills is already false: it accepts existing skill, route, inputs and checkpoint (`admin-design-mini-blueprint/SKILL.md:125-137`). A recipe could use that now. Teaching generic extension expansion adds ordering/attachment semantics and can drift from the extension manifest without solving domain safety. | No new generic mechanism. A one-off mini-plan remains possible once the same adoption contracts exist. |

For O2, put initialization in the blueprint's first phase, not an extra bootstrap admin skill (`meta-create-blueprint/SKILL.md:224`). Use checked blueprint entry rather than hand-editing progression state (`admin-select-blueprint/SKILL.md:78-82`). Preserve the prior live workspace's history and explicitly bind the source/candidate identities. Guidance can name the dedicated route only after it exists and is runnable.

## Further forks and misleading sensors

- **Q3. Operational identity after cutover.** Decide which root/workspace/config becomes authoritative and how candidate fleet records remain valid. This is required by the fleet resolver, not a file-naming preference (`fleet.ts:28-45`). Recommend retaining the candidate operational root through the rollback window, with the original root/config as the static recovery source. No generic multi-deploy config schema is needed merely to keep those roots separate.
- **Q4. Visible mutations in domain verification.** Candidate acceptance alone does not satisfy an absolute “no public test edits” promise: V:625-661 publishes and serves a marker after cutover. The verifier also already has a no-content-change republish/cache proof, guarded against pending drafts (V:493-523). Decide explicitly whether the adoption walk uses a non-content-changing domain purge proof plus candidate mutation evidence, or accepts visible test mutation. Do not silently skip the existing check. Cross-chart rules require fixing the sensor and reserve check retirement to the operator (`sysmap-merged.md:94`, under framework-update-clean/slots).
- **Q5. Exact routing proof and downtime target.** Current readiness accepts placeholder-backed DNS as matching the expected target (D:1352-1364), follows redirects (`libraries/domain-readiness.ts:346-391`, under dev-cf-workers-deploy/scripts), and judges terminal status 200 (`:426-436`). Old static content or an Access login can therefore be the wrong target for an adoption success claim. Require provider hostname-to-service readback plus distinguishable expected content, correct canonical/sitemap, and no unexpected auth redirect. Poll the public domain throughout forward and reverse moves. Record the observation interval and failures. A successful sample cannot prove literally zero downtime at every instant.
- **Q6. Rollback window and write policy.** Record the deadline and owner of retirement, and whether client edits are deferred until initial cutover verification finishes. Static recovery must never imply that later CMS content is present in the old Worker (`deploy-runtime.md:29`, under emdash-cms/forks). Do not add dual-write synchronization.

## Local work that can transfer now

**L1. Preflight leaves deployment config unchanged until conversion succeeds.** Remove the runtime/review mutation from preflight, retain its fit and credential-name checks/evidence, and let launch preparation perform the complete EmDash transition after the conversion boundary. W:262-274 does not consume runtime or review. The conversion route orders crawl, gates and export (`subroutines/convert.md:125-150`), and export writes the real receipt/package identity (`scripts/export.ts:267-286`, both under dev-build-emdash).

Proof: use actual producer output through the launch reader; on a failed conversion assert deploy.yaml is byte-identical, and on successful conversion assert the complete transition precedes external mutations. Existing preflight tests currently assert the early write (`test/launch-preflight.test.ts:225-279`), so change that expectation with the contract. Coordinate with launch-inputs' receipt-check move rather than creating a second receipt parser. This leaf may depend on that transferred local leaf, but not on held fresh-bringup/recovery/location proofs (`issues/chart/emdash-launch/CHART.md:7-11`). It fixes consequence 5 only, not live adoption as a whole.

**L2. Correct refusal guidance without claiming adoption works.** Keep the passed-attach refusal terminal, explain that mini-blueprint does not make in-place EmDash launch safe, and stop advising deletion of upload records. The current fit finding says “remove the recorded upload bucket or keep the static runtime until #269” (`scripts/lib/convert-fit.ts:627-630`, under dev-build-emdash), but the lock requires old upload links to survive any later conversion path (`form-uploads/forks/emdash-scope.md:57`). Keep static until the supported path exists. This is local and can be grouped with L1 if kept narrow. Do not invent a local live-site detector from `custom_domains`: those are also planned inputs before attachment (D:483, D:3637).

## Required real proofs and identities

| Proof | Identity and action | Required evidence |
| --- | --- | --- |
| **P1. Candidate launch and gate isolation** | Recorded disposable Cloudflare account, distinct old/candidate names and tags, workers.dev subdomain, account registry env names, Access app/token scope, candidate D1/R2/KV and requested D1 location, repo/branch/commit/build token. Reuse held fresh-bringup P3 and recovery P4 under a grant that covers these resources (`emdash-launch/CHART.md:42-45`). | Candidate root/setup/create-admin gated before claim, verified import before close, old custom domain stays public and unchanged. Capture actual gate and deployed-version identities, not only local launch markers (G:210, L:381-389). |
| **P2. Domain forward move** | Disposable zone and exact hostnames already attached to the old Worker, account/zone DNS and Workers-domain edit scope, both Worker identities, chosen final-origin build. | Determine attach/reassign versus detach/attach behavior through C:548's real operation or the config-deploy path actually chosen. Read back all hostname owners and candidate settings, verify TLS/public content/canonical/sitemap throughout. Show old Worker survives. |
| **P3. Build freeze and reverse move** | Same old/candidate identities plus their actual trigger IDs, repo filters and queued/running build identities. Grant covers freeze/cancel or delete/recreate operations and restoring ownership. | A failure after partial/successful cutover can restore all old associations and old content; a queued build cannot steal the domain or replace either protected version. Restore/resume only the intended pipeline. Existing DNS restoration is insufficient (D:1408). |
| **P4. Operational handoff and retirement** | Stable repo_root/workspace fleet identity, candidate Worker and state resources, old config/version, recorded deadline. | Fleet backup/drill still resolves the candidate after promotion, domain callback works, and retiring the old Worker does not remove the current site's resources. Registration currently resolves by root/workspace (`fleet.ts:22-45`); domain OAuth is explicitly checked after cutover (`subroutines/launch/go-live-checks.md:38-42`, under dev-build-emdash). |

These are proposed proof scopes, not authorization to use the named customer site in the intake. No existing grant for the launch chart is assumed to cover an additional domain or old production Worker.

## Leaf split and dependency order

- **L1/L2: local preflight transition and refusal guidance**, as above. Transferable independently of held live launch leaves, with launch-inputs edit coordination.
- **L3: adoption candidate and entry contract.** Own the dedicated blueprint, isolated candidate identity, source/build protection, and bindings into existing conversion/launch/acceptance/fleet routes. Its completed live claim depends on fresh-bringup, launch-recovery and new-D1 location support, plus launch-inputs/admin-csp. The current held scopes are explicit in `emdash-launch/CHART.md:9-11`; a fresh candidate needs new state, while recovery governs safe build quiescence.
- **L4: final-origin preparation, ownership cutover and bounded rollback.** Depends on L3. Keep forward and inverse domain changes together because they share old/new Worker identity and partial-cutover state. Reuse deploy-core render/build/attach helpers, but add the missing ownership restoration contract instead of treating its DNS rollback as sufficient (D:3301, D:1380). Prove P2/P3 with a real disposable domain before release.
- **L5: final operational handoff/retirement**, only separate if it has its own independently provable boundary. Otherwise keep it in L4. Resolve Q3/Q4/Q6 before drafting acceptance criteria, so no leaf claims safe adoption while leaving production ownership, content writes or cleanup undefined.

At each changed producer/consumer boundary, retain one real producer-to-reader good case and synthetic defect variations, as required by `issues/chart/framework-update-clean/slots/sysmap-merged.md:103-104`. Local passing tests do not substitute for P1-P4's provider effects.
