# Implementation Brief

## Inherited Intent Snapshot

Requested change: Run the final integration-verification leaf for the data-led PR campaign blueprint as a verification-and-documentation gate over the already-merged blueprint — not as an assembly job.

Execution outcome sought: Four issue-implementation artifacts (a verification report, a manual dry-run contract, a residual-risk list, and an expected-empty defect-fix log) that together produce a trustworthy readiness verdict: the merged manifest, umbrella artifacts, scripts, research-QA gate, browser evidence, and three hard deliverables form one coherent system, with readiness stated honestly as "framework-contract-verified, live-run pending."

Why this implementation matters now: The manifest and umbrella are already merged on this checkout (phase 01-04 leaf folders are gone post-merge), so "assemble" would mean editing settled surfaces. A green static check can also be mistaken for a working live ChatGPT campaign. The leaf exists to verify coherence and document true readiness without reopening accepted surfaces.

Constraints and exclusions: Do not edit merged manifest/umbrella/script surfaces except under the defect-fix boundary test below. Do not add new product scope, media-list building, journalist prospecting, outreach, or website page building. Do not force the live ChatGPT path into CI. Do not bind sign-off to the full `framework:verify` suite. Do not claim the absent `issue-series-structure.md` reference is fixed.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. This leaf adds no new framework surfaces; it consumes enforcement the framework already owns.

Execution trigger: Start after this synthesized brief is approved execution-ready (`I-synth -> I-ready`). The merged manifest and umbrella are the settled inputs.

## Implementation Scope

- Verify (not assemble) the merged blueprint manifest `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` and its sibling umbrella `.claude/workspaces/seo/data-led-pr-campaign/` as one coherent system.
- Run the repo-owned static checks and record their real output: `contracts:verify` as the operative gate, plus the blueprint-binding hook tests run directly (not the whole `framework:verify` suite).
- Walk the manifest's real ten-phase spine, confirm the Phase Contracts classification, the research-QA code gate, the deliverable contract, the two-root split, the single browser lane, and the no-stop invariant.
- Reconcile the one confirmed cross-surface mismatch (umbrella README Artifacts table omits the research-article scripts/test) under the defect-fix boundary test, or log it as residual risk if the boundary test does not cleanly hold at execution time.
- Produce the four artifacts under this leaf's `implementation/` folder and report an honest readiness verdict.

## Non-Goals

- Do not assemble or restructure the merged manifest/umbrella; they are accepted, settled surfaces.
- Do not edit any merged manifest/umbrella/script surface for improvement, restructuring, or polish — only under the defect-fix boundary test.
- Do not run full `bun run framework:verify` as the sign-off gate; it chains unrelated runners and would couple this leaf to unrelated suite drift.
- Do not add media-list building, journalist prospecting, outreach sending, or website page building.
- Do not require live `seo/deliverables/pr/` output files to exist before a campaign run.
- Do not force the live ChatGPT smoke into CI.
- Do not invent a dedicated PR-blueprint `test:*` runner; note its absence instead.
- Do not claim the absent `issue-series-structure.md` root-artifact drift is fixed.

## Deliverables

Write all four as issue-implementation artifacts under this leaf's `implementation/` folder. The merged umbrella is read-only under the boundary test, so adding readiness docs into `.claude/workspaces/seo/data-led-pr-campaign/` would itself be a settled-surface write; the issue folder is the natural home, and promoting any artifact into the umbrella later is a separate, explicitly-approved follow-up.

- `implementation/verification-report.md` — the consolidated run log of every repo-owned verification command, its real output, the contract-alignment walk results, and the readiness verdict.
- `implementation/manual-dry-run-contract.md` — the operator-driven live ChatGPT smoke path (login and model state are operator-owned, so it cannot be CI-gated).
- `implementation/residual-risks.md` — the readiness-honesty surface.
- `implementation/defect-fix-log.md` — any in-surface edit made under the boundary test, with its justifying failure. Empty is the expected default.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

- **Stale execution framing.** The pre-synthesis brief said "assemble blueprint manifest references" and "assemble accepted leaves into a valid SEO blueprint." If followed literally it edits merged surfaces and breaks the verification-only decision. Mitigation: this synthesized brief is verification-only; the assembly framing is removed.
- **Global gate misattribution.** `bun run contracts:verify` returns a single global verdict across every blueprint under `.claude/workspaces/*/blueprints/`; a finding from another blueprint could be mis-read as a PR-blueprint failure, or a PR-blueprint finding could be lost in unrelated noise (`.claude/workflow/scripts/contracts-verify.ts`). Mitigation: capture full output and attribute every finding by the `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` path prefix.
- **Suite over-run.** Full `framework:verify` chains unrelated runners (humanizer validators, ahrefs env, design suites, satellite-network blueprint, doc-drift) and currently emits unrelated `test-audit-backlink-portfolio` warnings; gating sign-off on it couples this leaf to unrelated drift (`package.json`). Mitigation: run the blueprint-binding hook tests directly.
- **Static under-coverage.** `contracts:verify` validates only the `## Phase Contracts` coverage tables, not blueprint pack-refs, call-refs, or extension-points (`.claude/workflow/scripts/contracts-verify.ts`). Treating it as the sole static gate would miss those bindings. Mitigation: run the named blueprint-binding hook tests in addition to `contracts:verify`.
- **Boundary-test erosion.** "Concrete defect" can be stretched to justify polish edits on merged surfaces. Mitigation: every in-surface edit must satisfy the binary defect-fix boundary test and be logged with its justifying failure.
- **False production-ready claim.** Green static checks do not prove a working live ChatGPT campaign, and every content phase is pinned to the generic global `browser-core` with "PR-domain skill missing" (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). Mitigation: fixed verdict wording "framework-contract-verified, live-run pending" while that advisory stands.

## Ordered Execution Structure

1. **Confirm the verification-only premise.** Confirm the manifest and umbrella are present and the phase 01-04 leaf folders are absent (merged/cleaned), establishing that this leaf verifies an already-built system.
2. **Run `bun run contracts:verify`.** Capture the full output. Record `contracts: ok`, or attribute each ` - <path>:<line> [kind] message` finding to the PR blueprint (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`) versus other blueprints, recording unrelated-blueprint findings and any unrelated suite warnings (e.g. `test-audit-backlink-portfolio`) separately so PR-blueprint sign-off is neither blocked by nor hidden behind unrelated drift (`.claude/workflow/scripts/contracts-verify.ts`, `package.json`).
3. **Run the blueprint-binding hook tests directly** (not full `framework:verify`): `test-blueprint-pack-refs.ts`, `test-blueprint-call-refs.ts`, `test-browser-packs-phase-field.ts`, `test-browser-run-manifest-schema.ts`, and `test-blueprint-extension-points.ts` (the set bundled in `hooks:selftest`, `package.json`). Record each as run/pass/fail with its reason. Note that there is no dedicated PR-blueprint `test:*` runner — `test:satellite-network-blueprint` targets a different blueprint — and do not invent one.
4. **Walk the manifest's real ten-phase spine.** Confirm each phase consumes a real prior-phase artifact and the spine ends in `pr-final-review`; do not look for a standalone "ideation" phase (angle work is folded into `pr-angle-review`). Confirm `## Phase Contracts` classifies every cross-phase promise in exactly one of the Blocking/Advisory/No-Blocking tables and that advisory rows name a promotion criterion (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `.claude/workflow/scripts/contracts-verify.ts`).
5. **Verify the research-QA code gate.** Confirm draft and deliverable script families hard-`throw` unless `research-qa.md` is `status: approved` and stamp `consumed_research_qa`; cite the live script throw behavior as evidence rather than restating prose (`.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`, `.../research-article-draft.mjs`, `.../journalist-pitch-draft.mjs`, and the three `*-deliverables.mjs` siblings; `.claude/workspaces/seo/data-led-pr-campaign/README.md`).
6. **Verify the deliverable contract and two-root split** against the umbrella README, not runtime presence: press release PDF `{client}-press-release-mm-dd-yyyy.pdf`, research article `{client}-research-article-mm-dd-yyyy.md`, journalist pitch `{client}-journalist-pitch-mm-dd-yyyy.md`, with press-release markdown retained only as PDF render source; runtime handoff under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, hard deliverables under `seo/deliverables/pr/`; confirm an absent `seo/deliverables/pr/` is legitimate pre-run (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
7. **Verify browser evidence shape.** Confirm `connectors/browser-automation` maps to the single `browser-core` Tier-1 lane (Constraint 3) with no alternate browser MCP, the no-stop invariant (Constraint 7) is present, and run-manifest/log residency is defined. Validate run-manifest shape against `.claude/schemas/browser-run-manifest.schema.yaml`, including op entries that carry no control-flow keys (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `.claude/schemas/browser-run-manifest.schema.yaml`).
8. **Run targeted static scans.** Placeholder-residue scan across manifest + umbrella, honoring the umbrella's `templates/runtime-pack/` `<FILL: ...>` Placeholder Gate exemption; and a scan confirming media-list / journalist-prospecting / outreach scope appears only as explicit exclusion, never as a phase or contract (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
9. **Reconcile the research-article README mismatch under the boundary test.** Re-confirm on disk that `scripts/research-article-draft.mjs`, `scripts/research-article-deliverables.mjs`, and `tests/research-article-scripts.test.mjs` exist while the umbrella README `## Artifacts` table omits them, even though the same README requires `research-article.md` (with `consumed_research_qa`) and names the research-article hard deliverable. If both halves of the boundary test hold (the Artifacts inventory contradicts the runtime/deliverable contract within the same umbrella document, and the smallest edit adds the missing rows to restore the already-specified contract without new behavior), apply the smallest edit — add the missing research-article Artifacts rows — and record it in `implementation/defect-fix-log.md`. If any expected script or test is absent at execution time, or the boundary test does not cleanly hold, record a residual risk instead and make no edit (`.claude/workspaces/seo/data-led-pr-campaign/README.md`, `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`, `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-deliverables.mjs`, `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs`).
10. **Write the manual dry-run contract** for the operator-driven live ChatGPT path; do not block readiness on `seo/deliverables/pr/` existing.
11. **Write the residual-risk list:** the PR-domain skill gap on content phases, the live-run-unverifiable-in-CI reality, the still-absent `issue-series-structure.md` reference (out of this leaf's scope), and any check that could not run with its reason.
12. **Write the verification report** consolidating all command output, the contract-alignment walk, and the readiness verdict.

## Review Addendum

This brief is the active execution contract. No repair items are open; the leaf has not yet been checked. Carry these synthesis-settled execution decisions as binding:

- Artifact home is this leaf's `implementation/` folder (settled; both consultants agree).
- Static gate is `contracts:verify` plus the five named blueprint-binding hook tests run directly, never the full `framework:verify` suite (settled).
- The research-article README reconciliation is a defect-fix-boundary *candidate*, not a pre-authorized edit: execution re-confirms disk state and the binary boundary test before editing, and falls back to a residual-risk entry otherwise (settled, with Codex's guard folded in).
- Adopt the tighter browser-run-manifest schema check (op entries without control-flow keys) and keep the `issue-series-structure.md` drift on the residual list (settled).

### Defect-fix boundary test (binary gate, inherited from planning)

An in-surface edit to a merged manifest/umbrella/script is permitted **only when both** hold:

- (a) a repo-owned verification command or schema check actually fails, **or** one contract text provably contradicts another contract text; **and**
- (b) the edit restores the already-specified contract rather than adding new behavior, a new phase, a new deliverable, or a new skill.

If `contracts:verify` is green and a surface is merely "improvable," it is out of scope and belongs on the residual-risk list, not in a diff. Every edit made under this lane is recorded in `implementation/defect-fix-log.md` with its justifying failure.

### Review - Claude

- Last review date: 2026-06-14
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: Verification content is complete and independently re-confirmed: `contracts:verify` green (exit 0; only unrelated `test-audit-backlink-portfolio` warnings), the boundary-test README edit is minimal and contract-restoring (3 existing research-article rows, no new behavior), the three research-article files exist on disk, and spot-checked blueprint-binding hook tests pass (`test-blueprint-pack-refs` 5/0, `test-browser-run-manifest-schema` 7/0). This agrees with the Codex content verdict. One orthogonal blocker - git-state, not verification-content: the work product is split across two divergent branches.

#### Fix Checklist
- [x] Reconcile the cross-checkout commit divergence so a single merge source carries the complete set (four deliverables + `plan.md` + `state.yaml` + the README boundary edit).
  - [x] `main` HEAD `c90646d0` ("implementation complete") holds the deliverables/`plan.md`/`state.yaml` but NOT the README edit; worktree branch `5a64cc0b` ("finalize changes") holds ONLY the README edit. `git branch --contains` confirms the two have diverged. Bring both onto the worktree branch (the merge source) so `verification-report.md` and `defect-fix-log.md` ship alongside the README edit they document.
  - [x] Resolve the duplicate uncommitted deliverable copies dirty in the worktree (already committed on `main` via `c90646d0`) so the D-merge `auto-commit-if-dirty` step does not create conflicting or duplicate commits.
- [x] Re-check that merging the worktree branch into `main` yields a coherent tree: the README Artifacts table shows the three research-article rows AND all four deliverables are present, with no leftover divergent `plan.md`/`state.yaml` add/add or modify/modify conflict.

### Review - Codex

- Last review date: 2026-06-14
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Contract review found no required fixes. The implementation matches the verification-only brief, keeps live-run limits explicit, and confines the single product edit to the logged README boundary-test fix.

#### Fix Checklist
- [x] No required fixes from Codex review.

### Repair - Codex

- Last repair date: 2026-06-14
- Repair agent: Codex
- Issue state after repair: C-ready
- Merge readiness after repair: merge-ready, awaiting operator approval
- Summary: Rebased `worktree-pr-blueprint-integration` onto the control-root checkpoint so the branch tree contains the four implementation artifacts, current `plan.md`, `state.yaml`, and the README boundary edit. Removed only duplicate inert worktree issue-snapshot dirt after confirming it matched the control-root artifacts.

### QA Re-check - Codex

- Last review date: 2026-06-14
- Checked by agent: Codex QA reviewer
- Checker LLM: Codex (GPT-5)
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: QA found no contract/content regression and confirmed the merge result changes only the README boundary rows. QA caught that `main` advanced after the first repair rebase; Codex refreshed `worktree-pr-blueprint-integration` onto the then-current `main` before final sign-off.

#### Fix Checklist
- [x] Refresh `worktree-pr-blueprint-integration` onto current `main` and rerun the branch-composition checks.
  - [x] `git merge-base --is-ancestor main worktree-pr-blueprint-integration` passes against current `main`.
  - [x] `main...worktree-pr-blueprint-integration` diff shows only `.claude/workspaces/seo/data-led-pr-campaign/README.md`.
  - [x] Leaf issue-artifact diff against `main...worktree-pr-blueprint-integration` is empty; the four implementation artifacts and state are not branch deltas.

## Regression Checklist

- [x] Existing SEO blueprints still verify (`contracts:verify` global verdict unchanged except for any logged boundary-test fix).
- [x] The merged manifest remains pure markdown; prompt templates are not embedded in the manifest body.
- [x] Media-list / outreach artifacts remain absent from production contracts.
- [x] No ChatGPT credential or account data is recorded anywhere in the artifacts.
- [x] The dynamic ChatGPT flow is not promoted to a flat browser pack.
- [x] No merged manifest/umbrella/script surface is edited except under a satisfied, logged boundary-test fix.
- [x] The research-QA code gate is preserved and tested, not reimplemented.

## Rollout Notes

This leaf changes no runtime behavior; its output is verification evidence plus at most one boundary-test README correction. If any blueprint-binding check fails or the live-run smoke is not performed, the readiness verdict stays "framework-contract-verified, live-run pending" and the blocker is recorded — the blueprint is never presented as production-ready while the PR-domain skill gap or an unrun check stands.

## Done Means

- `bun run contracts:verify` output is captured, with PR-blueprint findings attributed separately from unrelated drift.
- The five blueprint-binding hook tests are run directly and recorded run/pass/fail.
- The verification report walks the real ten-phase spine, shows the research-QA gate blocking final copy (live-script evidence cited), and confirms the deliverable/two-root/browser-lane/no-stop contracts against the live surfaces.
- The research-article README mismatch is either fixed under the boundary test (and logged) or recorded as a residual risk.
- The manual dry-run contract, residual-risk list, and defect-fix log exist under `implementation/`.
- Readiness is reported as "framework-contract-verified, live-run pending" unless every advisory has a documented promotion path.
- The leaf can move to the check phase.

## Grounding Anchors

- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-draft.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-deliverables.mjs`
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-deliverables.mjs`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/schemas/browser-run-manifest.schema.yaml`
- `.claude/schemas/blueprint.schema.yaml`
- `package.json`
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- The pre-synthesis implementation brief framed this leaf as "assemble the leaves," but the assembly is already merged on this checkout; the brief is re-grounded to verification-only. (resolved this synthesis pass)
- `contracts:verify` returns a single global verdict across all blueprints; findings must be attributed by the PR-blueprint path prefix, not read as a bare pass/fail for this leaf. (recorded; verification report carries the attribution)
- `contracts:verify` validates only the `## Phase Contracts` coverage tables, not pack-refs/call-refs/extension-points; those need the blueprint-binding hook tests run directly. (resolved; folded into the execution steps)
- The umbrella README `## Artifacts` table omitted the research-article scripts and test that exist on disk and are required by the same README's runtime pack and deliverable contract; the mismatch was reconciled under the binary boundary test by adding the three missing research-article Artifacts rows. (resolved at execution)
- `issue-series-structure.md` is named by the framework reference index but absent in this checkout; this leaf must not claim the drift is fixed. (open, out of this leaf's scope)

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-14: Implementation synthesis. Rewrote the execution brief from the stale "assemble" framing to verification-only over the already-merged blueprint. Merged both consultants' converged shape (four artifacts under `implementation/`, `contracts:verify` primary signal, manual ChatGPT smoke, binary defect-fix boundary test) and settled the three Claude-pressed/Codex-accepted deltas: artifact placement under `implementation/`, the five blueprint-binding hook tests run directly beyond `contracts:verify`, and the confirmed research-article README Artifacts-table reconciliation under the boundary test (with Codex's re-confirm-then-edit-or-log guard). Adopted Codex's tighter browser-run-manifest schema check and its `issue-series-structure.md` residual entry. No open user fork.
- 2026-06-14: Review by Codex using Codex (GPT-5). Checked the active worktree implementation against the verification-only contract, reran `contracts:verify`, the five blueprint-binding hook tests, and the three data-led PR script suites. No required fixes were found; issue remained C-ready and merge-ready pending operator approval.
- 2026-06-14: Review by Claude using Claude Opus 4.8 (claude-opus-4-8). Independently re-confirmed the verification content (contracts:verify green, boundary-test README edit minimal/contract-restoring, research-article files present, pack-refs and run-manifest-schema hook tests pass) and opened one orthogonal git-state blocker: product README change on the worktree branch while issue artifacts/state lived only in the control-root checkpoint.
- 2026-06-14: Repair by Codex using Codex (GPT-5). Reconciled the branch composition by clearing duplicate inert issue-snapshot dirt from the worktree, rebasing `worktree-pr-blueprint-integration` onto the control-root checkpoint, confirming `main` is an ancestor of the branch, confirming `main...worktree-pr-blueprint-integration` contains only the README boundary edit, and re-running the core static gates. Claude's C-fix checklist is resolved.
- 2026-06-14: QA re-check by Codex using Codex (GPT-5). Fresh contract gates still passed and the merge result still changed only the README boundary row repair. QA found current `main` had advanced after the first repair checkpoint; Codex refreshed the branch onto current `main` and reran branch-composition checks before final sign-off.
