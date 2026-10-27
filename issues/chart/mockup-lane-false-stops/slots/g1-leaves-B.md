# G1 leaf review — Slot B

Disagreements only. Draft paths below are relative to `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c4d36736-fa45-456d-b092-2cce5f00c548/scratchpad/g1/`. Repository evidence is tier better-than-training, inspected 2026-10-25. Contract evidence comes from the draft designs, taken forks and standing design read on that date.

## output-dir-identity (#390)

no disagreement

## controlled-probe-visibility (#391)

### F1 — The proof runner is an unnamed consumer of the changed status

Disagreement: `hidden-tab-probe/controlled-probe-visibility/design.md` describes adding fixture pages and expected states as sufficient, but the named runner cannot currently accept the proposed harness result. This consumer belongs in ownership and in the plan's unresolved proof work.

Evidence [better-than-training]: `.claude/skills/test-audit-design-impeccable/test/motion-probe/run.js`, `main`, assumes every item with `status === 'unknown'` is unmapped, requires `next_action`, and skips comparison of that item's measured fields. Its reduced-motion/script-disabled comparisons convert boolean Playwright observations into only `visible` or `not_visible`. A `document_hidden` item either fails that old assumption or, if given a fabricated next action, bypasses the checks needed to prove criterion 3. The runner also enumerates fixture pages in `PAGES`, so adding a new page alone does not run it.

Exact change: name `test/motion-probe/run.js`, `main`, as a changed-state consumer. Add: `Open for the plan: establish how the existing proof path exercises and checks document_hidden for item and load results without treating it as unmapped or skipping its reason checks. Determine whether existing test inputs suffice; if missing runner/seam machinery must be built or extended, supply it through a prerequisite leaf as required by standing-design.md rather than silently extending machinery here.` Retain the criterion as product behavior, without prescribing a test file or assertion in it.

### F2 — The browser-proof interpretation silently overrides the standing design

Disagreement: the design says Playwright cannot exercise the tab lifecycle and therefore uses the real adapter directly, but its standing-design interpretation does not resolve the standing rule that browser flows use Playwright only, with a trace artifact. The runner's Playwright stage and its production-adapter stage are separate invocations. A trace of the former is not a trace of the failing production path.

Evidence [contract]: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, Standing design lines, requires Playwright browser flows with trace on and no video. The taken visible-measurement fork separately requires proof through production `runMotionProbe` and its installed adapter. [better-than-training]: `test/motion-probe/run.js`, `main`, first invokes Playwright and then launches `motion-probe.mjs` separately. `test/motion-probe/playwright.config.ts` enables trace only for the Playwright stage.

Exact change: add `Open for the plan:` naming this conflict and requiring an explicit interpretation that preserves production-adapter proof. State whether the existing adapter invocation is an allowed runtime-boundary check with its own retained artifact, or how an existing Playwright path captures that actual invocation. Do not claim the independent Playwright trace proves the adapter lifecycle. This does not request replacing the adapter or building another runner.

## gate-repair-verdict (#392)

### F3 — Criterion 1 cannot be red on current main as written

Disagreement: `review-halt-repairs/gate-repair-verdict/brief.md` criterion 1 feeds consumers the newly prescribed DONE/success, complete-coverage, fail-verdict log and demands that this fail on current main. The selected fix changes instructions, while deliberately retaining the consumers' acceptance rules. That new synthetic log can already pass those rules. Its acceptance is compatibility proof, not a red-first reproduction of the instruction bug.

Evidence [better-than-training]: `.claude/skills/_shared/scripts/batch-lane.ts`, `repair`, vetoes HALT, failed execution status/outcome and residue, not a separate fail review verdict. `.claude/hooks/posttool/skill-completion.ts`, `completeDispatchResult`, has the same execution vetoes. [contract]: the leaf design excludes changing the global completion rule and the taken fork reserves the fix to the affected instruction routes.

Exact change: remove `failing on current main` from criterion 1's new-log consumer acceptance. Add a functional criterion that the affected repair-route instructions prescribe completed execution with separate failing review/repairs evidence, so this instruction contract fails before the edit and passes afterward. Keep the new-log compatibility checks and the old prescribed HALT-log rejection as distinct proof. State explicitly that deterministic consumer checks do not prove model compliance. Do not obtain a red test by weakening consumers or hand-patching a recorded model output.

### F4 — Criterion 4 contradicts the locked route scope

Disagreement: criterion 4 says no instruction anywhere in test-audit-design-impeccable may tell a completed review with findings to write VALIDATION_FAIL HALT. The taken decision and design allow `whole-skill-default.md` to change only if it emits repairs. That route currently finds defects, writes audit artifacts and HALTs, without emitting a repairs envelope. The criterion therefore requires a change the design excludes.

Evidence [better-than-training]: `.claude/skills/test-audit-design-impeccable/subroutines/phases/whole-skill-default.md`, Process, writes audit JSON/Markdown and HALTs on unwaived, unsanctioned blocking findings. [contract]: `forks/review-verdict.md`, Taken, and this leaf's Binding decisions restrict changes to that route to the case where it emits repairs.

Exact change: scope criterion 4 to completed repair-producing rendered-variant and composition reviews, plus shared instructions that govern those routes. Explicitly preserve the non-repair route's outcome contract. Inventory shared readers to make route qualification correct, without converting every audit finding into a repairable completed review.

### F5 — The normal-completion consumer is missing from the architecture

Disagreement: the design leaves “which mechanism” prevents normal completion from closing a repairs gate open, but omits the existing mechanism's source. Criterion 3 requires this boundary, so it should be named before planning.

Evidence [better-than-training]: `.claude/hooks/posttool/posttool-core.ts`, `checkedProgression`, returns `status: 'repairs'` without a progression write when `matchedPhase.repairs_with` exists. `emitCheckedProgression` reports that explicit `advance-phase --gate-handoff` closes it. This is separate from `skill-completion.ts` accepting a completed dispatch.

Exact change: name `posttool-core.ts`, `checkedProgression`, as the normal-completion consumer and verify its existing behavior alongside explicit phase close. Replace the open mechanism search with `Open for the plan: confirm both effective review phases retain repairs_with and exercise their normal-completion boundary, then prove a fresh accepted rerun closes through advance-phase.` Do not add production edits to this guard unless that proof identifies a defect within the locked behavior.
