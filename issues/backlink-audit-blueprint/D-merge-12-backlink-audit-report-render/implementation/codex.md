# Position

I agree with the implementation direction: two flat report-renderer subroutines, two shared library contracts, citation-bound output, hard-fail citation resolution, stable client report shape, and explicit fixture coverage. The implementation plan is close, but I would not mark it execution-ready without tightening the dependency boundary around the sibling [15] and [16] work.

Live repo context matters here. In this worktree, `.claude/skills/test-audit-backlink-portfolio/kit/` currently contains `patent-reference`, `data-studies`, `disavow-rules`, `humanizer-contract`, and `fixtures`. It does not contain `ahrefs-signal-reference`, `toxicity-rules`, or `spam-signals`. The issue folders for [15] and [16] are still `P-draft-*`, so the report renderer cannot honestly verify a real six-kit resolver against live kit indexes yet. It can either depend on those sibling issues being completed first, or it can use renderer-local mock fixture kits while clearly treating the live six-kit pass as blocked. The current plan says "all verification cases pass" against six live kits, which is not achievable from the current repo state.

I also see a smaller but important disavow-kit shape mismatch. `kit/disavow-rules/INDEX.md` is currently an explanatory index whose runtime machine source is `rules-adopted.yaml`; it is not shaped like `patent-reference/INDEX.md` or `data-studies/INDEX.md` with `citation_key`, `citation_string`, and `file` columns. Adding `disavow-justification-stance` as if this index already followed the resolver-table convention risks making the resolver contract fictional. The implementation should either reshape the disavow rules index into an explicit citation resolver table while preserving the YAML runtime contract, or document a disavow-specific adapter that maps rule IDs / stance IDs to the existing sources.

The plan should also pin the new renderer frontmatter to the actual sibling shape. The closest sibling uses `outputs_written` plus `outputs`, not just the generic `outputs` field described in the plan. The renderer files should copy the live subroutine frontmatter pattern exactly, including `name: "report/render-team-report"`, `subroutine_kind: "report"`, required inputs, `outputs_written`, and returned in-memory outputs if any.

Finally, because this implementation is primarily markdown subroutine contracts, "run both renderers" is not a normal automated command unless the skill dispatcher is invoked through a handoff that executes explicit subroutine targets. The verification plan should distinguish document-level verification, fixture corpus review, dispatcher resolution, and any manual inline execution smoke. Otherwise implement-issue may claim runnable verification that the repo does not provide.

# Recommended Direction

Approve the implementation plan after four execution clarifications are added.

1. Add a prerequisite gate before renderer work:
   - If [15] and [16] have landed, verify these live paths exist before writing the resolver contract: `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, and `kit/spam-signals/INDEX.md`.
   - If they have not landed, keep this issue in implementation planning or explicitly allow renderer-local mock kits under `kit/fixtures/render-*/` while recording that live six-kit verification remains blocked until [15]/[16].
   - Do not silently create [15]/[16] kits inside [12]; that would overreach into sibling scope.

2. Normalize the disavow citation surface:
   - Preserve `rules-adopted.yaml` as the machine source for `analysis/disavow-tail-build`.
   - Add citation-resolver metadata to `kit/disavow-rules/INDEX.md` only in a shape that does not break existing consumers.
   - Prefer an explicit section such as `## Citation resolver entries` with `citation_key`, `citation_string`, `file`, and `required_caveat_field`, while leaving the existing runtime-contract section intact.
   - Add `disavow-justification-stance` there and create the referenced file with a byte-stable `## Citation string` and required caveat/provenance section.

3. Split verification into achievable layers:
   - Static contract verification: files exist, frontmatter matches sibling convention, `SKILL.md` table resolves both `report/*` IDs.
   - Fixture-shape verification: input/expected-output fixtures contain the required cases and expected hard-fail diagnostics.
   - Resolver verification: live kits if [15]/[16] exist; mock fixture kits otherwise, with live-kit verification explicitly deferred.
   - Dispatcher smoke: only if a valid handoff can execute explicit `report/render-*` targets through the current skill dispatch.

4. Keep the implementation minimal:
   - Create only the two renderer subroutines, two library contracts, render fixtures, disavow stance citation metadata, and `SKILL.md` registration.
   - Do not add a new `report` top-level skill scope unless [14] or the dispatcher contract explicitly requires it.
   - Do not modify existing analysis/prep subroutines.
   - Do not change `libraries/run-diff-contract.md`.

# Risks

1. **Blocked six-kit verification.** The live worktree lacks three planned citation kits. A plan that requires all six live kits to pass today will fail for reasons outside [12]'s ownership.

2. **Sibling-scope creep.** Creating `ahrefs-signal-reference`, `toxicity-rules`, or `spam-signals` inside [12] would blur issue ownership and likely conflict with [15] and [16].

3. **Disavow index schema drift.** The current disavow index is not a citation-key table. A naive row addition could confuse future resolver code or the existing `rules-adopted.yaml` runtime story.

4. **False executable verification.** The new report files are markdown subroutine contracts. Unless the dispatcher is invoked with a concrete handoff, fixture verification is mostly structural, not a normal unit-test run.

5. **Registration ambiguity.** `SKILL.md` currently says explicit `handoff.subroutines` can be executed, but its input `scope` enum has no `report` value. That is acceptable if reports are called as explicit subroutine targets under an existing scope, but the renderer docs must not imply a new scope exists.

6. **Frontmatter mismatch.** If the renderer files follow the plan's generic frontmatter instead of the live sibling format, the dispatcher and registration table may not discover them.

7. **Fixture bloat without assertions.** The 16 fixture folders are useful only if each has precise expected output or expected error text. Otherwise the fixture matrix becomes bulky documentation rather than verification.

# Simpler Alternative

If the team wants [12] to land before [15] and [16], reduce this issue to a pure renderer-contract landing:

- create the two renderer subroutine docs;
- create the citation resolver and caveat banner contracts;
- create fixture-local mock indexes for all six citation namespaces;
- register the two `report/*` subroutines;
- leave a hard dependency note that live six-kit verification is blocked until [15] and [16] implement their kits and output contracts.

This is simpler and avoids sibling-scope creep. The tradeoff is that [12] would be contract-complete but not fully end-to-end verified against live [15]/[16] kit files.

# Checklist

- [ ] Resolve whether [12] waits for [15]/[16] or uses renderer-local mock kits for implementation fixtures.
- [ ] Do not create [15]/[16] kit directories as part of [12] unless the synthesized implementation plan explicitly changes ownership.
- [ ] Add a preflight prerequisite check for `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, and `kit/spam-signals/INDEX.md` when live six-kit verification is required.
- [ ] Preserve `kit/disavow-rules/rules-adopted.yaml` as the machine contract for `analysis/disavow-tail-build`.
- [ ] Add disavow citation resolver metadata in a separate, explicit section that does not replace the existing disavow index meaning.
- [ ] Create `kit/disavow-rules/disavow-justification-stance.md` or equivalent with stable citation string and required caveat/provenance content.
- [ ] Create `libraries/citation-resolver-contract.md` with kit adapters, five hard-fail cases, error diagnostic fields, and Sources dedup/grouping.
- [ ] Create `libraries/caveat-banner-contract.md` with trigger, placements, citation key, and expected output behavior.
- [ ] Create `subroutines/report/render-team-report.md` using frontmatter matched to live siblings, including `outputs_written`.
- [ ] Create `subroutines/report/render-client-report.md` using the same frontmatter convention.
- [ ] Register both renderers in `.claude/skills/test-audit-backlink-portfolio/SKILL.md` under ids `report/render-team-report` and `report/render-client-report`.
- [ ] Verify explicit subroutine dispatch can resolve `subroutines/report/render-team-report.md` and `subroutines/report/render-client-report.md`.
- [ ] Keep `scope` behavior unchanged unless a later synthesis explicitly adds report-scope dispatch.
- [ ] Build fixture cases with precise expected markdown for success cases and precise expected error text for hard-fail cases.
- [ ] Separate live-kit resolver verification from mock-fixture resolver verification.
- [ ] Assert the client report always has exactly five `## Finding N` headings.
- [ ] Assert [15] and [16] section labels and vocabularies remain distinct in the team report.
- [ ] Assert empty-toxicity output uses the fixed no-candidates line in both reports.
- [ ] Assert caveat banner appears on both reports when `manifest.disavow_justification.status != "justified"`.
- [ ] Assert no unsupported prescription phrases appear in client output while allowing observed-run and diff percentages.
- [ ] Confirm `libraries/run-diff-contract.md` remains unchanged.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify` only if they are meaningful for this markdown-only change; otherwise record why they do not exercise the new contracts.

## Rebuttal Addendum

Claude's implementation position is mostly compatible with Codex's position, and I would fold several of Claude's details into the synthesized execution plan.

I agree with Claude on these implementation mechanics:

- Read-before-write is mandatory. The live frontmatter and registration shape should be copied from existing subroutines, especially `analysis/diff-vs-prior-run`, `analysis/disavow-tail-build`, and `prep/justification-gate`.
- The implementation order should be contracts, then fixtures, then renderer subroutines. That order keeps the two report renderers from drifting on citation behavior.
- The hard-fail diagnostics should be structured and named. Claude's five labels (`MISSING_KEY`, `DUPLICATE_KEY`, `INDEX_ROW_MISSING_FILE`, `CITATION_STRING_MISMATCH`, `MISSING_CAVEAT_FIELD`) are better than prose-only errors and should become the plan's expected error shape.
- The five hard-fail fixture cases are not optional. They are the core safety property of [12].
- `meta-update-skill-subroutines` should be used for registration. The implementation should not hand-edit the dispatcher table unless the meta-skill itself proves unusable and the plan explicitly records that deviation.
- The caveat banner's source should be durable. The existing `kit/disavow-rules/sources-considered.md` already includes `gsc-disavow-help-2026-05-03`, so the new stance artifact should reuse that source trail instead of inventing a blog/tweet citation.

The main unresolved fork is still the live dependency boundary. Claude's verification phase says to run every fixture and cross-check inputs against [15]/[16], but this worktree still lacks `kit/ahrefs-signal-reference/INDEX.md`, `kit/toxicity-rules/INDEX.md`, and `kit/spam-signals/INDEX.md`, and sibling issues [15] and [16] are still `P-draft-*`. That means Claude's "run every fixture" plan is only executable if synthesis either blocks [12] until [15]/[16] land, or explicitly permits fixture-local mock kit indexes for [12] while deferring live six-kit verification. Without that decision, the implementation plan asks implement-issue to prove a state the repo cannot currently provide.

I also refine Claude's disavow-index approach. Claude frames this as "append directly" vs "partition `## Rules` and `## Stances` if [11] iterates every row." In the live file, `analysis/disavow-tail-build.md` documents `rules-adopted.yaml` as the machine contract; `kit/disavow-rules/INDEX.md` is a prose index, not a rules table. So the smallest safe move is not to retrofit the whole file into rule rows. Add a clearly separated `## Citation resolver entries` section for report-time citations, preserve the existing runtime-contract section, and keep `rules-adopted.yaml` untouched. That satisfies [12] without changing [11]'s machine source.

One wording correction: Claude says the `justification-stance.md` caveats should be "override conditions: manual-action / known-PBN / coordinated-negative-SEO surge." Those values come from the framework's `prep/justification-gate` closed enum. They should be documented as framework gate semantics, not represented as caveats sourced from Google Search Central unless the cited source actually says them. The stance artifact should separate external-source caveats from framework-owned trigger semantics.

Finally, Claude's frontmatter rule is right in spirit but should not mention fields the live convention does not use. The closest live sibling has `name`, `parent_skill`, `version`, `subroutine_kind`, `description`, `inputs`, `outputs_written`, and `outputs`; it does not use a `partition` field. The synthesized plan should pin the renderer frontmatter to that actual shape and remove the generic "partition/dependencies" expectation from the implementation plan.

Recommended merged path: accept Claude's execution order, structured `RenderError`, fixture priority, durable disavow source, and meta-skill registration; merge in Codex's dependency gate for missing [15]/[16] kits, disavow-index adapter shape, exact live frontmatter correction, and verification layering. After that, the implementation plan can be execution-ready without pretending unavailable sibling artifacts already exist.

## Addendum Log

- 2026-05-04: Codex rebuttal addendum written against Claude's independent implementation position only; did not read or answer Claude's rebuttal addendum.
- 2026-05-04: Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live skill inspection. Did not read `implementation/claude.md`.
- 2026-04-29: Placeholder file created during issue scaffolding. Awaits planning synthesis.
