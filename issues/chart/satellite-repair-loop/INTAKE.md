# Intake: satellite-repair-loop

## Scope

A satellite network repair and rendered-review round runs without manual edits: scoped photo-gate runs touch only their sites, peers recaptured after measurement changes need no redeploy, homepage design closes after a photo-only repair, unchanged pairs keep their variety verdict, photo anatomy is judged at a resolution that shows it, and an operator can request refresh ideas for named live pages. #914 is fixed on main (2c8ca105bf) and kept as a record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#914
- GitHub: Tamdoma/tamdoma-framework#915
- GitHub: Tamdoma/tamdoma-framework#916
- GitHub: Tamdoma/tamdoma-framework#917
- GitHub: Tamdoma/tamdoma-framework#918
- GitHub: Tamdoma/tamdoma-framework#919
- GitHub: Tamdoma/tamdoma-framework#923
- GitHub: Tamdoma/tamdoma-framework#924
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#914

# Rendered-review batch log paths carry no network id, so two networks reviewed on the same day in one project get the same log_path

Source: Tamdoma/tamdoma-framework#914
URL: https://github.com/Tamdoma/tamdoma-framework/issues/914

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

On 2026-11-24 in project MedSpa 810, network `medspa810-burlington-ma-2026-11` ran rendered review rounds r1-r4 and wrote `.spec/testing/logs/test-rendered-satellite-batch/2026-11-24-rendered-review-r1-b1.md` (and r2-r4).

Later that day network `medspa810-sudbury-ma-2026-11` ran review-prep. It emitted batch handoff `seo/satellite-network/medspa810-sudbury-ma-2026-11/08-review/handoffs/rendered-review-r1-b1.json` with the same `outputs.log_path`: `/.spec/testing/logs/test-rendered-satellite-batch/2026-11-24-rendered-review-r1-b1.md`. The first dispatch was blocked because that log already existed (Burlington's).

Workaround: the orchestrator hand-edited `log_path` in each Sudbury batch handoff (r1-r4) to `2026-11-24-rendered-review-medspa810-sudbury-ma-2026-11-rN-b1.md`. Every round needed the same manual edit. Both sets of logs now sit side by side in that log folder.

## Location

test-audit-satellite-network, review-prep route (`network-rendered-review` phase): `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` calling `.claude/skills/_shared/scripts/batch-lane.ts fit` and `create`. Framework release c0a508e251b3ebf560b1192cdd4d9c2acead81ab.

## Reproduction

1. In one project, run rendered review for network A on a given day.
2. On the same day, run review-prep for network B.
3. Network B's batch handoffs carry the same `outputs.log_path` as network A's for each round. Dispatch is blocked because the log exists.

Seen on every round (r1-r4) of the second network.

## Expected behavior

Batch log names include the network id (or the batch-lane run is otherwise network-scoped), so multi-network projects never collide.

## Urgency

Affects any project with 2 or more networks reviewed on the same day. One network's review log can block, or risk overwriting, another's. Workaround is a manual `log_path` edit in every batch handoff of every round.

## Suspected cause

Supported hypothesis: the log name is built only from the date, the id prefix, the round and the batch number, and the review-prep caller passes a shared log folder and a fixed id prefix with no network id.

- `prepare-rendered-review.ts:91` sets `const LOG_DIR = ".spec/testing/logs/test-rendered-satellite-batch"` (one project-wide folder).
- `prepare-rendered-review.ts` ~L815-850 passes `--log-dir LOG_DIR`, `--id-prefix rendered-review` and `--round` to `batch-lane.ts fit`, and the same `"rendered-review"`, `round` and `LOG_DIR` to `batch-lane.ts create`. The network id is used for the objective text but not for the id prefix or log folder.
- `.claude/skills/_shared/scripts/batch-size-fit.ts:63-64` builds `id = idPrefix + '-r' + round + '-b' + batchId` and `log = logDirRel + '/' + logBasename(id)`.
- `.claude/hooks/infrastructure/skill-registry.ts:377-379` `logBasename(id)` returns `<today YYYY-MM-DD>-<id>.md`.

So two networks on the same day and round produce the same path. The handoff paths do not collide because `handoffDir` is under each network's `08-review/handoffs/`, only the log path does.

Whose view: reporter and agent (agent confirmed the naming chain by reading the files above).

Files read: the four files above, in the consumer's vendored framework copy at release c0a508e (not the destination source; provenance from the reporter's release note). The consumer log folder listing confirms both Burlington's `2026-11-24-rendered-review-rN-b1.md` and Sudbury's hand-renamed logs.

Not inspected: the exact check in batch-lane / dispatch that blocked the existing log; whether other batch lanes (content, design, meta) that pass a fixed id prefix with a shared log folder have the same collision across networks.

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-11-23` (limit 50), "rendered-review log_path" (limit 10), "batch log collision network" (limit 10).

## Source: Tamdoma/tamdoma-framework#915

# A scoped photo-gate.ts --sites repair run rewrites photo-request.md to only the scoped sites and writes 06-images/preview and favicon.png into them

Source: Tamdoma/tamdoma-framework#915
URL: https://github.com/Tamdoma/tamdoma-framework/issues/915

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Network `medspa810-sudbury-ma-2026-11` (project MedSpa 810), 2026-11-24 and 2026-11-25, framework release `c0a508e251b3ebf560b1192cdd4d9c2acead81ab`.

Photo repair r2 ran `photo-gate.ts --network medspa810-sudbury-ma-2026-11 --sites site-5 --reply done --placements <file>` to replace one photo. Side effects:

- `seo/satellite-network/medspa810-sudbury-ma-2026-11/photo-request.md` was rewritten to list only site-5's drop folders. Before the run it listed the drop folders of all 5 sites.
- `site-5/06-images/preview/` and `site-5/06-images/favicon.png` were written. No other site carries these files.

Repair r3 (site-1 and site-2, four photos) did the same for those two sites. Each time the worker restored `photo-request.md` from git and deleted the preview folder and favicon by hand to keep other files unchanged.

## Location

- `.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, `runPhotoGate`, scoped repair runs with `--sites` and `--reply done --placements`
- Satellite-network-v2 photo repair workflow

## Reproduction

1. On a network whose `photo-request.md` lists all sites, run `bun photo-gate.ts --network <id> --sites <one site> --reply done --placements <file>`.
2. `git status`: `photo-request.md` now lists only the scoped site, and `<site>/06-images/preview/` and `<site>/06-images/favicon.png` are new.

Seen on both scoped repair runs (r2, r3).

## Expected behavior

A scoped repair run leaves the network-wide request file and the scoped sites' non-photo files as they were (or merges the request instead of replacing it), so a repair touches only the photos it replaces.

## Urgency

Every scoped photo repair needs manual git restores. It is easy to commit a truncated `photo-request.md`. Workaround: `git restore photo-request.md` and delete `06-images/preview/` and `06-images/favicon.png` in the scoped sites after each run.

## Suspected cause

Supported hypothesis: `runPhotoGate` runs its prepare half unconditionally, before it branches on `input.reply`, and scopes that prepare to the `--sites` plans.

- Main condition: `requestMessage(plans)` builds the request from the scoped `plans` only (`plans` comes from `input.site_ids ?? affectedSites(...)`), and `writeFileSync(path.join(networkRoot, "photo-request.md"), request.text)` replaces the network-wide file (around lines 523-525).
- Contributing condition: the per-site loop right after (around lines 528-575) calls `prepareSiteDist` (writes `06-images/preview`, per `site-dist.ts` `prepareSiteDist` returning `distDir: <siteRoot>/06-images/preview`) and `commitPackageFavicon({ distDir: path.join(plan.siteRoot, "06-images") })` for every package site. The `input.reply === undefined` early return comes only after this, at around line 621, so `--reply done` runs still write them.
- The file header documents this order ("write <networkRoot>/photo-request.md ... then run the frozen bundle's prepare mode ... before any placement input is consumed"), so it is designed behavior for a full first run that has no scoped-repair case.

Whose view: both (reporter named the lines, agent confirmed them by reading the code).

Files read: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (header, `requestMessage`, `runPhotoGate` through the reply branch), `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (`prepareSiteDist`). These are the vendored copy in the consumer repo from the framework update commit, not the destination source. They are assumed equal to upstream at the stated release, not checked.

Not inspected: `commitPackageFavicon` internals in `favicon-assign.ts`, whether the full-network first run committed `06-images/preview` or `favicon.png` for other sites (git shows none tracked for site-1), and the dev-render-satellite repair subroutine that issues the scoped command. If the repair subroutine is meant to call a different entry point than photo-gate.ts, the cause is in that caller instead.

Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: own reports since 2026-11-23 (limit 30), "photo-gate photo-request" (limit 10), "photo-request.md truncated" (limit 10), "photo-gate favicon preview" (limit 10). Nearby but different: Tamdoma/tamdoma-framework#480 (photo-gate SITE_PACKAGE_MISSING ordering), Tamdoma/tamdoma-framework#499 (design-prep rerun rewrites renderer-upgrade.json with a scoped list, same replace-instead-of-merge pattern in another script).

## Source: Tamdoma/tamdoma-framework#916

# photo-gate.ts --sites for a photo repair rewrites the network photo-request.md to list only the named sites, dropping every other site's entries

Source: Tamdoma/tamdoma-framework#916
URL: https://github.com/Tamdoma/tamdoma-framework/issues/916

Origin repo: MDConsultingNY/safiramd-medical-aesthetics-and-wellness-center

Unverified intake.

## Observation

During photo repairs on a fully planned 10-site network, photo-gate.ts was run for only the sites whose photos were being replaced (6 sites in repair round r5, 1 site in r6), then `--reply done --placements`. Each run rewrote `seo/satellite-network/safiramd-alpharetta-ga-2026-11/00-network/photo-request.md` to list only those sites. The other sites' entries were dropped from the file. The operator restored it from git after each run.

## Location

`.claude/skills/dev-render-satellite/scripts/photo-gate.ts`, network-photo-gate phase of satellite-network-v2 (dispatched through dev-render-satellite with a photo-gate handoff). Network `safiramd-alpharetta-ga-2026-11`, Linux.

## Reproduction

1. Run the photo gate once for every site of a network, so photo-request.md lists all sites.
2. Rewind to network-photo-gate and run `photo-gate.ts --network <id> --sites <subset>` for a photo repair.
3. photo-request.md now lists only the subset.

Seen on both subset runs (2 of 2).

## Expected behavior

A subset run leaves the other sites' entries in the network photo-request.md, or writes the subset request somewhere that does not replace the network file.

## Urgency

Low to medium. The network-level record of every site's photo request is silently truncated, and a later phase or operator reading it sees an incomplete network. Workaround: `git checkout` the file after each subset run.

## Suspected cause

`runPhotoGate` sets `targets = input.site_ids ?? affectedSites(ledger, config)` (photo-gate.ts:411), builds `plans` only from those targets, then writes `requestMessage(plans)` straight over `<networkRoot>/photo-request.md` with `writeFileSync` (photo-gate.ts:523-525). The file is network-scoped but its content is built from the subset, with no merge of the existing entries.

Whose view: agent, from reading the code.
Files read: `.claude/skills/dev-render-satellite/scripts/photo-gate.ts` (lines 405-530), `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (`affectedSites`). These are the installed framework copy in the consumer repo.
Not inspected: whether any downstream reader of photo-request.md depends on the full list. `requestMessage` body not read.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-23 (limit 40), "photo-request.md" (limit 10), "photo-gate sites" (limit 10). Nearby but different: #480, #326 (other photo-gate halts).

## Source: Tamdoma/tamdoma-framework#917

# Rendered satellite review passed 4 photos with malformed hands under photo rule 1.1.0, which fails malformed or missing digits

Source: Tamdoma/tamdoma-framework#917
URL: https://github.com/Tamdoma/tamdoma-framework/issues/917

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Network `medspa810-sudbury-ma-2026-11` (project MedSpa 810), 42 photos across 5 sites, release c0a508e251b3ebf560b1192cdd4d9c2acead81ab. Rendered review rounds r1-r4 and network-review-verify passed every photo verdict under rule 1.1.0. Four photos have malformed hands:

1. site-2 `what-a-hydrafacial-does`: glove thumb detached from the hand and placed wrong, left hand with 4 fingers (found by the operator on localhost at the human gate).
2. site-2 `medical-grade-skin-care-at-home/starting-a-retinoid-slowly`: right hand with 4 fingers (found by the operator).
3. site-2 `bbl-ipl-and-laser-rejuvenation`: seated man's hand on his knee shows a thumb plus 3 fingers (found when the orchestrator cropped every visible hand at full resolution).
4. site-1 `cheek-filler-and-midface-volume`: the lower clasped hand shows no fingers or thumb (found the same way).

The defects were only visible in full-resolution crops of the hand regions. Whole-image or page-capture views at 360/1440 px do not show digit counts reliably.

## Location

Satellite rendered review, `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` line 97 (photo verdicts, rule 1.1.0 anatomy clause: "Visible anatomy (hands, feet, digits, limbs, faces) ... a malformed, missing, extra or merged body part ... fails. Judge from the image bytes"). Carry: `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md` step 3, `.claude/skills/_shared/libraries/satellite-review-records.ts` (carry builder ~line 580).

## Reproduction

1. Place AI-generated photos with subtly wrong digit counts on satellite pages.
2. Run the rendered review and network-review-verify.

Frequency: 4 of 42 photos in this network passed four rounds.

## Expected behavior

The anatomy clause is checked at a resolution where digits can be counted (for example required full-resolution crops of each visible hand or face before a pass verdict), so defective photos fail before the human gate.

## Urgency

AI or stock photos with visibly broken anatomy ship to live sites unless the operator spots them (4/42 here). Workaround: the orchestrator crops every visible hand at full resolution by hand before the human gate. Photos were AI-generated at operator instruction, but the rule and the review gate are framework-owned.

## Suspected cause

Supported hypothesis: the rule text sets what fails but not how closely to look. `rendered-satellite-review.md` line 97 names the dist asset as the judged input and says "judge from the image bytes", but no step requires viewing the asset at full resolution or cropping hand and face regions. The rest of the subroutine works from page PNG captures at 360/390/1024/1440 (line 58), and at those sizes digit counts are not readable. The reporter states the review judges from page captures; the text does point at the asset bytes, so the gap is the missing resolution or crop requirement, not the input named.

Contributing: verdicts carry across rounds. `rendered-review-prep.md` step 3 writes `08-review/photo-carry.json` from the prior review, carrying every verdict whose `input_key` still matches (asset, page, placement, rule text and version). A photo passed once under 1.1.0 is never re-judged on unchanged bytes, so one miss in r1 holds through r4.

Whose view: reporter and agent.

Files read (installed copies in the consumer repo, not the destination source; provenance: release c0a508e): `rendered-satellite-review.md` lines 32-122, `rendered-review-prep.md` line 50, `rendered-review-verify.md` lines 41 and 69, `satellite-review-records.ts` lines 33-52 and 530-595 (grep excerpts).

Not inspected or would disprove: the review transcripts for r1-r4 (whether the reviewer opened the asset files at all and at what size), the photo gate's own checks in `dev-render-satellite`, and whether `tamdomasource/main` already adds a crop step.

Related reports: Tamdoma/tamdoma-framework#869 (closed; added the anatomy clause in rule 1.1.0 after feet and stairs defects passed; this is a recurrence with the clause present), Tamdoma/tamdoma-framework#616 (closed; verdict carry across rounds). Searched Tamdoma/tamdoma-framework, all states: "photo anatomy hands" (limit 10, none), "rendered-satellite-review photo" (limit 10), and the filing account's reports since 2026-11-23 (limit 30).

## Source: Tamdoma/tamdoma-framework#918

# Rendered-review variety check flags same_design on site pairs unchanged since the prior round, spending each site's only design repair on a reviewer flip

Source: Tamdoma/tamdoma-framework#918
URL: https://github.com/Tamdoma/tamdoma-framework/issues/918

Origin repo: MDConsultingNY/safiramd-medical-aesthetics-and-wellness-center

Unverified intake.

## Observation

On network `safiramd-alpharetta-ga-2026-11` (satellite-network-v2, Linux), the `network-variety` unit of `network-rendered-review` flagged new `same_design` pairs on site designs that had not changed since the previous round, where earlier rounds had passed those same pairs:

- r4: site-1/site-10 and site-8/site-10
- r5: site-6/site-10

Between those rounds, the only changes were photo replacements on other pages, plus each flagged site's own repair. Each flag routed a design repair through `site-N/05-design-system/design-review-request.json`. The design repair cap is 1 per site, so site-1, site-6 and site-8 spent their only repair on a reviewer verdict flip, not on a design change. Round 6 then passed with 0 `same_design` across 300 pairs.

## Location

`test-audit-satellite-network` rendered-review prep/verify, the `network-variety` unit judged by `test-rendered-satellite-batch`, `08-review/variety-findings.json`.

## Reproduction

Run `network-rendered-review` repeatedly on a 10-site network while only photos change between rounds. Observed in 2 of 6 rounds on this network.

## Expected behavior

Not provided.

## Urgency

Medium. A flip consumes a site's single design repair, so a later real variety finding on that site has no repair left. There's no workaround beyond repairing and rerunning.

## Suspected cause

Suspected (agent): the variety verdicts are judged fresh every round with no carry-forward. In `subroutines/phases/rendered-review-prep.md` step 3, site units get `08-review/photo-carry.json`, which carries every prior photo verdict whose `input_key` still matches. The `network-variety` unit's `carry_path` is `null`, so a pair whose two site packages and captures are unchanged gets re-judged by a probabilistic reviewer, and a different verdict counts as a new finding.

Contributing cause: the 1-per-site design repair cap counts these flips the same as real findings.

Files read:
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (variety parsing)
- `seo/satellite-network/safiramd-alpharetta-ga-2026-11/08-review/variety-spec.json`

Not inspected:
- `verify-rendered-review.ts` repair routing
- The per-round `variety-findings.json` history: only the latest is on disk, so the earlier rounds' rationale text wasn't compared.

Related reports:
- Tamdoma/tamdoma-framework#715 (closed, variety of photos, different defect)
- none covering

Searched Tamdoma/tamdoma-framework, all states, with these queries:
- "same_design variety" (limit 10)
- "variety review carry" (limit 10)
- own reports since 2026-11-23 (limit 40)

## Source: Tamdoma/tamdoma-framework#919

# network-homepage-design cannot close with advance-phase after a photo-only repair ("matches no admitted record"), so the walk continues only through enter-blueprint --at network-build

Source: Tamdoma/tamdoma-framework#919
URL: https://github.com/Tamdoma/tamdoma-framework/issues/919

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Release `c0a508e251b3ebf560b1192cdd4d9c2acead81ab`, blueprint `satellite-network-v2`, network `medspa810-sudbury-ma-2026-11`, 2026-11-24/25.

1. `network-review-verify` halted `PHOTO_REPAIR_REQUIRED`. The operator later also found broken hands in 4 photos.
2. The orchestrator ran `bun .claude/workflow/scripts/rewind-phase.ts --to network-photo-gate`, then ran the photo gate (`dev-render-satellite` route `photo-gate`). It closed and moved the walk to `network-homepage-design`.
3. No design work was needed: no `homepage-design-request.json`, and `design-prep.ts` emitted no handoffs. `00-network/homepage-design-prep.json` now reads `design_handoffs: []`, `network_plan_handoff: null`, `display_copy_handoffs: []`, `needs_photo_gate: []`, `blocked: []`.
4. The close refused:

```
$ bun .claude/workflow/scripts/advance-phase.ts --from network-homepage-design --manifest seo/satellite-network/medspa810-sudbury-ma-2026-11/00-network/homepage-design-manifest.yaml
advance-phase: refused: --manifest seo/satellite-network/medspa810-sudbury-ma-2026-11/00-network/homepage-design-manifest.yaml matches no admitted record's inputs.manifest_path for phase network-homepage-design
```

5. The walk continued only through `bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=medspa810-sudbury-ma-2026-11 --at network-build`, which re-enters the blueprint instead of closing the phase through its gate.

This happened on both photo repairs in this network (r2 and r3).

The manifest on disk at filing time holds one pending unit, not `units: []`: `inventory_generation: 3`, `phase_entered_at: 1795561132493` (2026-11-24T22:58:52Z), `updated: 2026-11-24T22:58:52.847Z`, `units: [site-1, status: pending]`. The last `homepage-design-log.jsonl` row is a site-1 `repair` at revision 2.

## Location

- `.claude/workflow/scripts/advance-phase.ts` `checkManifestRule` (around line 709-737)
- `.claude/skills/design-satellite-homepage/SKILL.md` Phase lane step 7
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` manifest rewrite (around line 925-965)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` phase order `network-photo-gate -> network-homepage-design -> network-build`

## Reproduction

1. On a satellite-network-v2 network with saved homepage designs, halt `network-review-verify` with `PHOTO_REPAIR_REQUIRED`.
2. `rewind-phase.ts --to network-photo-gate`, run the photo gate until it closes.
3. In `network-homepage-design`, run `design-prep.ts <network_id>`. It emits no handoffs.
4. Run `advance-phase.ts --from network-homepage-design --manifest <network_root>/00-network/homepage-design-manifest.yaml`.

Seen 2 of 2 photo repairs in this network.

## Expected behavior

A phase with no work after a rewind past it (photo-only repair) either closes through `advance-phase` with the existing passing design state, or the rewind/repair path to `network-build` does not route through homepage design.

## Urgency

Every photo-only repair needs a blueprint re-entry at `network-build` instead of a gated close. Workaround: `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at network-build`. The phase-close receipt for `network-homepage-design` is not produced through the gate on that path.

## Suspected cause

Agent view. Supported hypothesis, partly narrowing the reporter's framing:

- `checkManifestRule` requires at least one non-repair record opened after `phase_entered_at` whose `inputs.manifest_path` equals `--manifest`, unless the manifest's `units` is an empty list (`manifestUnitsEmpty`). A photo-only repair dispatches nothing in this phase, so no admitted record exists.
- The zero-unit escape did not apply because the manifest still lists `site-1` as `pending`. `design-prep.ts` rewrites the manifest only when `phase_entered_at` differs from the prior manifest's or new units appear. The on-disk manifest's `phase_entered_at` equals its `updated` time (22:58:52Z) and carries a pending site-1 left from a design repair round. Whether prep saw the same `phase_entered_at` on the post-rewind entry (and so kept the stale pending unit), or rewrote and something later restored it, is not established.
- The reporter's statement that enter-blueprint was "the only way forward" is a documented path, not an improvisation: `design-satellite-homepage` SKILL.md Phase lane step 7 says "When prep emits zero handoffs at entry, close the phase with `enter-blueprint.ts ... --at network-build`". So the design already routes zero-handoff entries around `advance-phase`. The defect is that a gated close is impossible for this case, and the manifest disagrees with prep's output (pending unit, zero handoffs).

Files read: `.claude/workflow/scripts/advance-phase.ts` (lines 508-517, 660-780), `.claude/skills/design-satellite-homepage/SKILL.md` (Phase lane), `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (lines 925-965), `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phases, lines 11, 50-66, 108-113), the network's `homepage-design-manifest.yaml`, `homepage-design-prep.json`, `homepage-design-blocked.json`, tail of `homepage-design-log.jsonl`. These are the consumer's installed framework copies at the release above, not the destination source.

Not inspected: hook state `phase_entered_at` values for each post-rewind entry, `readEffectivePhaseSnapshot`, `rewind-phase.ts`. A hook-state `phase_entered_at` on the r3 entry that differs from the manifest's `1795561132493`, with prep run after it, would disprove the stale-manifest part.

Related reports: Tamdoma/tamdoma-framework#702 (closed): same refusal text, different cause (design-prep pruned the dispatched handoffs and `blueprintPhaseRecords` skipped records whose file was gone, after a normal design run). Tamdoma/tamdoma-framework#480 (closed): photo-gate ordering relative to `network-homepage-design`, related ordering but a different failure. Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-11-23` (limit 30), "network-homepage-design advance-phase" (limit 10), "matches no admitted record" (limit 10).

## Source: Tamdoma/tamdoma-framework#923

# No operator command adds refresh ideas for operator-named pages on a live satellite network, so known-thin live pages have no supported fix path

Source: Tamdoma/tamdoma-framework#923
URL: https://github.com/Tamdoma/tamdoma-framework/issues/923

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Project MedSpa 810, networks `medspa810-burlington-ma-2026-11` and `medspa810-sudbury-ma-2026-11` (live since 2026-11-24/25), release `c0a508e251b3ebf560b1192cdd4d9c2acead81ab`.

Content review flagged 6 pages that do not deliver their title. Example: burlington `site-1/botox-side-effects` never says when a side effect becomes serious, and its brief carried one topic fact. The operator launched anyway and wanted these pages fixed after launch. No operator command adds a `refresh` idea for pages the operator names, so there is no supported way to rewrite them with new researched facts.

## Location

- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`: idea kind `refresh` (`{slug, source_body_sha256, angle, rationale}`) and `appendCycleIdeas`.
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`resolveSiteIdeas`, about lines 409-460): turns pending refresh ideas in an open cycle into rewrite units.
- `.claude/skills/admin-satellite-republish/scripts/republish.ts`: opens a cycle entry with `ideas: []`.
- `.claude/skills/write-satellite-publish-cadence` (`mapping/suggest-refresh-without-rewrite`): the only producer of refresh ideas.
- `.claude/workspaces/seo/satellite-network/runbook.md` Rework table: "Copy, body or claim defects" routes to `content-review`.

## Reproduction

1. Have a live satellite network with pages that lack topic facts for their title.
2. Look for a command that adds a `refresh` idea with an operator-written angle for named slugs.
3. `/admin-satellite-republish` opens a cycle with no ideas. Publish cadence picks pages itself. `content-review` edits within existing records and cannot add researched facts.

Frequency: every time an operator wants to fix named live pages. Seen on 6 pages across 2 networks.

## Expected behavior

Reporter: an operator command (on `/admin-satellite-republish` or a sibling) that adds refresh ideas with an operator-written angle for named pages, plus a runbook route for "page lacks facts" (citation/topic-facts refresh scoped to those pages, then prep and writing for those units).

## Urgency

6 live pages stay thin until fixed. Workaround in use: a one-off script that calls `appendCycleIdeas` directly to add the refresh ideas.

## Suspected cause

Supported hypothesis (agent and reporter): the update-cycle model and `prepare-briefs.ts` already consume `refresh` ideas, but no operator-facing producer exists. `republish.ts` writes `ideas: []` (line 99), and the only producer is the publish-cadence skill, which chooses pages itself. The runbook has no route for "page lacks facts" on a live network, only `content-review`.

Reporter suspicion partly contradicted: the reporter said cadence recency windows make freshly launched pages unselectable. `recencyForSite` in `.claude/skills/write-satellite-publish-cadence/scripts/proposal-inputs.ts` (lines 278-302) builds the refresh window only from earlier refresh ideas in `update_cycles` and `drip_history` `refresh_page_ids`, and `run-drip-cadence.ts` line 276 checks `refresh_cap_per_page_days` (30) against that. A page never suggested before is not blocked by recency. Whether cadence's page choice can be steered to operator-named pages was not inspected.

Files read: `update-cycle.ts`, `prepare-briefs.ts` (lines 405-465), `republish.ts` (grep), `runbook.md` (Rework section), `run-drip-cadence.ts` (lines 255-285), `proposal-inputs.ts` (lines 276-310), `cadence-defaults.json`. These are the consumer's installed framework copies at the stated release, not the destination source.

Not inspected: the `suggest-refresh-without-rewrite` subroutine text and cadence page-selection logic, and whether a topic-facts refresh can be scoped to named pages.

Related reports: Tamdoma/tamdoma-framework#922 (thin page facts limit what a page can say, a different defect). Tamdoma/tamdoma-framework#725 (closed, republish and drip cycle interplay, different defect). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-23 (limit 30), "refresh idea republish" (limit 10), "thin page refresh operator" (limit 10), "appendCycleIdeas" (limit 10).

## Source: Tamdoma/tamdoma-framework#924

# Rendered-review prep recaptures unchanged peer sites after a measurement-code change but opens no review units for them, so network-review-verify halts PEER_REVIEW_STALE with no route forward

Source: Tamdoma/tamdoma-framework#924
URL: https://github.com/Tamdoma/tamdoma-framework/issues/924

Origin repo: MDConsultingNY/medspa-810

Unverified intake.

## Observation

Live network `medspa810-burlington-ma-2026-11` (project MedSpa 810), 2026-11-25, release `c0a508e251b3ebf560b1192cdd4d9c2acead81ab` (framework updated the same day).

An update cycle (`republish-a32f9be7-7ef3-4320-b649-b7012d0b9533`) held sites 1-3. Sites 4-5 were peers with unchanged builds.

- review-prep (thin-r1) recaptured sites 4 and 5 because the capture `measurement_hash` changed (`cbea7aae…` -> `a67439b0…`, from the framework update). Build record, dist tree hash and site package hash all still matched.
- Prep opened units only for sites 1-3 plus network-variety.
- network-review-verify then halted:

```
HALT: PEER_REVIEW_STALE: site=site-4: peer review stale
```

  - site-4 review records capture hash `1d99001b5405`, current capture `6dee0ffaf93c`.
  - site-5: `536805add854` vs `3dcbfaf2e4bb`.
- Rewinding and rerunning prep opened 0 units (`units=0 handoffs=0`). Prep resumed the matching request fingerprint in `08-review/request.json`.

## Location

- satellite-network-v2, phases review-prep and network-review-verify
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (`peerCaptureCurrent`, unit emission)
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (peer freshness halt)
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` step 3
- `seo/satellite-network/medspa810-burlington-ma-2026-11/08-review/request.json`

## Reproduction

1. Have a live network with a scoped update cycle holding some sites, and peers whose site reviews are fresh.
2. Update the framework so `measurementIdentity()` changes.
3. Run review-prep. Peers are recaptured, but no peer units are emitted.
4. Run network-review-verify. It halts `PEER_REVIEW_STALE` on the first peer.
5. Rewind and rerun prep. It resumes the stored request and opens 0 units.

Seen once. Should happen on every scoped update after a measurement-code change.

## Expected behavior

When prep recaptures a peer whose recorded review no longer matches its capture, it opens a `review_only` unit for that peer. Or verify accepts a peer review whose build, dist and package hashes still match. Either way an unrelated measurement-code change does not dead-end a scoped update.

## Urgency

Blocks every scoped update on a live network after a framework update that changes measurement code.

Workaround: `/admin-satellite-republish` sites 4 and 5 into the cycle (no ideas) so they count as affected. Prep then opened `review_only` units for all 5 sites and verify passed. Side effect: the two unchanged sites must be redeployed.

## Suspected cause

Supported hypothesis. Prep and verify use different freshness rules for peers, and prep has no path that emits a unit for a peer.

- Main condition: in `prepare-rendered-review.ts`, `peerCaptureCurrent` returns false when `manifest.measurement_hash !== measurementIdentity()`, so the peer is recaptured and its capture manifest bytes change. But `units = planned.map(...)` covers only `affectedSites(ledger, config)`. The comment above `peers` says peers are "comparison inputs the prep captures but never emits units for".
- Contributing condition: in `verify-rendered-review.ts`, a peer whose review's `capture_manifest_hash` differs from the manifest on disk is not `fresh` and halts `PEER_REVIEW_STALE`. Nothing in that route re-reviews peers.
- Contributing condition: `requirementsFingerprint` hashes the new capture manifests and the current measurement identity, so after the recapture a rerun matches the stored request, resumes, and skips capture and unit building (`units=0`). A rewind cannot recover.

Whose view: reporter and agent (agent read the code paths above, which match the reporter's account).

Files read: `prepare-rendered-review.ts` (fingerprint, `peerCaptureCurrent`, peer capture loop, unit emission), `verify-rendered-review.ts` (peer freshness halts), `rendered-review-verify.md` step 3. These are the consumer's installed framework snapshot under `.claude/skills/`, not the destination source. Provenance to the upstream source was not verified.

Not inspected: `reviewFreshness` in the shared review-records library, `affectedSites` in `update-cycle`, and the live `site-review.json` / capture manifests. A fresh peer whose review was recaptured without a measurement change would disprove that measurement drift is the only trigger.

Related reports:
- Tamdoma/tamdoma-framework#404 (closed): same `*_REVIEW_STALE` family after recapture, but the mechanism there is P2 peer hashes after a repair round, not peer units missing after a measurement-code recapture.
- Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-11-23` (limit 30), `PEER_REVIEW_STALE` (limit 10), `peer review stale` (limit 10), `peerCaptureCurrent`, `measurement_hash peer`, `prepare-rendered-review peer` (limit 8 each). No covering report found.

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md (Taken 2b). 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).
