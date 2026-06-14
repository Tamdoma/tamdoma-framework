# Planning Brief

Parent seed: `issues/open/pr-blueprint-phasing.md`
Series: `issues/open/pr-blueprint-phasing/`
Phase: `05-integration-verification`
Issue root: `issues/open/pr-blueprint-phasing/05-integration-verification/13s-pr-blueprint-integration/`

## User Intent Snapshot

Requested change: Plan the integration leaf for the PR blueprint. On this checkout the assembly already happened and merged, so this leaf is a verification-and-documentation gate over the already-built blueprint, not an assembly job.

Outcome sought: A trustworthy readiness verdict for the SEO-workspace data-led PR blueprint — one that proves the manifest, umbrella artifacts, skills, prompt contracts, research-QA gate, browser evidence, and the three hard deliverables form one coherent system, and that states the true readiness ("framework-contract-verified, live-run pending") instead of a fabricated end-to-end pass.

Why this matters now: Individual leaves can each be correct while the whole blueprint still fails if phase handoffs, checkpoints, browser evidence, or deliverable paths do not line up — and a green static check can be mistaken for a working live ChatGPT campaign.

Constraints and exclusions: Do not declare the blueprint production-ready while any content phase remains advisory without a documented promotion path. Do not edit merged manifest/umbrella/script surfaces except under the defect-fix boundary test below. Do not add media-list building, journalist prospecting, outreach, or website page building. Do not bypass the no-stop invariant. Do not force the live ChatGPT path into CI.

Decision trigger: The plan is ready when implementation can run the repo-owned verification commands against the merged blueprint, document the manual live-run smoke, and produce a residual-risk list — without reopening settled surfaces.

## Scope

- Verify (not assemble) the merged blueprint manifest `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` and its sibling umbrella `.claude/workspaces/seo/data-led-pr-campaign/` as one system.
- Verify each phase consumes a real prior-phase artifact, walking the manifest's actual ten-phase spine (ending in `pr-final-review`), not an idealized chain.
- Verify the three final hard deliverables are the press release PDF, research article markdown, and journalist pitch markdown, with press-release markdown retained only as PDF render source.
- Verify `browser-core` is the only browser-automation lane and the no-stop invariant is present.
- Verify the source prompt is preserved as snapshot/umbrella input rather than embedded inline.
- Produce a manual dry-run contract for the live ChatGPT path and a residual-risk list.

## Non-Goals

- Do not add new feature scope at integration time.
- Do not add media-list building, journalist prospecting, outreach sending, or website article page building.
- Do not silently waive missing enforcement.
- Do not edit merged manifest/umbrella/script surfaces for improvement, restructuring, or polish — only under the defect-fix boundary test.
- Do not require live `seo/deliverables/pr/` output files to exist before a campaign run.
- Do not promote a browser pack for the dynamic ChatGPT flow.

## Deliverables

- Integration verification report: the run log of the repo-owned verification commands and their results.
- Manual dry-run contract for the operator-driven live ChatGPT path.
- Residual-risk list (the readiness-honesty surface).
- Defect-fix log: any in-surface edit made under the boundary test, with the failing check or contradicting contract texts that justified it. Empty is the expected default.

## Inputs Reviewed

- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (merged manifest, ten phases, populated `## Phase Contracts`).
- `.claude/workspaces/seo/data-led-pr-campaign/README.md` (umbrella contract: deliverable naming, two-root split, Placeholder Gate).
- `.claude/workspaces/seo/data-led-pr-campaign/scripts/*.mjs` (the three draft + three deliverable scripts enforcing the research-QA gate).
- `.claude/workflow/scripts/contracts-verify.ts` (the Phase Contracts checker).
- `issues/open/pr-blueprint-phasing/SERIES.md`, `issues/open/pr-blueprint-phasing/source-pr-prompt.md`.
- `.claude/schemas/blueprint.schema.yaml` (frontmatter shape validator).

## Findings

- The assembly is already merged: the manifest exists with all ten phases and a populated `## Phase Contracts` section, the umbrella ships schemas/templates/scripts/examples/tests, and the phase 01-04 leaf folders are gone (post-merge cleanup). This leaf is therefore verification-only.
- The dominant live risks are the inverse of the brief's original "false readiness from a bare manifest": (1) green static checks being mistaken for a working live ChatGPT workflow, and (2) scope creep where "integration" silently reopens or "improves" merged leaf surfaces.
- `bun run contracts:verify` is the operative gate — it validates the Phase Contracts (handoff-schema rows plus the `deterministic-deliverable-verification` final-review barriers) and returns `contracts: ok` on this checkout. The frontmatter schema `.claude/schemas/blueprint.schema.yaml` is only a shape check, not the cross-phase contract proof.
- The research-QA gate is real and enforced in code: all three deliverable script families hard-`throw` unless `research-qa.md` is `status: approved`, and stamp `consumed_research_qa` (`.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`, `.../research-article-draft.mjs`, `.../journalist-pitch-draft.mjs`, and the three `*-deliverables.mjs` siblings). Integration preserves and tests these gates; it does not reimplement them.
- The manifest self-rates content phases Medium confidence with "PR-domain skill missing" (every content phase is pinned to the generic global `browser-core`). This is the primary false-readiness surface and must be carried as a named residual risk, not waived.
- The live ChatGPT path cannot be CI-gated (operator-owned login and model state), so the smoke is a documented manual dry run; `seo/deliverables/pr/` is legitimately absent until a campaign runs.

## Judge Synthesis

Both consultants converged on substance, and the one open fork was conceded during the debate. Codex's independent position opened with "start integration after the phase-01 leaves are approved, then assemble the accepted decisions into the manifest." Claude's rebuttal showed that premise is overtaken by events — the manifest and umbrella are already merged, so "assembling into" them means editing settled surfaces, which is the very scope creep Codex's own risk section forbids. Codex's rebuttal addendum accepted this and shifted to "verify the assembled system and document residual readiness truth." There is no live assemble-versus-verify disagreement remaining.

The operator-requested deeper round (rebuttal-of-rebuttal) produced one genuine addition rather than a new fork: a **defect-fix boundary test**. Both sides already agreed integration may make the smallest safe fix when verification finds a concrete defect, but "concrete defect" is soft enough to become a scope-creep loophole. The synthesized decision hardens it into a binary gate (below).

Across the six planning lenses: QA — the verification commands plus the manual dry-run contract cover both automatable and non-automatable surfaces. Systems — verifying the live manifest spine (not an idealized chain) prevents looking for consumers that do not exist. Security — no new attack surface; the no-stop invariant and single browser lane are verified as contract text. Scale — scoping to blueprint-binding checks avoids coupling sign-off to unrelated suite drift. Intent — the readiness verdict is honest ("framework-contract-verified, live-run pending"), which is exactly what the brief's constraints demand. DRY — integration consumes enforcement the framework already owns rather than adding parallel checks.

### Defect-fix boundary test (the deeper round's contribution)

An in-surface edit to a merged manifest/umbrella/script is permitted **only when both** hold:

- (a) a repo-owned verification command or schema check actually fails, **or** one contract text provably contradicts another contract text; **and**
- (b) the edit restores the already-specified contract rather than adding new behavior, a new phase, a new deliverable, or a new skill.

If `contracts:verify` is green and a surface is merely "improvable," it is out of scope and belongs on the residual-risk list, not in a diff. Every edit made under this lane is recorded in the defect-fix log with its justifying failure.

## Decision

Run this leaf as **verification-only over the already-merged blueprint**. The implementation produces three artifacts — a verification report, a manual dry-run contract, and a residual-risk list — plus an (expected-empty) defect-fix log. It executes the repo-owned verification commands, walks the manifest's real ten-phase spine, confirms the research-QA gate and deliverable contracts against the umbrella README and the live scripts, and reports readiness as "framework-contract-verified, live-run pending" unless every advisory has a documented promotion path. Merged surfaces are edited only under the defect-fix boundary test. No user fork remains; the plan awaits approval to begin implementation planning.

## Dependencies

- The merged manifest and umbrella must remain the accepted, settled surfaces (they are, post-merge).
- `bun run contracts:verify` and the blueprint-binding subset of `bun run framework:verify` must be runnable in this checkout.

## Detailed Checklist

### Confirm assembled state (verification-only premise)

- [ ] Confirm manifest + umbrella present and phase 01-04 leaf folders absent (merged/cleaned), establishing the verification-only premise.

### Static verification (automatable now)

- [ ] `bun run contracts:verify` -> capture `contracts: ok`; record any PR-blueprint finding separately from unrelated suite warnings (e.g. `test-audit-backlink-portfolio`).
- [ ] Run the blueprint-binding subset of `framework:verify` (blueprint pack-refs, blueprint call-refs, `browser-run-manifest` schema); record results. Note the absence of a dedicated PR-blueprint `test:*` runner rather than inventing one.
- [ ] `rg` placeholder-residue scan across manifest + umbrella, honoring the umbrella's `templates/runtime-pack/` `<FILL: ...>` Placeholder Gate exemption.
- [ ] `rg` scan confirming media-list / journalist-prospecting / outreach scope appears only as explicit exclusion, never as a phase or contract.

### Contract alignment (against the live manifest spine)

- [ ] Walk the manifest's actual ten-phase spine; confirm each phase consumes a real prior-phase artifact and the spine ends in `pr-final-review`. Do not look for a standalone "ideation" phase — angle work is folded into `pr-angle-review`.
- [ ] Confirm Phase Contracts classify every cross-phase promise as blocking, advisory, or no-blocking, and that advisory contracts name their production-readiness promotion criterion.
- [ ] Confirm operator checkpoints land after angle review, research QA, and each of the three deliverables.
- [ ] Verify the research-QA gate blocks final copy via the `consumed_research_qa` contract and the live script throws (`press-release-draft.mjs`, `research-article-draft.mjs`, `journalist-pitch-draft.mjs` + `*-deliverables.mjs`).

### Deliverable alignment (against the umbrella README contract, not runtime presence)

- [ ] Hard deliverables defined under `seo/deliverables/pr/`; runtime evidence under `.spec/workspaces/seo/` (two-root split per the umbrella README).
- [ ] Press release PDF naming `{client}-press-release-mm-dd-yyyy.pdf`; research article `research-article-mm-dd-yyyy.md`; journalist pitch `journalist-pitch-mm-dd-yyyy.md`.
- [ ] Press-release markdown retained as PDF render source only, not marketed as a fourth client deliverable.
- [ ] Media-list artifacts absent from production contracts.

### Prompt and research flow

- [ ] Source prompt preserved as snapshot/umbrella input (`prompt_snapshot` digest + `templates/runtime-pack/source-prompt.md` skeleton + retained `issues/open/pr-blueprint-phasing/source-pr-prompt.md`); confirm no inline embed in the manifest.
- [ ] Selected angle blocks research; research QA blocks final copy.

### Browser evidence

- [ ] Every phase `skill:` is `browser-core` or `manual`; Constraint 3 pins the single Tier-1 `connectors/browser-automation` lane with no alternate browser MCP.
- [ ] No-stop invariant (Constraint 7) present in browser/run guidance.
- [ ] Browser run-manifest/log paths defined; pack promotion remains evidence-based and does not encode dynamic ChatGPT branching.

### Runtime smoke and honesty surfaces

- [ ] Write the manual dry-run contract for the operator-driven live ChatGPT path; do not block readiness on `seo/deliverables/pr/` existing.
- [ ] Write the residual-risk list: PR-domain skill gap on content phases, live-run-unverifiable-in-CI, and any check that could not run with its reason.
- [ ] Report status as "framework-contract-verified, live-run pending" rather than "production-ready" unless every advisory has a documented promotion path.

### Scope-protection (defect-fix boundary)

- [ ] Confirm no merged manifest/umbrella/script surface was edited unless the defect-fix boundary test was satisfied; record each such edit and its justifying failure in the defect-fix log.

## Acceptance Criteria

- `bun run contracts:verify` returns `contracts: ok` and the result is recorded, with any unrelated suite warnings separated out.
- The verification report walks the manifest's real ten-phase spine and shows the research-QA gate blocking final copy (live-script evidence cited).
- The final deliverable set is exactly the press release PDF, research article markdown, and journalist pitch markdown, with press-release markdown retained as PDF source; verified against the umbrella README contract, not runtime presence.
- `browser-core` is the only browser-automation lane and the no-stop invariant is present in the workflow contract.
- The residual-risk list names the PR-domain skill gap and the live-run-unverifiable-in-CI reality; readiness is reported as "framework-contract-verified, live-run pending" unless every advisory has a documented promotion path.
- The defect-fix log is empty, or each entry cites a failing repo-owned check or a contract contradiction that satisfies the boundary test.

## Done Means

Planning defines a verification-and-residual-risk contract over the already-merged blueprint, with a binary defect-fix boundary that prevents scope creep, and an honest readiness verdict. Both consultants have written independent positions and rebuttal addendums, the operator-requested deeper round is resolved, and `plan.md` records the merged decision with no open user fork.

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
- `.claude/schemas/blueprint.schema.yaml`
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- The original brief framed this leaf as "assemble the leaves," but the assembly is already merged on this checkout; the brief has been re-grounded to verification-only. (resolved this synthesis pass)
- The original brief's header and Inputs cited `issues/pr-blueprint-phasing/...` paths; the live paths are under `issues/open/pr-blueprint-phasing/...`. Header corrected. (resolved)
- `.claude/schemas/blueprint.schema.yaml` is a frontmatter shape check, not the cross-phase contract proof; `contracts:verify` is the operative gate. Verification must cite `contracts:verify` as the real signal. (resolved)
- Codex's independent-position phase chain named a standalone "ideation" phase; the live manifest folds angle work into `pr-angle-review`. Verification walks the real spine. (resolved)
- `issue-series-structure.md` is named by the framework reference index but absent in this checkout; integration must not claim this drift is fixed unless a later implementation restores or corrects the reference. (open, out of this leaf's scope)

## Addendum Log

- 2026-05-27: Integration leaf materialized after earlier phase leaves.
- 2026-06-14: Independent positions (Claude, Codex) and rebuttal addendums written; operator-requested rebuttal-of-rebuttal resolved.
- 2026-06-14: Planning synthesis. Merged to verification-only over the already-merged blueprint; adopted Codex's honest-advisory/anti-overreach/manual-smoke stance and Claude's verification-only reframing; added the binary defect-fix boundary test from the deeper round; corrected stale `issues/pr-blueprint-phasing/` header paths to the live `issues/open/...` paths. No open user fork.
