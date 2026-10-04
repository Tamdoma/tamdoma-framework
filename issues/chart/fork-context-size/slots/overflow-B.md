# Overflow and oversize — B

Keep the taken ten-page delivery. Measure the exact payload before admission, split batches at their shared handoff writer, and refuse work that still cannot fit. A page limit is a delivery limit, not a token budget. The rewrite chart owns general optimization and contradictions. This round adds no trimming or alternate context loader.

## Measurements

Research: better-than-training, real calls to HEAD `89714d0ae` injector and slot renderer. Synthetic handoffs used actual worker/subroutine/library files. Temporary handoff files were deleted. No peer answer was read. Units below have IDs, unit types, spec paths and output paths. Counts are JS string length, preserving CRLF. These measure rendering, not a successful Claude invocation or worker completion. Large counts deliberately explore size growth beyond ordinary unit-count caps.

| Worker / selection | Units | Handoff | Injection | Entire slot render |
|---|---:|---:|---:|---:|
| write-batch, buying-guide repeated | 1 | 377 | 65,725 | 68,174 |
| same | 4 | 863 | 66,211 | 68,660 |
| same | 16 | 2,807 | 68,155 | 70,604 |
| same | 64 | 10,583 | 75,931 | 78,380 |
| write-batch, unit types cycled | 4 | 874 | 110,829 | 113,278 |
| same, all 16 types | 16 | 2,822 | 260,025 | 262,474 |
| same | 64 | 10,643 | 267,846 | 270,295 |
| dev-extract-batch, page repeated | 1 | 375 | 68,983 | 70,867 |
| same | 16 | 2,685 | 71,293 | 73,177 |
| same | 64 | 10,077 | 78,685 | 80,569 |
| dev-assemble-batch, page repeated | 1 | 376 | 115,577 | 118,817 |
| same | 16 | 2,686 | 117,887 | 121,127 |
| same | 64 | 10,078 | 125,279 | 128,519 |

A second workload adds tokens_path, content_files and ia_path and uses a longer absolute spec path. Mixed write-batch at 128 units rendered 308,627 characters, requiring 12 line-boundary pages. At 256 units it rendered 357,387, requiring 13. Current code returned exit 0 for both. These are not directly comparable per-unit slopes to the first table because the handoff fields differ.

For design-variant-batch, the existing 107-character brief `.claude/skills/design-create-mockup/test/variant-plan-fixtures/with-direction/briefs/variant-01-brief.md` was injected once per create unit. Whole slot renders at 1 / 4 / 16 units were 28,312 / 29,839 / 35,947. Real briefs can be much larger. `inject-context.ts:192-208` reads create briefs but skips repair and review-only units. Other workers in the first table do not inline spec file contents, so their nonexistent measurement spec paths did not supply evidence about read permissions or valid unit specs.

The largest operational handoff found under this repository's `.spec/` was 1,638 characters: `.spec/orchestrator/handoffs/2026-06-08T00-00-00Z__broadcast-pr-research-build.json`. A scan of `.spec/` and `.claude/` found 61 JSON objects declaring `$schema: handoff-v1`, including fixtures/reference packs. None was larger. This is the largest in the inspected roots, not a claim about other consumers or all files on this machine. No current large operational handoff was available to prove the oversize behavior live.

## 1. K2 — What precisely fails, and who releases the slot?

Research: operator, delivery 3a/4a and routeless 5a. Better-than-training: injector currently exits 1 for errors (`.claude/skills/_shared/scripts/inject-context.ts:18-21`), builds before printing, and slots add the canonical worker body (`:240-260`). Primary docs: [Claude Code injected command failures](https://code.claude.com/docs/en/skills#when-an-injected-command-fails) say a failed command aborts the entire invocation before the skill content reaches Claude. Shell stderr joins the command output.

**1a — Recommended:** Use the same pure builder and pager for pre-admission measurement and every page command. Reject before slot claim when the exact rendered payload cannot fit. At injection, every page call rechecks the whole current payload before writing any successful page output. Exit 2 on size/page failure. Print one short diagnostic to stderr, no successful stdout: code `CONTEXT_OVERFLOW`, worker skill, resolved route or batch selection, handoff path, measured chars, needed pages, page size and limit. A single line too long for the agreed line-boundary split gets `CONTEXT_LINE_OVERFLOW` with its length. Check all ten commands, not just page 1, because each rebuilds live files.

The orchestrator reports the failed invocation and correction needed. It must not announce worker completion or retry unchanged inputs. If prep/admission fails, no fork should start and no slot should remain claimed. Do not print the full handoff or context in the error.

**1b:** Detect only in page 1 and rely on SubagentStop for cleanup. Fewer admission checks, but a later live rebuild can grow and a render abort can happen before any worker exists. Reject this option.

There is already an abort completion path. `pretool-skill.ts:299-307` claims before returning allow. Its enforcement block/catch releases (`:325-350`). `.claude/settings.json:185-193` registers Skill PostToolUseFailure. That handler completes dispatches with no agent (`posttool-failure-skill.ts:58-81`), and completion releases slot occupancy (`posttool/skill-completion.ts:311-323`). Bound agents remain owned by SubagentStop. Preserve this mechanism rather than adding an injector-owned release keyed only by slot name.

Primary docs: [PostToolUseFailure](https://code.claude.com/docs/en/hooks#posttoolusefailure) distinguishes execution failures from pre-execution denials. The actual injection-abort event path and slot release need a real installed-host proof. Existing hook registration alone does not prove which event this host emits.

## 2. K3 — Where and how are batches bounded?

Research: better-than-training, measurements above. Composition has two levels. Phase prep makes assignments, for example `.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md:66-87`. Shared create dispatch validates those partitions, filters completed outputs and constructs items (`.claude/skills/_shared/scripts/batch-lane.ts:250-284`). Repair composition chunks by group and unit count (`:361-380`). Both emit through `emitHandoffs`, which constructs the complete envelope and stages files before publishing (`:162-204`). This is the common size boundary.

**2a — Recommended:** Add size partitioning before publication in that shared path for create and repair. Use the exact final handoff and exact slot renderer, including worker body, argument substitution, docs, inline briefs, ordered unique subroutines and libraries. Extract a callable pure builder rather than reimplementing an estimate. The current context builder chooses unique unit/repair targets (`inject-context.ts:127-148`), libraries (`:168-179`) and briefs (`:192-208`), so count alone is not a sound estimate.

Propose a prep target of **252,000 characters**, reserving one nominal 28,000-character page below the hard maximum. Also require the real pager to return at most ten pages. Keep existing unit-count caps, group boundaries and collision checks. Traverse each existing batch in its stable item order, take the largest fitting prefix, then continue with the remainder. Do not merge separate original batches just to fill space. Assign stable distinct child batch IDs and update assignment/repair sidecars so the published partitions and handoffs agree. Measure again with final IDs, paths and serialized envelope. Preserve exact coverage and unique membership (`batch-lane.ts:91-140`). Stage the entire result before publishing.

If one unit exceeds the prep target but fits the hard pager limit, allow it alone with a clear near-limit warning. If it cannot fit ten pages, fail prep before publishing any new handoffs. Name the unit, selected targets and actual size. Its work must be decomposed through an explicit unit/phase contract. Do not split a single unit's repair items automatically or silently omit required context.

**2b:** Retain unit-count partitioning and reject oversize only at skill start. It satisfies loud failure but violates the taken requirement that prep split batches before dispatch. The mixed write measurements show why it fails.

The one-page reserve is a proposed operational margin, not a proven host guarantee. Mixed 16-type writing is already 262,474 rendered characters, so this target deliberately divides that work. Margin should not become a reason to shrink necessary rules. Recheck ordinary routes against the agreed near-limit commit threshold as well.

## 3. K10 — Where does a large handoff go?

Research: better-than-training, largest operational handoff measured at 1,638. The raw trimmed handoff is prepended to all other sections (`inject-context.ts:235-237`). Primary docs: [dynamic context injection](https://code.claude.com/docs/en/skills#inject-dynamic-context) describes command results replacing placeholders before the model receives the skill.

**3a — Recommended:** Treat handoff text as the first part of the same paginated payload. A handoff larger than one page spans initial pages, followed immediately by principles and the remaining sections. Individual pages need not be independently parseable JSON. Joined pages must reproduce the original context with no added marker inside it. Keep the canonical JSON file intact. If the whole payload exceeds capacity, refuse admission/injection under Q1. A handoff alone beyond the limit necessarily fails, and a smaller handoff can still leave too little capacity for required rules.

**3b:** Require the whole handoff to fit page 1. Simpler page inspection but introduces an unnecessary 28,000-character handoff limit and does not solve total capacity.

Line-boundary paging also needs an explicit long-line rule. A minified JSON handoff or one large objective string may contain a line longer than 28,000 even though the whole payload is under 280,000. Under the taken line-boundary lock, reject such a line with a specific producer correction. Pretty-printing helps minified JSON, but cannot break a string value without changing it. Do not silently escape this by byte slicing or a new reference-file fallback. If large objective/spec text must move to a file, its schema, preload and read-authority contract must first say how the worker receives the same required information.

## 4. K9 — What replaces the dead recovery rule?

Research: better-than-training, `.claude/workflow/skill-shape-contract.md:79` asks workers missing a marker to rerun the injector. The builder emits section headings, not that marker (`inject-context.ts:156-160,235-237`). A rerun cannot repair a host delivery ceiling, and the worker is not supposed to receive an incomplete prompt.

**4a — Recommended:** Delete the marker-based self-recovery sentence and replace the delivery paragraph with the actual ten-page, ordering and loud-abort contract. Workers execute only after successful complete delivery. Overflow is corrected by the controller at prep/admission, not by a worker rerunning the full injector. Keep the contract in this existing home and reference the selected mechanism instead of adding another loading procedure.

**4b:** Emit the old marker and keep self-recovery. A marker proves neither completeness nor page ordering. It also recreates the same oversized command and an extra worker step. Reject this option.

## Pitfalls and remaining material

- **R1:** 10 × 28,000 is an upper bound. Cutting at the last newline can waste space, so total length under 280,000 does not prove ten pages suffice. Measure with the actual pager. A line longer than a page must fail rather than loop or drop content.
- **R2:** Slot output includes the worker body. Ordinary injection does not. Preflight must measure the payload emitted by that invocation, not add every SKILL.md body indiscriminately. `inject-context.ts:251-260` establishes the slot difference.
- **R3:** Live rebuilds can differ after prep or between pages. Rechecking every call detects growth, not all changes in content. The taken no-snapshot decision stands. The separate delivered-prompt proof must catch reordered, missing, duplicated or inconsistent content.
- **R4:** Page sizing does not prove the effective host inline ceiling or total model capacity. Keep the live delivery fork's checks. Do not reopen the taken delivery choice with a bundle or settings workaround.
- **R5:** Abort cleanup needs real host evidence for an unlaunched worker and a slot that can immediately be reused. Existing failure hooks are the implementation home. Any host event gap must be resolved before declaring acceptance.
- **R6:** The commit near-limit threshold and the singleton prep-target exception must be stated together. Otherwise ordinary routes or valid singleton work can pass one boundary and fail another without a clear correction.
- **R7:** Size partitioning must cover repair handoffs and design inline briefs, not just page counts. New IDs/paths must preserve manifest coverage, collision safety and retry behavior. Hand-authored handoffs still need admission sizing even if they bypass batch-lane prep.

Locks touched: delivery 3a/4a and page ordering, routeless validation before fork, batch-concurrency occupancy, shared completion ownership, and skill-owned loading. Content optimization, modern-model rewrite targets and contradiction repair stay in `skill-model-rewrite`, as instructed by the operator. Component-build ownership remains its separate open fork. No extra rewrite work is proposed here.

## Challenge check

Prove one heavy ordinary route and one slot just below and above the actual pager capacity. Prove a handoff spanning multiple pages, an overlong JSON string, and a single unit over capacity. Prove create and repair splitting preserves all unit membership, IDs, paths and ordering. Prove a failing page starts no worker, reports a short useful error and leaves the slot reusable. Prove successful delivered pages joined in order equal one fresh exact build, including the late subroutine required for the task. These are acceptance proposals. The measurements above prove current payload sizes only.
