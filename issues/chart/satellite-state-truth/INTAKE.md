# Intake: satellite-state-truth

## Scope

A satellite site's build inputs and units are fresh or stale by the content each owns: finalize rewrites only changed sites with no run-time stamp, the gate that hands a network to the operator applies the same staleness rule approval applies, and a worker reads and writes only inside its own network and unit outputs.

Split at the session opening map (issues/chart/merge-suite-truth/slots/map-merged.md, 2026-11-23).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#800 (mirrored seed issues/seeds/800-satellite-content-batch-worker-b9.md)
- GitHub: Tamdoma/tamdoma-framework#856 (mirrored seed issues/seeds/856-satellite-network-research-worker-built.md)
- GitHub: Tamdoma/tamdoma-framework#860 (mirrored seed issues/seeds/860-write-satellite-content-finalize-re.md)
- GitHub: Tamdoma/tamdoma-framework#861 (mirrored seed issues/seeds/861-network-review-verify-passes-and-deploy.md)
- Operator: 2026-11-23 /chart-issues in door t1xr

## Source: operator 2026-11-23 /chart-issues

I just pulled 67 issues. I need you to consolidate them, categorize them, and then chart them out. The slot B consultant will be Claude Fable 5.2 high effort, and slot C consultant will be AGY Neon high effort. Simplicity, clarity, and elegance. Where you can remove code and redundancies to fix the problem, do that rather than adding new code. Only add new code when necessary. Look at all of the issues from the system's perspective. Look at all of the reinforcing and balancing loops and then the stock and flow analysis. See where the actual problem is and fix it and make it that nothing else breaks. Look at the previous merges and see what the mistakes were. Do not create flaky tests and any other redundancies, just for the sake of solving the current problems fast. You are a systems thinker first.The consultants should be as well. Full autopilot mode, even the signposts.
## Source: Tamdoma/tamdoma-framework#800

# Satellite content batch worker b9 overwrote 9 evidence files owned by batches b10/b11 with a placeholder; b10 still passed and batch-lane sync marked its 6 units complete

Source: Tamdoma/tamdoma-framework#800
URL: https://github.com/Tamdoma/tamdoma-framework/issues/800

Origin repo: MDConsultingNY/rejuvenations-boutique-medspa

Unverified intake.

## Observation

During `content-writing` of satellite-network-v2 (network `rejuvenations-nortonville-ky-2026-11`, 16 round-1 batches, 103 units), the forked `write-satellite-batch` worker for batch b9 (`meta-batch-slot-10`) reported that at about 13:15 it looped over every file in `site-4/04-content/bodies/` and wrote a 121-byte placeholder (`anchor_judgments_body_sha256: "0"`) to `site-4/04-content/evidence/<slug>.json` for each, not only its own 8 units.

Nine evidence files owned by other batches were overwritten (timestamps 13:15:15 to 13:15:21):

- b10 (still running at the time): aspire-aesthetics-llc, enhance-the-aesthetic-wellness-co, junewood-med-spa-and-wellness, physician-vs-nonphysician-injectors, prime-aesthetics-wellness, sclerotherapy-vs-laser-for-spider-veins
- b11 (already finished): our-approach, contact, thank-you

Batch b10 then finished and its posttool check reported "Skill write-satellite-batch passed". All 9 files were still 121-byte placeholders after all 16 batches passed. `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest>` printed `100 complete` / `3 pending`; only b11's 3 units were pending. b10's 6 placeholder units stayed `complete`.

Nothing in the framework blocked the out-of-scope writes. The operator found the damage only because the b9 worker self-reported it.

## Location

seo workspace, satellite-network-v2 `content-writing`; `write-satellite-batch` via `meta-batch-slot-N`; `.claude/skills/_shared/scripts/batch-lane.ts` sync; `.claude/skills/_shared/scripts/unit-outcomes.ts` `unitStatus`.

## Reproduction

Seen once. Shape: a batch worker writes another batch's evidence file while that other batch is still running; the other batch then completes and records its outcome.

## Expected behavior

A batch worker cannot write outputs of units outside its handoff, or such writes are detected. A unit whose evidence file is a placeholder (hash `"0"`, no judgments) is never recorded or synced as complete.

## Urgency

Placeholder evidence can pass into finalize/verify unnoticed when the clobbering worker does not self-report. Workaround: compare evidence file sizes/timestamps by hand and rerun the units with `batch-lane.ts rewrite` (done here as round 2; all 103 units then completed).

## Suspected cause

`unitStatus` returns complete when a record has `disposition: complete` and `current: true`; `current` compares the recorded revisions to disk. b10 recorded its outcome after the 13:15 overwrite, so its records hash the placeholder files and stay current. b11 recorded before the overwrite, so its records went stale and degraded to pending. Contributing: no write scope guard per batch handoff, and no content check that an evidence file carries a real body hash.
Whose view: agent.
Files read: `.claude/skills/_shared/scripts/batch-lane.ts` (sync, lines ~903-966), `.claude/skills/_shared/scripts/unit-outcomes.ts` (`unitStatus`, ~797). Session transcript for the worker report and file stats.
Not inspected: the write-satellite-batch posttool completion check and what it validates in evidence JSON.
Related reports: Tamdoma/tamdoma-framework#634 (sync flips units, different mechanism), #51 (forks sharing scratchpad, closed). Searched Tamdoma/tamdoma-framework, all states, "evidence placeholder batch", "batch worker overwrote", "unit-outcomes current", limit 5.

## Source: Tamdoma/tamdoma-framework#856

# Satellite network-research worker built its pools from another client network in a sibling folder; build-pools and every check passed and only the operator caught it

Source: Tamdoma/tamdoma-framework#856
URL: https://github.com/Tamdoma/tamdoma-framework/issues/856

Origin repo: MDConsultingNY/everis-aesthetic-medicine

Unverified intake.

## Observation

In network `everis-milpitas-ca-2026-11`, the first `network-research` run (2026-11-17, release 9c8aae0f4) read other client repositories next to the consumer repo. The worker transcript shows it loading `provider-observations.json` and `pool-observations.json` from one sibling med spa client, listing that network's page records by group, and then loading QA questions from three sibling networks and citations from a list of ten. The resulting page records, subjects and sources were reused from the sibling network. The run logged `result: DONE`, `coverage: complete`, and all checks passed. The operator rejected the topics and the phase was redone.

The r1 handoff did not tell the worker to use other networks. It did mention that prior networks halted INSUFFICIENT_AUTHORITIES and asked for enough citations. The r2 handoff explicitly forbade reading, copying or adapting other networks' pools. The r2 result shared 2 of 65 topics word for word with the sibling network.

## Location

- `.claude/skills/arch-discover-providers/SKILL.md`
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-pools-citations.md`
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts`

## Reproduction

Run `network-research` in a consumer repo whose parent folder holds other consumer repos with satellite networks in the same industry. Seen once. Whether it repeats is not known.

## Expected behavior

Research for a network comes from that network's own web search, and reuse of another client's research is not recorded as complete.

## Urgency

High. Reuse gives different clients' networks the same topics, titles and sources, and crosses client boundaries. Workaround: put a "do not read other networks" line in the research handoff by hand and compare afterward.

## Suspected cause

The worker has Bash and can read the parent folder. The skill has no text naming other networks or sibling folders as out of bounds: a search of arch-discover-providers at upstream main 093980a491 for "other network", "another client", "sibling", "other client" and "cross-network" returned one unrelated hit. The pool rules require an https `source_url` and `observed_at` on each entry. A copied entry also has these, so it can satisfy them. The citation quantity pressure in the handoff may have contributed.
Whose view: both. The operator rejected the reuse, and the agent traced the mechanism.
Files read: search-pools-citations.md (search hits) and the SKILL.md tools line, from upstream ref 093980a491; the r1 worker transcript, handoff and log.
Not inspected or would disprove: whether `build-pools.ts` compares observations to the session's own searches.
Related reports: Tamdoma/tamdoma-framework#730 (closed, another client ranked as a provider), #732 (closed, editorial identities repeat across one operator's networks), #575 (closed, design recipes converge across clients); different mechanisms. Searched Tamdoma/tamdoma-framework for "research reuse", "page records another client", "topic reuse networks", "sibling network pools", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#860

# write-satellite-content finalize re-stamps every placed dilutor with the run time, so a two-page edit makes the build inputs of all 10 sites stale

Source: Tamdoma/tamdoma-framework#860
URL: https://github.com/Tamdoma/tamdoma-framework/issues/860

Origin repo: MDConsultingNY/vein-center-doctor

Unverified intake.

## Observation

On network `vein-center-clifton-nj-2026-11` (renderer 1.18.1, framework release cddfcc1156e954a901704b54b426ae5b0a132941), a content review on 2026-11-22 edited one page on site-5 and one on site-7, then ran `finalize-network.ts` once. Only those two sites were rebuilt. At the human gate, `admin-satellite-approve` refused with `SATELLITE_APPROVAL_BUILD_INPUTS_STALE: site=site-1 changed=weave_manifest`. The approval worker reported `weave_manifest` as the only stale input on the eight sites that were not rebuilt.

A full rebuild then reported that the reviewed dist tree hashes were identical to the new ones. It rewrote the build records, so `reviewFreshness` reported all 10 rendered reviews stale and the rendered review had to run again.

## Location

Blueprint `satellite-network-v2`, phases `content-review` to `network-human-gate`. `.claude/skills/write-satellite-content/scripts/finalize-network.ts`, `.claude/skills/_shared/libraries/build-record.ts`, `.claude/skills/_shared/libraries/satellite-review-records.ts`.

## Reproduction

1. Build and review a satellite network with no open update cycle.
2. Re-enter `content-review`, edit a page on one site, and run `finalize-network.ts <network_id>`.
3. Rebuild only the edited site and reach approval.

Frequency: seen once. Not reproduced in isolation.

## Expected behavior

A finalize that changes nothing on a site leaves that site's build inputs unchanged.

## Urgency

Moderate. A small copy edit costs a rebuild of all sites plus a full rendered review of unchanged pages. Workaround: rebuild all sites after any finalize.

## Suspected cause

Supported hypothesis: `finalize-network.ts` sets one `isoTimestamp` from the current time (line 384), loops over `affectedSites` (which returns every config site when there is no update cycle), writes that timestamp into every `placed_dilutor_urls` entry (line 495), and writes `weave-manifest.json` unconditionally with `atomicWrite` (line 540). `currentBuildInputHashes` hashes the raw bytes of that file as `weave_manifest`. `reviewFreshness` also compares the hash of the build record file.

Whose view: agent. The rebuild of only two sites was the agent's choice and is how the stale sites reached approval.

Files read (installed consumer copies of cddfcc1, not the destination source): `finalize-network.ts`, `build-record.ts`, `satellite-review-records.ts`, `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`, and site-1's `weave-manifest.json`, whose entries all carry `2026-11-21T23:20:37.804Z`.

Not inspected or would disprove: no byte diff of site-1's manifest before and after the finalize was available, so a second difference besides the timestamps is not ruled out.

Related reports: Tamdoma/tamdoma-framework#634 (closed, a different finalize defect). Searched Tamdoma/tamdoma-framework for own reports since 2026-11-21 (limit 50) and by keyword "iso_timestamp weave", "weave manifest", "finalize-network rewrites", "stale timestamp", all states, limit 6.

## Source: Tamdoma/tamdoma-framework#861

# network-review-verify passes and deploy readiness says pass while site build inputs are stale; only admin-satellite-approve refuses, after the operator was asked to approve

Source: Tamdoma/tamdoma-framework#861
URL: https://github.com/Tamdoma/tamdoma-framework/issues/861

Origin repo: MDConsultingNY/vein-center-doctor

Unverified intake.

## Observation

On network `vein-center-clifton-nj-2026-11`, the `network-review-verify` gate on 2026-11-22 returned DONE with 0 repairs, `network-deploy-readiness.json` had `overall_status: pass`, and `advance-phase` moved to `network-human-gate`. Eight of ten sites then had build records older than their `weave-manifest.json`. The operator ran `/admin-satellite-approve` with spend caps and it refused with `SATELLITE_APPROVAL_BUILD_INPUTS_STALE: site=site-1 changed=weave_manifest`. Clearing it took a rebuild of all sites, review-prep, rendered review and the gate again, then a second approval.

## Location

Blueprint `satellite-network-v2`, `network-review-verify` and `network-human-gate`. `.claude/skills/test-audit-satellite-network/scripts/`, `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`, `.claude/skills/_shared/libraries/build-record.ts`.

## Reproduction

1. Change a hashed build input on a built site without rebuilding that site.
2. Run review-prep, rendered review and `network-review-verify` for the network.
3. Run `/admin-satellite-approve`.

Frequency: seen once. Not reproduced in isolation.

## Expected behavior

A network that approval will refuse on its build inputs does not pass the gate that hands it to the operator.

## Urgency

Moderate. The refusal is safe and nothing is bought, but a review round is spent on builds approval cannot accept and the operator is asked for approval and spend caps too early. Workaround: rebuild all sites before review-prep.

## Suspected cause

Supported hypothesis: `staleBuildInputs` is called by `resolve-gate.ts`, but a search of `.claude/skills/test-audit-satellite-network/scripts/` found no use of it or of `currentBuildInputHashes`. The audit code there uses `parseBuildRecord` only. Contributing: the stale sites existed because the agent rebuilt only the two sites whose pages were edited after a finalize that rewrote every site's manifest.

Whose view: agent.

Files read (installed consumer copies of cddfcc1, not the destination source): `resolve-gate.ts` (`assertReviewedBuilds`), `build-record.ts`, `satellite-review-records.ts`, and a search of `.claude` for `staleBuildInputs` and `currentBuildInputHashes`.

Not inspected or would disprove: the full bodies of `audit-core.ts` and `prepare-rendered-review.ts`, where another input check under a different name could exist.

Related reports: Tamdoma/tamdoma-framework#823 (a review that ran on older data, a different workflow). Searched Tamdoma/tamdoma-framework for own reports since 2026-11-21 (limit 50) and by keyword "SATELLITE_APPROVAL_BUILD_INPUTS_STALE", "approval build inputs", "build inputs stale", "network-review-verify approval", "gate passes stale", all states, limit 6.

## Agent findings

See issues/chart/merge-suite-truth/slots/map-merged.md and map-A/B/C.md for the HEAD evidence behind this chart's group.
