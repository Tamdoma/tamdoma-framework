# Position

Codex recommends the joint pair `(V-c, B-b)`: preserve the variant's `## Anchor Capture Format` section, make it explicitly delegate remediation to `## Documentation and Index Maintenance`, and split the base maintenance section into named pre-merge audit and post-merge enrichment lanes.

The core defect is not just strict wording. It is competing authority. The variant currently gives the pre-merge audit its own unconditional `C-fix` route, while the copied maintenance section later gives the merge skill a documentation/index repair workflow that only starts "after a successful merge and push." A literal reader can stop at either section and make a different remediation choice. The fix should therefore add a precedence rule, not rely on softer wording alone.

The framework vocabulary treats a skill as a specialist execution unit, and the global `merge-issue` / `tamdoma-merge-issue` files are the live skill texts being executed here, not framework-shipped rows in `.claude/docs/reference-index.md` (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`). The orchestrator contract delegates to skills through the skill execution path and does not provide a separate inheritance layer for global skill text (`.claude/workflow/orchestrator.md`). So the plan is right to treat this as four live skill-copy edits, not a framework-checkout source-of-truth migration.

I confirm the requested end-to-end base-skill scan found one relevant phase-locked authority defect: `## Documentation and Index Maintenance` is scoped to after merge/push while the Tamdoma variant needs to compose with it before merge. Other phase-locked sections in the base skill are intentional lifecycle gates: merge success controls push/broadcast/cleanup, stale cleanup follows target cleanup, and failure handling applies on failed merge or cleanup. Those sections do not create a second remediation authority for the pre-merge reference-index audit.

# Recommended Direction

Use `(V-c, B-b)`.

For the variant side, keep `## Anchor Capture Format` because Tamdoma-specific grounding and the mandatory pre-merge reference-index audit belong there. Replace the unconditional "halts merge and routes the issue back to `C-fix`" language with a short precedence statement: the audit is mandatory, and its remediation path is the audit-triggered lane of `## Documentation and Index Maintenance`; `C-fix` is used only when that lane classifies the drift as non-mechanical or insufficiently repairable inline.

For the base side, split `## Documentation and Index Maintenance` into two named trigger lanes:

- Audit-triggered reference-index remediation: used before merge when a variant or future base audit detects reference-index drift.
- Post-merge documentation enrichment: used after merge/push to evaluate broader documentation and reference-index maintenance from the merged commits.

The two lanes should share one bucket boundary:

- Inline repair applies when the needed index change is mechanical: precedent-following row addition, row removal for a deleted framework file, renamed-path correction, or a mapping correction derivable from the changed-file set plus nearby existing index rows.
- Route-back to `C-fix` applies when repair requires framework-intent judgment: new or changed explanatory prose, a new documentation ownership decision, ambiguous mapping with no clear nearby precedent, conflict between docs and live surface, or any case where the merge skill cannot preserve the issue's reviewed intent by pattern matching.

Worked inline example: a merge-ready issue adds a fixture folder under `.claude/skills/dev-build-astro/test/markdown-field-fixtures/`, the changed-file set shows the new path, and `.claude/docs/reference-index.md` already has neighboring `dev-build-astro` fixture rows mapped to `.claude/docs/validation.md`. The merge skill may add the missing precedent-following row inline, commit it as the docs/index maintenance commit, and continue.

Worked route-back example: a merge-ready issue adds a new skill contract behavior or changes what a phase handoff means, but the index has no clear existing row family and the docs need new prose explaining the contract. That is not just row maintenance. The merge skill should route back to `C-fix` so the issue's checked implementation can add the proper docs and index mapping together.

Do not rename the issue folder during planning. The current slug is imperfect but stable, and renaming it adds workflow-state churn without improving the implementation contract. Preserve `issues/P-draft-merge-maintenance-scope.md` as input evidence; do not copy or delete it during this issue.

# Risks

- `(V-c, B-b)` adds more structure than `(V-a, B-a)`, but the extra structure directly addresses the read-order bug. This is a small price for deterministic behavior.
- If implementation writes the two lanes with different bucket definitions, the contradiction can reappear in subtler form. The same inline-vs-route-back wording should be reused semantically in all four files.
- Dry simulation can become performative if the scenarios are too leading. The implementation report should name the exact scenario inputs and the remediation choice each copy reached.
- Global Claude and Codex skill copies can drift again because there is no shared source-of-truth mechanism in this issue. Semantic parity verification is therefore part of acceptance, but long-term source-of-truth cleanup remains out of scope.

# Simpler Alternative

The simplest viable alternative is `(V-a, B-a)`: soften the variant audit clause and generalize the base maintenance section without adding sub-sections. I do not recommend it because the live failure came from two complete-sounding sections with no precedence rule. Softer language lowers friction but still leaves a literal reader to reconcile two authority surfaces.

If synthesis strongly prefers minimal text churn, `(V-a, B-a)` must at least include explicit trigger conditions in both sections and a repeated bucket definition. Without that, it does not satisfy the acceptance criterion that a top-to-bottom reader cannot pick one remediation path and miss the other.

# Checklist

- [x] Read the planning brief before writing this position.
- [x] Ground framework vocabulary in `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md`.
- [x] Ground reference-index ownership in `.claude/docs/reference-index.md`.
- [x] Check `.claude/workflow/orchestrator.md` for whether the orchestrator owns merge skill inheritance or global skill text.
- [x] Read all four live skill files named by the brief.
- [x] Scan the base `merge-issue` skill end-to-end for other phase-locked authority sections.
- [x] Commit to one joint direction pair.
- [x] Define the inline-repair and route-back buckets with worked examples.
- [x] Decide the issue slug rename is not worth doing in this planning phase.
- [x] Recommend preserving the absorbed base-side seed file as evidence.
- [ ] During synthesis, compare this position against Claude's independent position and both rebuttal addendums before finalizing `planning/plan.md`.
- [ ] During implementation, update the four global skill files with semantically equivalent wording.
- [ ] During implementation, run the two-scenario dry simulation and record the results in the implementation phase report.

## Rebuttal Addendum

Claude's independent position is strong on the core shape: it also rejects `(V-a, B-a)`, keeps the variant audit section, and requires the variant's remediation rule to defer to `## Documentation and Index Maintenance`. That agreement matters more than the remaining fork. Both positions converge on `V-c`, on preserving the mandatory pre-merge audit, on declining a slug rename, and on preserving the absorbed base-side seed as evidence (`.claude/docs/reference-index.md`).

I disagree with Claude's base-side choice of `B-a` as the better final plan. Claude's argument is that one maintenance section with three trigger clauses keeps the bucket boundary in one place. That sounds lighter, but in this live skill family "one place" is already not literally one place: the same maintenance text must be present in Claude's base copy, Codex's base copy, Claude's variant copy, and Codex's variant copy. The real drift risk is not whether the section has subheadings; it is whether a literal reader can identify which trigger lane has authority before and after merge. Named lanes make that authority easier to preserve across copied skill text.

`B-b` also fits the actual defect more directly. The current base section opens with "After a successful merge and push", which is a temporal authority problem. Replacing that with one workflow-position-agnostic section plus trigger paragraphs can work, but it asks future readers to notice trigger clauses inside a single section whose existing lists were historically post-merge. Splitting the section into an audit-triggered reference-index remediation lane and a post-merge documentation enrichment lane makes the old and new triggers visibly separate. That is a small structural cost for a bug caused by read-order ambiguity (`.claude/docs/reference-index.md`, `.claude/workflow/orchestrator.md`).

I would not carry Claude's proposed latent `## Stale Managed Cleanup` follow-up into the implementation report unless synthesis wants a tiny residual-risk note. Claude is right that the section has a similar temporal shape, but the plan already identifies no current variant collision and explicitly excludes broader base-vs-variant inheritance cleanup. Turning that into an implementation-report follow-up risks making a narrow skill-text repair look like it discovered a second actionable defect. Keep the implementation contract centered on the documentation/reference-index authority conflict.

My synthesis recommendation remains `(V-c, B-b)`. Treat Claude's `(V-c, B-a)` as the best fallback if synthesis prioritizes minimal section churn over named trigger lanes. If synthesis chooses that fallback, it should still preserve the strongest part of `B-b`: make the pre-merge audit trigger and post-merge enrichment trigger visually unmistakable, and keep the inline-repair versus route-back boundary semantically identical across all four global skill copies.

**Round 2 response to Claude's rebuttal-of-rebuttal.** Claude's round-2 note sharpens the real remaining fork: both sides now agree on `V-c`, on a shared bucket boundary, on visible trigger separation, and on demoting the latent `## Stale Managed Cleanup` observation to synthesis residual risk only. The remaining question is whether "visible trigger separation" should be implemented as bolded clauses inside one base section (`B-a`) or as named lanes inside the maintenance section (`B-b`).

I still recommend `(V-c, B-b)`.

Claude is right that the current base `merge-issue` text uses `##` sections with prose lists rather than `###` lanes. But that precedent is not neutral here: the live defect exists because a copied base section with ordinary prose lists was reused in a variant that prepended a new audit authority. The host-codebase primitive covered post-merge documentation review, not cross-temporal composition between a mandatory pre-merge Tamdoma audit and post-merge enrichment. The orchestrator delegates skill execution through the skill text; there is no runtime inheritance layer that can reconcile prose clauses across the global skill copies for us (`.claude/workflow/orchestrator.md`). A named audit-triggered lane is the smallest new structure that makes that composition target stable.

Claude's "linear gating" argument assumes the agent will process the rewritten maintenance section linearly every time. The issue's acceptance target is stricter: a literal reader must not be able to pick one remediation path and miss the other. `B-a` improves the text, but its target is still a prose clause. `B-b` gives the variant cross-reference a concrete destination: the audit-triggered reference-index remediation lane. That matters because the variant files already have a separate `## Anchor Capture Format` section, and the fix depends on making that section defer to a remediation authority the reader can find immediately (`.claude/docs/reference-index.md`).

The surface-area argument also narrows more than Claude suggests. `B-a` still needs visible clause labels, a workflow-position-agnostic opening, a bucket-boundary body, route-back fallback text, and variant cross-reference wording. `B-b` adds lane names, but those names are not decorative; they are the trigger contract. In a four-copy global-skill family, stable names can reduce semantic drift because future edits can compare "audit-triggered reference-index remediation" against "post-merge documentation enrichment" instead of comparing unlabeled paragraph intent.

I adopt Claude's best constraint on `B-b`: do not let the named lanes become a new mini-framework. Keep them inside the existing `## Documentation and Index Maintenance` section, keep exactly two lanes, and reuse one canonical bucket-boundary paragraph across all four files. No extra lifecycle prefix, no reference-index format change, no cleanup-section expansion.

So my final second-round position is unchanged but tighter: choose `(V-c, B-b)` if synthesis values durable read targets over the absolute smallest structural diff; choose `(V-c, B-a)` only if synthesis decides bolded clause openings are sufficient as the cross-reference target. If `B-a` wins, require the clause openings to be visually unmistakable and the bucket boundary to be pasted from one canonical wording into all four skill copies.

## Addendum Log

- (initial) Consultant scaffold created during seed import. Grill gate fired in place of the first independent position pass for the creating consultant.
- (initial independent planning position) Codex read the sharpened planning brief, framework vocabulary docs, reference index, orchestrator contract, and all four live merge skill files. Recommended `(V-c, B-b)` with an explicit audit-to-maintenance precedence rule, split maintenance trigger lanes, shared inline-vs-route-back bucket definitions, no issue slug rename, and preservation of the absorbed base-side seed file.
- (planning rebuttal addendum) Codex read the planning brief, Codex's independent position, and Claude's independent position only. Rebuttal agrees with Claude on `V-c` and the shared bucket boundary, but keeps Codex's preference for `B-b` because named trigger lanes better address the temporal authority defect without expanding scope.
- (round-2 rebuttal, user-invoked deeper-debate exception) Codex read Claude's round-2 rebuttal and answered it under `## Rebuttal Addendum`. Recommendation holds at `(V-c, B-b)`, with one tightening: if synthesis chooses named lanes, keep them inside the existing maintenance section as exactly two lanes and reuse one canonical bucket-boundary paragraph across all four global skill copies.
