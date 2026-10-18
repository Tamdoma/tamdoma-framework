# Slot B leaf review

Reviewed the eight drafts against the taken forks and inspected repository code. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/sp/`. Repository paths are relative to `/home/ivan/Work/infra/tamdoma/framework/`. Findings are contract changes, not implementation edits.

## replay-cases

**F1. The readiness proof uses a different launch configuration from the promised replays.**

Draft: `replay-cases/replay-cases/readiness.yaml:6`, also the identical proof in `dilutor-fit/dilutor-fit/readiness.yaml:6`, `dilutor-fit/dilutor-fit-updates/readiness.yaml:6`, `neutral-identities/neutral-identities/readiness.yaml:6`, and `hub-child-links/hub-child-links/readiness.yaml:6`.

Evidence: `.claude/workflow/scripts/run-satellite-live-replay.ts:1125` reads the research skill's model/effort and `:1152` launches without `skipPermissions: false`. `.claude/workflow/scripts/lib/session-trace.ts:167` therefore selects `--dangerously-skip-permissions`, whereas the recorded probe uses `--allowedTools Skill`. `.claude/skills/arch-discover-providers/SKILL.md:6` pins Opus/medium, whereas the probe uses Haiku/low. The probe establishes login access, but not the claimed replay launch operation.

Exact change: reference a recorded probe of the actual replay launch configuration, with its limits, or obtain that narrow probe before handoff. Keep the existing login probe as such. Apply the correction to all five live leaves. No product scope change is needed.

## page-draw-preview

agree.

## dilutor-fit

**F2. Preserve newly fitted allocations when the network later enters an update.**

Draft: `dilutor-fit/dilutor-fit/brief.md:4`, `:13`, and `dilutor-fit/dilutor-fit-updates/design.md:35`.

Evidence: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1101` redraws the original pages' links on every affected plan, before appends at `:1118` and swaps at `:1130`. The old allocator uses site-wide slices (`scripts/link-allocator.ts:185`, `:204`). Snapshot comparison rejects changed existing dilutors at `scripts/network-plan.ts:451` and `:467`.

Keeping the old update allocator after changing fresh allocation can make the first update of a newly fitted network halt with `PLAN_DRIFT`. Old update fixtures alone cannot catch that transition. The later update leaf owns only append and swap calls, leaving the original-page allocation unassigned.

Exact change: give dilutor-fit ownership of preserving the existing original-page allocations for both legacy and newly fitted networks during updates. Add a criterion covering fresh fitted plan → snapshot → update, with unchanged existing allocations except declared swaps. Keep legacy append/swap behavior until the update leaf lands. Do not require fresh fit evidence for untouched legacy pages.

**F3. Set membership does not prove that the judgment rejects off-topic citations.**

Draft: `dilutor-fit/dilutor-fit/brief.md:10` and `:15`, also `dilutor-fit/dilutor-fit-updates/brief.md:10` and `:13`.

Evidence: `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts:185` currently selects without topic judgment. `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:17` requires known-acceptable and known-unacceptable cases for a model-judged check. All proposed membership/count criteria could pass if the new judgment marks every citation eligible. A short set exercises capacity, not relevance.

Exact change: define the shared topical-fit rule and add acceptance criteria for a known suitable citation and a known off-topic citation at the configured page count. Review the recorded real judgment against those independent expectations, state its limits, and apply the same rule to update eligibility. Keep the allocation shortage criteria separately. No keyword or banned-word checker.

**F4. One done-criterion names a test.**

Draft: `dilutor-fit/dilutor-fit/brief.md:13`.

Evidence: `.claude/skills/arch-plan-satellite-network/test/appended-page-records-e2e.test.ts:256` is proof machinery for the real build/plan boundary, not the required behavior itself. The review brief explicitly prohibits criteria naming tests.

Exact change: state the unchanged append/swap behavior in the criterion and keep the test path only in the design's proof plan. Include F2's newly fitted-network transition alongside the legacy case.

## dilutor-fit-updates

F1, F2 and F3 also apply.

**F5. The named cadence caller does not execute the proposed judgment procedures.**

Draft: `dilutor-fit/dilutor-fit-updates/design.md:35` and `:45`, `brief.md:13`.

Evidence: `.claude/skills/admin-satellite-publish-cadence/SKILL.md:33` calls `run-drip-cadence.ts --apply` over Bash and explicitly forbids invoking Skill. The engine's `scripts/run-drip-cadence.ts:585` reads canned suggestions, and `:595` and `:602` otherwise use local deterministic drafts. Editing `load-approved-pools.md` or `mapping/suggest-dilutor-refresh.md` does not connect a model judgment to that execution path.

Exact change: name the actual production caller that runs the eligibility judgment, its inputs and save point before network-plan, and include that caller in this leaf's owned surfaces. Prove that the normal cadence/update entry reaches it. Field names may remain for planning, but whether and where the judgment executes cannot remain an open producer choice.

**F6. The promised bounded update capture is missing machinery.**

Draft: `dilutor-fit/dilutor-fit-updates/design.md:30`, `:32`, `:45`, and `state.yaml:6`. Related exclusion: `replay-cases/replay-cases/design.md:34`.

Evidence: `.claude/workflow/scripts/run-satellite-update-replay.ts:1675` seeds canned cadence outputs. Its first-build research objective still names only the two old finalizers (`:1272`), before fresh planning at `:1287`. The runner accepts `--from-stage`, but no stop-after option (`:2448`–`:2453`), and executes every remaining stage (`:2530`), including `live` (`:2402`). The draft's stage stopping after append is not an existing entry point. `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md:10` prohibits adding this proof orchestration inside the product leaf.

Exact change: assign the missing update capture to a prerequisite and add its dependency, or name an existing sufficient capture entry point with evidence. It must run the actual new judgment from F5, make first-build research compatible with the fresh fit requirement, consume the result in append and swap paths, and stop at a declared local boundary without entering Cloudflare. Prove the adapter with a good case and deliberate failure. Do not count the current canned cadence cycle as a real fit judgment.

## pool-parity

**F7. Candidate validation and frozen preflight integration have no consistent owner.**

Draft: `pool-parity/pool-parity/brief.md:4`, `design.md:35`, and `dilutor-fit/dilutor-fit/design.md:58`.

Evidence: `.claude/skills/arch-discover-providers/scripts/build-pools.ts:781` sends `--check` only to frozen-file validation. Candidate assembly and validation are in build mode at `:792`–`:808`, before writes at `:810`. The design excludes that mode while the brief promises candidate parity. The existing research procedure also completes without a session on preflight success and halts on invalid frozen state (`subroutines/finalize/build-pools-file.md:19`–`:21`). Once fit is required, pools frozen before a missing/interrupted fit judgment can halt before the producer gets to run.

Exact change: explicitly assign candidate draw/fit validation before freeze to pool-parity rather than exclude build mode. Assign dilutor-fit the research sequence that produces the bound eligibility before final acceptance, including a resumable pools-present/eligibility-absent state. State what a preflight certifies and how the producer is reached without treating missing required fit as success. Add candidate-failure/no-write and interrupted-finalize criteria. Keep structural group minima unchanged. This closes the ownership gap without adding another allocator.

## neutral-identities

agree on scope, synthetic-input labeling, concurrent captures and dependency. F1 applies to readiness.

## brand-override

agree.

## hub-child-links

F1 applies to readiness.

**F8. A finding for an added child must produce a repair brief with the current child set.**

Draft: `hub-child-links/hub-child-links/brief.md:12`, `design.md:33` and `:37`.

Evidence: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:384` groups update work by the ideas' own page slugs. An added article does not automatically refresh the parent's original brief. `scripts/verify-network.ts:1019` copies that old prep brief into the repair, and `:1057` refreshes only its update block. A new checker can therefore flag the missing child while handing the repair writer the old child list.

Exact change: explicitly include current-sitemap child-list reconstruction in verify's repair-brief producer, using the same derivation as prep. Extend the added-child criterion to require a mapped parent repair entry carrying the current full child list, and a repaired body that passes the check. Cover both hub kinds. The existing full replay remains a valid fresh-write capture.

Only this review file was written. Drafts and implementation files were not changed. No live model or outside proof was run during this review.
