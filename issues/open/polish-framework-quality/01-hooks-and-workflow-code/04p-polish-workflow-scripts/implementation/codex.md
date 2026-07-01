# Position

The implementation phase is valid to consult because lifecycle state is `I-draft`, but the current `implementation/plan.md` is still a scaffold that says implementation planning has not begun. Codex should not treat that scaffold as executable; the first implementation synthesis must rewrite it from the synthesized planning decision before any code-edit pass starts. `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/implementation/plan.md`

The executable contract should be the planning decision, not a fresh redesign. That means a behavior-preserving Part I TypeScript polish over the workflow scripts, with frozen stdout/stderr, exit codes, CLI shape, self-test verdicts, JSON keys, generated-header text, fixture behavior, and package-script wiring held as diff-audit targets. `.claude/docs/quality-standards.md`; `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`; `package.json`

The implementation should begin with baselines, because these scripts are operator and verification tooling rather than product code. The important lanes are `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `hooks:typecheck`, `hooks:test-git`, `test:satellite-network-blueprint`, and `framework:verify`; `issues:pull-init-payload` is not part of the `framework:verify` chain and must remain an explicit separate verification entry. `package.json`; `.claude/docs/framework-overview.md`

The safest implementation shape is a narrow, file-by-file pass that fixes proven defects and leaves behavior-sensitive items as recorded deferred findings. The quality standard bans `any`, broad fallback handling, silent catches, mutation-heavy shapes, and duplication, but it also requires behavior-preserving application; this leaf should satisfy both by preferring type-only changes, local extraction only when membership clears the planning rule, and no output-affecting edits without parity proof. `.claude/docs/quality-standards.md`; `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`

# Recommended Direction

Rewrite `implementation/plan.md` during synthesis before execution. The rewrite should replace the stale status and placeholders with an ordered execution contract copied from the planning decision: baseline capture, frozen-surface inventory, per-file polish order, verification matrix, deferred-findings ledger, operator-approval flag for the `generate-skill-deps.ts` path anchor, and cross-leaf tripwire notes. `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/implementation/plan.md`; `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`

Keep `pull-init-issues-payload.ts` byte-identical. It is a thin shim that locates the global `init-issues` sync script under the operator home directory and runs it against the repo root; changing its semantics belongs outside this leaf's polish pass. `.claude/workflow/scripts/pull-init-issues-payload.ts`

Make the type ownership fix concrete: export `ExistingProducerEntry` and `ExistingDeps` from `generate-skill-deps.ts`, import them type-only in `contracts-verify.ts`, and delete the narrower redeclarations there. Runtime parity should be proven by `hooks:typecheck` plus an empty diff in generated dependency output after a diff-audited `generate:deps` probe. `.claude/workflow/scripts/generate-skill-deps.ts`; `.claude/workflow/scripts/contracts-verify.ts`; `package.json`

Do not create a shared helper module for only `assert` and `defaultRoot`. Extract only if the implementation proves `normalizeRepoPath` can safely join them, meeting the planning decision's three-member rule; otherwise leave those tiny duplicates and record the deferred finding. `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`; `.claude/workflow/scripts/classify-merge-for-docs-review.ts`; `.claude/workflow/scripts/check-merge-recipe-coverage.ts`; `.claude/workflow/scripts/contracts-verify.ts`; `.claude/workflow/scripts/test-satellite-network-blueprint.ts`

Treat `test-satellite-network-blueprint.ts` as the structural-refactor lane, not a behavior lane. Its ordered `expectedPhases`, `REGISTRY_HEADER_LINE`, `JSON.stringify` comparisons, registry probes, fixture state writes, phase walk, and cleanup behavior are frozen; the acceptable change is factoring `validateFixtureBehavior` into smaller `validateXxx(): Result`-style helpers while preserving result names and order. `.claude/workflow/scripts/test-satellite-network-blueprint.ts`

Treat `git-executor.ts` as a local cleanup lane with a focused test gate. Replace the `signal as any` default with proper exhaustiveness only if the existing unknown-action behavior remains intentionally preserved or is explicitly deferred, and avoid using `hooks:git-drain` as a verification probe because that drains live queue state. `.claude/workflow/scripts/git-executor.ts`; `.claude/hooks/tests/test-git-executor.ts`; `package.json`

# Risks

The biggest risk is executing from the scaffolded implementation brief. It lacks deliverables, ordered steps, regression gates, and rollout notes, so it would force the implementer to improvise from memory instead of from a durable contract. `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/implementation/plan.md`

The second risk is over-deduplication. `normalizeRepoPath` is not byte-identical across its two workflow-script copies, and unifying it without input-domain proof could change path matching in either docs-review classification or satellite-blueprint fixture collection. `.claude/workflow/scripts/classify-merge-for-docs-review.ts`; `.claude/workflow/scripts/test-satellite-network-blueprint.ts`

The third risk is success-shaped error handling hidden inside existing code. The broad YAML fallback in `generate-skill-deps.ts` and the empty log-summary catch in `git-executor.ts` violate the operator layer, but both are behavior-sensitive; changing them during this leaf without explicit approval could alter generated metadata preservation or commit-message summaries. `.claude/workflow/scripts/generate-skill-deps.ts`; `.claude/workflow/scripts/git-executor.ts`; `.claude/docs/quality-standards.md`

The fourth risk is accidentally changing fixture or global-mirror baselines. `check-merge-recipe-coverage.ts` has exact phrase regexes and the package script checks both global merge-issue skill mirrors, so implementation evidence must record mirror state and distinguish leaf-04 regressions from later leaf-17 wording changes. `.claude/workflow/scripts/check-merge-recipe-coverage.ts`; `package.json`

# Simpler Alternative

The simpler alternative is to limit implementation planning to types-only edits and obvious local const/control-flow cleanup, leaving helper extraction, `validateFixtureBehavior` factoring, and deferred findings entirely untouched. That would reduce blast radius, but it would not satisfy the planning decision's full-depth Part I posture and would leave the largest script-shape issue unresolved. `.claude/docs/quality-standards.md`; `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`

I do not recommend that alternative unless synthesis decides the current implementation window is too narrow to baseline all gates. The planning brief already resolved the main forks and named the preservation constraints; the better path is to write an execution-grade implementation plan and then perform the conservative pass exactly inside those boundaries. `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before code execution; remove stale scaffold language.
- [ ] Capture baseline verdicts for `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `issues:pull-init-payload`, `hooks:typecheck`, `hooks:test-git`, `test:satellite-network-blueprint`, and `framework:verify`.
- [ ] Record global mirror state for the recipe-coverage baseline before relying on that gate.
- [ ] Freeze the named surface inventory in the implementation plan: stdout/stderr lines, exit codes, self-test lines, CLI usage strings, JSON keys, generated headers, `KNOWN_COVERAGE`, `REGISTRY_HEADER_LINE`, `expectedPhases`, `BLOCKLIST_PATTERNS`, and result names/order.
- [ ] Keep `pull-init-issues-payload.ts` byte-identical.
- [ ] Export producer-owned dependency metadata types from `generate-skill-deps.ts` and import them type-only in `contracts-verify.ts`.
- [ ] Diff-audit any `generate:deps` run and do not accept regenerated `skill-dependencies.yaml` churn as incidental.
- [ ] Prove or defer `normalizeRepoPath` unification; create a shared helper module only if the three-member rule is satisfied.
- [ ] Factor `validateFixtureBehavior` without changing observable result order, fixture cleanup, or phase-walk behavior.
- [ ] Preserve `git-executor.ts` stdout text and queue semantics; use `hooks:test-git`, not live queue draining, for parity.
- [ ] Record deferred findings for behavior-sensitive error handling, path anchoring, in-place state mutation, and leaf-01-coupled `Result` typing.

## Rebuttal Addendum

Claude's implementation position is directionally strong: it preserves the planning decision, re-confirms the frozen surfaces, and correctly catches the `git-executor.ts` exhaustiveness trap where a canonical throw would change today's log-and-continue behavior for corrupt queue input. That semantic constraint belongs in the synthesized implementation plan. `.claude/workflow/scripts/git-executor.ts`; `.claude/docs/quality-standards.md`

I would not make "one commit per file" part of the execution contract. The issue lifecycle already has its own transition and checkpoint mechanics, and the planning decision requires a parity note per changed file, not a Git history shape. Per-file fault isolation is useful implementer discipline, but the durable `implementation/plan.md` should require per-file verification and parity notes rather than mandating commit granularity. `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`; `issues/.scripts/lifecycle.ts`

I also would not block all baselines on the `process.cwd()` operator verdict. Baselines describe the current behavior and should run before edits regardless of whether the anchor change is later approved; the approval gate only needs to block the `generate-skill-deps.ts` edit itself. Keeping the verdict as an in-plan decision point is enough for synthesis, and it avoids turning implementation planning into a user-question gate before the executable contract is even written. `.claude/workflow/scripts/generate-skill-deps.ts`; `package.json`

On the `signal as any` fix, Claude is right about preserving the runtime log path, but the implementation plan should state the required behavior rather than prescribe a specific cast shape. The smallest acceptable fix is whichever typed expression removes `any` while preserving the existing `[git-executor] Unknown action:` output and queue-drain continuation semantics; if that cannot be done cleanly, the behavior change must be deferred under Decision 16. `.claude/workflow/scripts/git-executor.ts`; `.claude/hooks/tests/test-git-executor.ts`

Claude's staged verification model should be adopted with those two scope trims: use Stage A baselines, per-file focused gates, and Stage C full-suite verification; make commit-per-file optional; and place the operator verdict immediately before the path-anchor edit, not before the baseline pass. That produces an implementation plan that is strict where behavior can regress and flexible where the workflow mechanics are incidental. `package.json`; `issues/open/polish-framework-quality/01-hooks-and-workflow-code/04p-polish-workflow-scripts/planning/plan.md`

## Addendum Log

- Codex independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, and live codebase context only; peer implementation consultant file intentionally unread (2026-07-02).
- Codex rebuttal addendum written against Claude's independent implementation position only; Claude's rebuttal addendum intentionally unread (2026-07-02).
