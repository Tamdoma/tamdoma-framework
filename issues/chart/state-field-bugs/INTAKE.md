# Intake: state-field-bugs

## Scope

Point defects where one field or record is read for a meaning its writer did not give it, or charged twice: network-plan anchors, satellite finalize outcomes, page-assembly batching, completion-hook manifest guess, absolute handoff paths.

Grouped by A (door t1xr) by root mechanism from the 44 seeds pulled 2026-11-17, after the session's systems pass (issues/chart/state-field-bugs/slots/systems-*.md). Destination: registered repo framework.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#631 (mirrored seed issues/seeds/631-network-plan-halts-anchor-mix.md)
- GitHub: Tamdoma/tamdoma-framework#634 (mirrored seed issues/seeds/634-write-satellite-content-finalize-re.md)
- GitHub: Tamdoma/tamdoma-framework#649 (mirrored seed issues/seeds/649-page-assembly-prep-compute-batch.md)
- GitHub: Tamdoma/tamdoma-framework#652 (mirrored seed issues/seeds/652-completion-hook-writes-unit-outcomes.md)
- GitHub: Tamdoma/tamdoma-framework#673 (mirrored seed issues/seeds/673-resolverepopath-joins-absolute-handoff.md)
- Operator: door session 2026-11-17, four messages in terminal t1xr

## Source: Tamdoma/tamdoma-framework#631

# network-plan halts ANCHOR_MIX_UNPLACEABLE on an update cycle for one rank site: assignSiteAnchors charges peers' recorded anchors twice (deficit already subtracts usedSoFar, then poolLeft subtracts peer rank/footer capacity again)

Source: Tamdoma/tamdoma-framework#631
URL: https://github.com/Tamdoma/tamdoma-framework/issues/631

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

On a live network with an open update cycle that touches one rank site, `network-plan.ts --preview` halts:

```
HALT: ANCHOR_MIX_UNPLACEABLE: {"needed":{"branded":1},"available":{"rank":1,"footer":0,"home":0},"reason":"rank sites need branded"}
```

The halt says one branded anchor is needed and one rank site is available to take it, and it still refuses.

Network new-beauty-st-johns-fl-2026-11 has 15 sites, all live. The cycle came from `run-drip-cadence.ts --apply` with a single `dilutor_refreshes` idea on site-8, the workaround for #624. Site-8 is a rank site. Its recorded link plan is branded.

Numbers:
- `anchor_distribution` is branded 0.6316, partial_match 0.2632, naked 0.1052, exact_match 0. Over 15 sites, largest remainder gives desired branded 9, partial 4, naked 2.
- The 14 peers' recorded `anchor_summary` totals branded 8, partial 4, naked 2. So `deficit('branded')` = 1 and the other deficits are 0.
- Peer placements are rank 3, footer 3, home 8.
- `poolLeft = max(0, 1 + 0 - 3 - 3) = 0`, so `brandedLeft = 0` and the rank check halts.

## Location

`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`, `assignSiteAnchors` (around lines 525-580), called from `runPlan` (around line 1466) with `usedByPeers` built from the peers' recorded `anchor_summary`. This is the first phase on re-entry into satellite-network-v2 for an update cycle.

## Reproduction

1. Live network where every site holds a recorded 0.2.0 link plan and the peers already use all but one branded anchor of the desired mix.
2. Open an update cycle containing only a rank site.
3. Run `bun .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts --config <config> --control-root <control_root> --artifact-root <artifact_root> --preview`.

It fails every time on these inputs.

## Expected behavior

The affected rank site gets the remaining branded anchor, which matches its recorded plan, and the plan proceeds.

## Urgency

Every update cycle on a live network whose affected sites are rank or footer sites can halt here when peers have spent their share. Together with #624 this leaves no path to replace one dilutor on a live rank site. No workaround is known. The network is stuck before its redeploy with the cycle open.

## Suspected cause

Agent view: peers' spending is charged twice. `deficit(type)` already subtracts `usedSoFar`, which is the peers' recorded anchors. Then `poolLeft` subtracts `peerCapacity.rank + peerCapacity.footer`, and `brandedLeft` subtracts `peerCapacity.rank`, as if the peers still had to draw from the remaining deficit. That second subtraction looks right on a fresh plan, where `usedSoFar` is zero and the peer capacity reserves future draws. On an update run, the peers' draws are already in `usedSoFar`. The comment above the function ("peers' recorded anchor_summary already spent part of the deficit, charged against their placement capacity") describes both charges.

Files read: `network-plan.ts` (`assignSiteAnchors`, the `runPlan` call site), the network's `satellite-network-config.json` `anchor_distribution`, and the 15 `04-content/link-plan.json` `anchor_summary` and `site_placement` values. These are the release copies installed in the consumer, not the framework source.

Not inspected: whether `planSitePlacements` on an update run can move peers between placements, and the test fixtures for update-run anchor allocation.

Related reports: #624 (no targeted dilutor repair on a live network; this cycle was the workaround and halts here). Searched Tamdoma/tamdoma-framework, all states, limit 10, for "ANCHOR_MIX_UNPLACEABLE", "assignSiteAnchors", "anchor update cycle" and "anchor peers rank branded". None cover it.

## Source: Tamdoma/tamdoma-framework#634

# write-satellite-content finalize re-assembles unstamped batch pages and its own batch-lane sync then flips those units from complete to pending; finalize exits 0 and the phase advances with a part-pending manifest

Source: Tamdoma/tamdoma-framework#634
URL: https://github.com/Tamdoma/tamdoma-framework/issues/634

Origin repo: MDConsultingNY/dream-spine-and-wellness

Unverified intake.

## Observation

On a satellite-network-v2 network (`dream-spine-aurora-co-2026-11`, release 2981c64), `content-writing` closed through `advance-phase.ts --from content-writing --manifest seo/satellite-network/dream-spine-aurora-co-2026-11/_content-manifest.yaml` with all 147 units complete. All 20 batch logs were `DONE` and `coverage: complete`, and the hook reported each one as passed.

`content-finalize` then ran `finalize-network.ts`. Eight units had evidence files with no `generation` stamp, so finalize re-ran `assemble-page` on each of them, and every one returned `ASSEMBLY_OK`:
- site-2: arthritis-of-the-knee, common-knee-injuries, when-knee-pain-needs-a-doctor, contact (batch r1-b4)
- site-4: denver-metropolitan-area, about, contact, what-is-mechanical-back-pain-and-how-best-to-treat-it (batch r1-b9)

The `batch-lane.ts sync` that finalize runs afterwards changed those 8 units to `status: pending`, which left the manifest at 139 complete and 8 pending. Finalize still exited 0, its log reads `result: DONE`, `coverage: complete`, and the phase advanced to `content-review`.

The page and evidence files of the 8 units were rewritten at the same moment the manifest was updated.

## Location

- `.claude/skills/write-satellite-content/scripts/finalize-network.ts`: the unstamped-evidence assembly block (~lines 383-420) and the `batchLaneMain(['sync', manifestPath])` call (~line 475).
- `.claude/skills/_shared/scripts/unit-outcomes.ts`: `unitStatus` (line 733) and `revisionsMatch` (line 633).
- Workflow: satellite-network-v2, content-writing to content-finalize.

## Reproduction

1. Run a content-writing batch whose writer reports `DONE` while leaving page evidence without a `generation` stamp. The r1-b4 writer said it edited evidence after assembly to add anchor judgments for internal links.
2. Close content-writing with `advance-phase --manifest`.
3. Run content-finalize.

Frequency: 2 of 20 batches on this network. Other networks were not checked.

## Expected behavior

A unit that finalize has itself assembled successfully stays `complete`. Alternatively, a batch whose page units lack a generation stamp cannot be recorded as complete, so the mismatch never reaches finalize. In either case, finalize must not exit `DONE` with units it has just made pending.

## Urgency

Medium. The content itself is assembled and valid. The manifest now under-reports completion, though, and the phase advanced past the mismatch, so later phases or a re-close through `advance-phase --manifest` may refuse or re-dispatch these units. Workaround: Not provided. The operator continued to content-review, relying on the review and verify steps to re-check every page.

## Suspected cause

Main condition: a `complete` outcome record stays current only while every file in `artifact_revision` hashes to its recorded value (`revisionsMatch`, `unit-outcomes.ts:633-648`, called at lines 706-708). The record covers the page and evidence files. Finalize's recovery assembly for unstamped evidence (`finalize-network.ts` ~383-420) rewrites those files without recording a fresh outcome. The `batch-lane.ts sync` it runs afterwards then re-reads `unitStatus` (`unit-outcomes.ts:733`), which returns `pending` for any record whose `current` flag is not true.

Contributing condition: the batch lane accepted, and `advance-phase` closed, units whose evidence carried no generation stamp. A batch writer can therefore end with assemble-page output that it later overwrote by hand.

Whose view: agent and reporter.

Files read:
- `finalize-network.ts` (lines 380-421, 475-480)
- `_shared/scripts/batch-lane.ts` (sync, lines 886-940)
- `_shared/scripts/unit-outcomes.ts` (lines 633-648, 680-740)

All of these are copies installed by framework update in the consumer, not the destination source.

Not inspected:
- How `advance-phase` judged the 8 units complete while they were unstamped.
- `assemble-page.ts` stamp writing.
- The r1-b4 and r1-b9 outcome-store records themselves.

Would disprove: outcome records for those 8 units whose `artifact_revision` excludes the page and evidence paths.

Related reports:
- Tamdoma/tamdoma-framework#519, closed: evidence drafts accepted with stock rationales, a different defect in the same evidence path.
- #516, closed: a full prep run makes unit outcomes stale, the same staleness mechanism triggered by a different step.
- #439, closed: repair units never read as current because of an input_revision path mismatch.

Searched Tamdoma/tamdoma-framework, all states, with: "finalize pending", "generation stamp", "finalize-network assemble", "EVIDENCE_UNCOMMITTED", "manifest pending finalize", "revisions_current" (limits 5-10). I also checked my own reports from the last 2 days (#618-#633). None covers this failure.

## Source: Tamdoma/tamdoma-framework#649

# page-assembly-prep compute-batch-assignments cannot batch template-family pages: page-assembly wants one dynamic route per family, batch-lane refuses units sharing a path, and one unit per family exceeds the size limit

Source: Tamdoma/tamdoma-framework#649
URL: https://github.com/Tamdoma/tamdoma-framework/issues/649

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On an ecommerce site with 194 pages (7 custom, 5 secondary, and 182 template-family members: 150 product, 26 category, 6 collection), `dev-build-astro` route `page-assembly-prep` stops at `prep/compute-batch-assignments` without writing the page-assembly manifest or `_batch-assignments.yaml`. Two contracts conflict:

- `phases/page-assembly` (Page File Strategy Gate) says each resolved member of a named template family renders through one dynamic route, `src/pages/<collection>/[...slug].astro` with `getStaticPaths`, and records one binding per emitted entry.
- `batch-lane.ts` `validatePartition` refuses two units with the same `path` (`output_path collision`). So 150 product units cannot all name the one dynamic route file.
- One unit per family does not fit either. The product family's `schema_facts`, attached per unit by Step 4.2 (`schema_unit_ids`), would be about 490 KB in one unit, which `fit` refuses as `unit-over-limit`.

The only shape the batch lane accepts today is one page file per member (`src/pages/proizvodi/<slug>.astro`), which breaks the dynamic-route rule and gives 182 near-identical page files. A shop would then need a new file for every product added.

## Location

- `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md` (Steps 2.2, 4.2, 4.5, 4.6)
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:140`, `:240`, `:256`
- `.claude/skills/_shared/scripts/batch-lane.ts:98`, `:138` (`validatePartition`, `output_path collision`)
- Consumer log: `.spec/workspaces/website/logs/development/dev-build-astro/2026-11-17-korvat-development-page-assembly-prep-r2.md` (compute-batch-assignments section)

## Reproduction

Run `page-assembly-prep` on an ecommerce project whose family membership resolves template families with many members, with `schema_recommendations_path` bound. Deterministic.

## Expected behavior

Not provided by the reporter beyond: template-family members should be assembled through the one dynamic route per family that page-assembly prescribes, with the batch lane and schema facts accepting that shape.

## Urgency

Blocks page assembly (`development-page-assembly`, dev-assemble-batch) on ecommerce sites. Workaround planned on the consumer: build the three dynamic routes in an operator-approved side walk and batch only the custom and secondary pages, with repairs for family pages routed manually.

## Suspected cause

Agent view. The unit `path` contract in the batch lane assumes one page file per unit. The page-assembly contract for template families assumes one file per family. Schema facts are attached per unit row instead of being referenced from a per-route data file, so a family-sized unit exceeds the size limit.
Files read: the consumer r2 log, `compute-batch-assignments.md`, `page-assembly.md:140-148, 240-256`, `batch-lane.ts:98, 138`. These are installed copies in the consumer repo, not the destination source.
Not inspected: whether `dev-assemble-batch` has a family-route mode, and the render-verify unit derivation for family pages (`verify/render-coverage.md:63` mentions `templates/<family>.json`).
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: "dynamic route batch", "output_path collision", "page-assembly template family" (limit 6 each). See also #643 to #648 from the same site.

## Source: Tamdoma/tamdoma-framework#652

# Completion hook writes unit-outcomes.json and unit-outcomes.json.lock into the crawl evidence folder after seo-analysis, because spider-findings-ingest's manifest_path input (the crawl manifest) is read as a batch unit manifest

Source: Tamdoma/tamdoma-framework#652
URL: https://github.com/Tamdoma/tamdoma-framework/issues/652

Origin repo: MDConsultingNY/glow-by-elena-reitman-md

Unverified intake.

## Observation

After the `seo-analysis` phase of `seo/technical-seo-audit` passed on release `cdaafb3cab4e60e5fc8a8ced5746d9c368924b52`, the crawl evidence folder `seo/glowbyelenareitmanmd-com/crawls/2026-11-17T11-33-56Z-73a03330/` held two files no step declared: `unit-outcomes.json` and an empty `unit-outcomes.json.lock`. The store records a request with no units:

```json
{"schema_version":1,"requests":{"sha256:921c36ac…":{"phase":"seo-analysis","manifest_path":"seo/glowbyelenareitmanmd-com/crawls/2026-11-17T11-33-56Z-73a03330/manifest.json","units":{}}}}
```

The phase step commit did not stage them, so both stay in the committed `seo/` artifact tree as untracked files after the blueprint completes. The `.gitignore` block ignores only a file named exactly `.lock`.

## Location

`.claude/hooks/posttool/skill-completion.ts:277`, `.claude/skills/_shared/scripts/unit-outcomes.ts` (`withOutcomeLock`, line ~653), `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` (required input `manifest_path`), blueprint `seo/technical-seo-audit` phase `seo-analysis`.

## Reproduction

1. Run `seo/technical-seo-audit` through `seo-analysis`. The analysis handoff carries `inputs.manifest_path` = the crawl's `manifest.json`, which `spider-findings-ingest` requires.
2. After completion, run `git status` and see `unit-outcomes.json` and `unit-outcomes.json.lock` untracked in the crawl folder.

Frequency: every analysis run, per the code path below.

## Expected behavior

Not provided.

## Urgency

Low to moderate. Every technical SEO audit leaves stray framework bookkeeping in the client's committed evidence folder and a dirty tree. The same files already broke a different skill's run-root check (#230). Workaround: delete or leave the files out of commits by hand.

## Suspected cause

`skill-completion.ts:277` runs `evaluateAttempt` for any handoff skill whose `inputs.manifest_path` is a string. `unit-outcomes.ts` then opens `<dirname(manifest_path)>/unit-outcomes.json.lock` and writes the store beside it. `verification-gates.ts:99` and `:190` read the same key the same way. The framework uses `manifest_path` as the batch-unit manifest key (`parallel.md:106` warns "Add no `manifest_path`, because it would make the completion hook evaluate outcomes"), while `spider-findings-ingest` requires an input of the same name meaning the Screaming Frog crawl manifest. The shared key name lets a skill-level input trigger unit bookkeeping in the artifact folder. Any other skill that names a non-batch input `manifest_path` would do the same.
Whose view: agent.
Files read: `.claude/hooks/posttool/skill-completion.ts:270-285`, `.claude/hooks/infrastructure/verification-gates.ts:92-110,185-200`, `.claude/skills/_shared/scripts/unit-outcomes.ts:645-670`, `spider-findings-ingest.md` frontmatter, `.claude/workflow/orchestrator/parallel.md:106`. The key name and the line 277 check are unchanged on `tamdomasource/main` 11a141f1d.
Not inspected: other skills declaring a non-batch `manifest_path` input; whether the empty-units request affects later outcome reads.
Related reports: Tamdoma/tamdoma-framework#230 (same two files in a backlink run folder, fixed at that skill's run-root check, not at the key collision). Searched Tamdoma/tamdoma-framework, all states, limit 6: "manifest_path unit-outcomes", "evaluateAttempt manifest_path", "spider-findings-ingest manifest", "unit-outcomes.json crawl".

## Source: Tamdoma/tamdoma-framework#673

# resolveRepoPath joins absolute handoff_path to the repo root, so records silently drop from attribution scans

Source: Tamdoma/tamdoma-framework#673
URL: https://github.com/Tamdoma/tamdoma-framework/issues/673

Origin repo: Tamdoma/tamdoma-framework
Lesson history: learnings/history/2026-10-29-seeded-handoff-path-must-be-repo-relative.md

Unverified intake.

## Observation

`.claude/hooks/infrastructure/handoff.ts:38-39` joins every `/`-prefixed handoff_path to the repo root, and `parseHandoffFile` (:65-72) returns null. A hook-state record with an absolute handoff_path drops out of attribution scans and shows up only as an unrelated advanceChecked manifest refusal (phase-leave-retention seam test).

Found by a /learn-issues pass on 2026-11-17, which sorted this lesson (framework learnings/LESSONS.md line 263 at HEAD 5de547004a) as Checkable: the mechanism is still reachable and not stopped.

## Location

`.claude/hooks/infrastructure/handoff.ts`

## Reproduction

Not provided beyond the paths above.

## Expected behavior

Not provided.

## Urgency

Not provided. The lesson has recorded at least one case.

## Suspected cause

Agent view, from the lesson's history file and the current code cited above. Files read by the sorting agent; spot-checked by the filer only where noted.
Not inspected: other call sites beyond those named.
Related reports: none found (keyword search on Tamdoma/tamdoma-framework, all states, limit 5).

## Source: operator door session 2026-11-17

Message 1 (/chart-issues arguments, 2026-11-17 door t1xr):

There are 44 issues that I just pulled. Look into them, consolidate them into their own categories, and then chart them out. Use the following consultants: Slot B should be Pi with GPT 6.2 Astra from OpenAI on high effort. Slot C should be agy with Gemini 4 Carbon on high. Slot D should be Claude Fable 5.2 medium effort and slot E should be Pi with default model (Muse Wonder Full 1.0 high). Full autopilot mode.Even the signposts.

Message 2 (2026-11-17, mid-turn):

When you're done with each chart, nudge the w-framework tab agent so it can start akrogon next.

Message 3 (2026-11-17, mid-turn):

"Standing grant until morning: when a leaf's review asks for more paid recordings, raise its bound up to double the current one, once per leaf.

Message 4 (2026-11-17, after interrupting the signposts wait):

Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems.

## Agent findings

All five seeds reproduce at head 84fd038548 (slots/state-field-fixes-merged.md). #673's seam fixture was fixed by 1589502e9b, but the resolver defect remains. #649 at head prescribes a root rest route per template family (2b7a07b744). Maps: slots/map-{A,B,C,D,E}.md. Systems pass: slots/systems-{A,B,C,D,E}.md.
