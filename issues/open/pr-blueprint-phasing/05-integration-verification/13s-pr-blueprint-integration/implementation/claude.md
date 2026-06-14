# Position

Execute this leaf as a **verification-only run** over the already-merged blueprint, exactly as the approved planning brief decided — not as the "assemble accepted leaves into the manifest" job the seeded `implementation/plan.md` still implies (`issues/open/pr-blueprint-phasing/05-integration-verification/13s-pr-blueprint-integration/implementation/plan.md`). The manifest and umbrella are already merged, so "assemble" would mean editing settled surfaces, which is the scope creep the planning brief forbids. The execution plan must be re-grounded to verification-only during implementation synthesis; the stale "assemble" wording in the seeded brief should not drive the work.

The implementation is therefore a deterministic evidence-gathering pass that produces four documents — a verification report, a manual dry-run contract, a residual-risk list, and a defect-fix log (expected empty) — by running repo-owned commands against the merged blueprint and recording their real output. The only code edits permitted are those that pass the binary defect-fix boundary test from the planning brief.

# Recommended Direction

## Where the four artifacts live

Write all four outputs as issue-implementation artifacts under this leaf's `implementation/` folder: `implementation/verification-report.md`, `implementation/manual-dry-run-contract.md`, `implementation/residual-risks.md`, and `implementation/defect-fix-log.md`. Rationale grounded in host-codebase fit: the merged manifest and umbrella are read-only under the boundary test, so adding new readiness docs into `.claude/workspaces/seo/data-led-pr-campaign/` would itself be a write to a settled surface (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). A verification run is the issue's work product, and the issue folder is its natural home. If the operator later wants durable blueprint-side readiness docs, promoting the dry-run contract and residual-risk list into the umbrella is a separate, explicitly-approved follow-up — not part of this leaf.

## How to run the static verification honestly

`bun run contracts:verify` is the operative gate, and it resolves to `bun .claude/workflow/scripts/contracts-verify.ts` (`package.json`). It scans every blueprint under `.claude/workspaces/*/blueprints/` and prints `contracts: ok` only when there are zero coverage findings across all of them; otherwise it exits non-zero and prints each finding as ` - <path>:<line> [kind] message` (`.claude/workflow/scripts/contracts-verify.ts`). Because the signal is global, the verification report must capture the full command output and then attribute findings to the PR blueprint by its path prefix `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, recording any unrelated-blueprint findings separately so PR-blueprint sign-off is never blocked by, or hidden behind, drift in another blueprint.

Do not run the whole `bun run framework:verify` suite for sign-off: it chains dozens of unrelated runners (humanizer validators, ahrefs env, design-impeccable, satellite-network blueprint, doc-drift, and more) and would couple this leaf's verdict to unrelated suite state (`package.json`). Instead run the blueprint-binding checks directly: `bun .claude/hooks/tests/test-blueprint-pack-refs.ts`, `test-blueprint-call-refs.ts`, `test-browser-packs-phase-field.ts`, `test-browser-run-manifest-schema.ts`, and `test-blueprint-extension-points.ts` (`package.json`). Record each as run/pass/fail with its reason. Note in the report that there is no dedicated PR-blueprint `test:*` runner and do not invent one — `test:satellite-network-blueprint` is the only blueprint-specific runner and it targets a different blueprint (`package.json`).

## Contract-alignment walk

Walk the manifest's real phase spine and confirm each phase consumes a real prior-phase artifact, ending at `pr-final-review` (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). Confirm the `## Phase Contracts` Blocking/Advisory/No-Blocking classification is what `contracts:verify` actually parses — the verifier requires every phase to be classified in exactly one table and validates evidence paths against its cross-check matrix (`.claude/workflow/scripts/contracts-verify.ts`). Confirm the research-QA gate is enforced in code, not just prose: draft artifacts require `consumed_research_qa` and the umbrella names `research-qa.md` with `status` of `approved|revise|blocked` (`.claude/workspaces/seo/data-led-pr-campaign/README.md`); the report cites the live script throw behavior as evidence rather than restating the contract.

## Deliverable + two-root alignment

Verify the hard-deliverable set against the umbrella README contract, not against runtime presence: press release PDF `{client}-press-release-mm-dd-yyyy.pdf`, research article `{client}-research-article-mm-dd-yyyy.md`, journalist pitch `{client}-journalist-pitch-mm-dd-yyyy.md`, with press-release markdown retained as render source only (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Confirm the two-root split — runtime handoff under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, hard deliverables under `seo/deliverables/pr/` — and confirm `seo/deliverables/pr/` being absent is legitimate until a campaign runs (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).

## One concrete cross-surface mismatch to resolve

The umbrella README Artifacts table enumerates `press-release-draft.mjs`, `press-release-deliverables.mjs`, `journalist-pitch-draft.mjs`, and `journalist-pitch-deliverables.mjs` plus their tests, but does not list `research-article-draft.mjs` or `research-article-deliverables.mjs`, even though the runtime pack requires `research-article.md` with `consumed_research_qa` (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Implementation must resolve this concretely: confirm on disk whether the research-article scripts exist. If they exist, the README Artifacts table is incomplete — a documentation-vs-code mismatch that qualifies for the defect-fix boundary test (the smallest edit restores the already-specified contract by listing the existing scripts). If they do not exist, the runtime contract references an unproduced artifact — a larger finding that goes on the residual-risk list, not a quiet fix. Do not assume either outcome; the report records what disk shows.

## Manual smoke + honesty surface

Write the manual dry-run contract for the operator-driven live ChatGPT path (login and Pro/Extended state are operator-owned, so CI cannot gate it). Write the residual-risk list naming the PR-domain skill gap on content phases (every content phase pinned to the generic global `browser-core`), the live-run-unverifiable-in-CI reality, and any check that could not run with its reason. Report the verdict as "framework-contract-verified, live-run pending" unless every advisory has a documented promotion path (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

# Risks

- **Stale execution framing.** The seeded `implementation/plan.md` still says "assemble accepted leaves into a valid SEO blueprint" (`issues/open/pr-blueprint-phasing/05-integration-verification/13s-pr-blueprint-integration/implementation/plan.md`). If implementation follows it literally, it will edit merged surfaces and break the verification-only decision. Mitigation: re-ground the execution plan to verification-only at synthesis.
- **Global gate misattribution.** `contracts:verify` returns a single global verdict; a finding from another blueprint could be mis-read as a PR-blueprint failure, or a PR-blueprint finding could be lost in noise (`.claude/workflow/scripts/contracts-verify.ts`). Mitigation: attribute every finding by path prefix.
- **Suite over-run.** Running full `framework:verify` invites unrelated failures (env-dependent ahrefs runner, design suites) to block sign-off (`package.json`). Mitigation: run blueprint-binding checks directly.
- **Boundary-test erosion.** "Concrete defect" can be stretched to justify polish edits on merged surfaces. Mitigation: every edit needs a named failing check or a contract-text contradiction logged in the defect-fix log.
- **False production-ready claim.** Green static checks do not prove a working live ChatGPT campaign. Mitigation: fixed verdict wording "framework-contract-verified, live-run pending" while the PR-domain skill gap stands.

# Simpler Alternative

Run only `bun run contracts:verify`, capture `contracts: ok`, and declare the leaf done. Rejected: `contracts:verify` proves Phase Contracts coherence but does not walk deliverable naming, the two-root split, the research-QA code gate, the browser single-lane invariant, or the live-run honesty surface (`.claude/workflow/scripts/contracts-verify.ts`). A single green command is exactly the false-readiness signal the planning brief was written to prevent. The blueprint-binding checks plus the contract walk plus the residual-risk list are the minimum that produces a trustworthy verdict.

# Checklist

## Re-ground the execution plan
- [ ] Rewrite `implementation/plan.md` ordered steps from "assemble" to "verify"; drop the stale assembly framing while preserving the regression and rollout sections.

## Static verification
- [ ] Run `bun run contracts:verify`; capture full output; record `contracts: ok` or attribute each ` - <path>:<line> [kind] msg` finding to the PR blueprint vs. other blueprints.
- [ ] Run `test-blueprint-pack-refs.ts`, `test-blueprint-call-refs.ts`, `test-browser-packs-phase-field.ts`, `test-browser-run-manifest-schema.ts`, `test-blueprint-extension-points.ts`; record run/pass/fail each.
- [ ] Placeholder-residue scan across manifest + umbrella, honoring the `templates/runtime-pack/` `<FILL: ...>` Placeholder Gate exemption.
- [ ] Scan that media-list / journalist-prospecting / outreach appears only as explicit exclusion, never as a phase or contract.

## Contract alignment
- [ ] Walk the manifest's real phase spine to `pr-final-review`; confirm each phase consumes a real prior artifact.
- [ ] Confirm every phase is classified in exactly one Phase Contracts table and advisory rows name a promotion criterion.
- [ ] Confirm operator checkpoints after angle review, research QA, and each of the three deliverables.
- [ ] Confirm the research-QA gate blocks final copy via `consumed_research_qa` with live-script throw evidence cited.

## Deliverable + cross-surface
- [ ] Verify the three hard deliverables and naming against the umbrella README; press-release markdown retained as render source only.
- [ ] Confirm the two-root split; confirm absent `seo/deliverables/pr/` is legitimate pre-run.
- [ ] Resolve the research-article scripts vs. README Artifacts-table mismatch: confirm on-disk presence, then either log a boundary-test fix (table incomplete) or a residual risk (artifact unproduced).

## Honesty surfaces
- [ ] Write `implementation/manual-dry-run-contract.md` for the live ChatGPT path.
- [ ] Write `implementation/residual-risks.md` (PR-domain skill gap, live-run-unverifiable-in-CI, any unrun check).
- [ ] Write `implementation/defect-fix-log.md` (empty unless a boundary-test edit was made, each entry citing its justifying failure).
- [ ] Write `implementation/verification-report.md` consolidating all command output and the readiness verdict.

## Scope protection
- [ ] Confirm no merged manifest/umbrella/script surface was edited except under the satisfied defect-fix boundary test, each logged.

## Done verification
- [ ] Readiness reported as "framework-contract-verified, live-run pending" unless every advisory has a documented promotion path.

## Rebuttal Addendum

Codex's independent implementation position converges with mine on the spine: verification-only over the merged blueprint, re-ground the stale `implementation/plan.md` before execution, produce the same four artifacts, keep the defect-fix log empty unless a repo-owned check fails or two contract texts contradict, treat `contracts:verify` as the primary signal, and write the live ChatGPT path as a manual smoke contract rather than a CI gate. There is no fork on the execution shape. Three deltas are worth carrying into synthesis.

**1. Codex leaves the artifact home unspecified; my placement should stand.** Codex names the four outputs but never says where they are written. I pinned them under this leaf's `implementation/` folder, with the host-fit reason that the merged umbrella is read-only under the boundary test, so writing readiness docs into `.claude/workspaces/seo/data-led-pr-campaign/` would itself be a settled-surface write (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). This is the one concrete execution decision the synthesis must settle, and the issue-folder placement is the choice that does not quietly breach the boundary test.

**2. `contracts:verify` alone under-covers the blueprint; the blueprint-binding hook tests must be named.** Codex's minimum path runs `contracts:verify` (step 2) and checks the browser-run-manifest schema directly (step 6), but it does not name runners for blueprint pack-refs, call-refs, or extension-points. Those are separate hook tests bundled inside `hooks:selftest` — `test-blueprint-pack-refs.ts`, `test-blueprint-call-refs.ts`, and `test-blueprint-extension-points.ts` (`package.json`) — and `contracts:verify` only validates the `## Phase Contracts` coverage tables, not pack/call/extension references (`.claude/workflow/scripts/contracts-verify.ts`). Running them directly (rather than the whole `framework:verify` suite, which Codex and I both want to avoid binding sign-off to) is the way to get full static coverage without the unrelated-suite drift Codex flags in its own risk list. Synthesis should adopt the explicit blueprint-binding test set, not `contracts:verify` as the sole static gate.

**3. The research-article README mismatch is now confirmed, not hypothetical.** Codex cites all six script families in step 5 — including `research-article-draft.mjs` and `research-article-deliverables.mjs` — as live evidence of the research-QA gate, treating them as present. They are present: a directed scan this turn confirmed all six `.mjs` scripts exist on disk (`.claude/workspaces/seo/data-led-pr-campaign/scripts/`). But the umbrella README Artifacts table enumerates only the press-release and journalist-pitch script/test rows and omits the research-article pair, while the runtime pack still requires `research-article.md` with `consumed_research_qa` (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). That is a real documentation-versus-code mismatch and a clean defect-fix-boundary candidate: the smallest edit adds the two missing Artifacts rows to restore the already-specified contract, adds no new behavior, and is logged. Codex's position would verify the gate but walk past the README gap; synthesis should fold in the reconciliation.

Where Codex is sharper and I accept its additions: it specifies the browser-evidence check against `.claude/schemas/browser-run-manifest.schema.yaml` including op entries without control-flow keys (a tighter check than my browser line), and it keeps the still-absent `issue-series-structure.md` reference-index drift on the residual-risk list with the `Test-Path` evidence (`.claude/docs/reference-index.md`). Both should be merged into the execution plan. Net: agreement on shape, plus settle artifact placement (mine), name the blueprint-binding hook tests (mine), and reconcile the confirmed research-article README omission under the boundary test.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-14: Independent Claude implementation position written against the approved verification-only planning decision; grounded this turn in `package.json` (`contracts:verify`, `framework:verify` breadth, blueprint-binding hook tests), `.claude/workflow/scripts/contracts-verify.ts` (global scan + finding format), and `.claude/workspaces/seo/data-led-pr-campaign/README.md` (deliverable/two-root contract and the research-article Artifacts-table omission). Rebuttal addendum left pending.
- 2026-06-14: Claude rebuttal addendum written against Codex's independent implementation position. Converged on the verification-only shape; pressed three deltas (artifact placement under `implementation/`, naming the blueprint-binding hook tests beyond `contracts:verify`, and the confirmed research-article README Artifacts-table omission); accepted Codex's tighter browser-run-manifest schema check and its `issue-series-structure.md` residual entry. Directed scan confirmed all six `.mjs` scripts exist on disk (`.claude/workspaces/seo/data-led-pr-campaign/scripts/`).
