# Position

The brief frames this leaf as "assemble the PR blueprint leaves into one verified workflow," but on this checkout the assembly has already happened and merged: the manifest `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` exists with all ten phases and a fully populated `## Phase Contracts` section, and its sibling umbrella `.claude/workspaces/seo/data-led-pr-campaign/` ships the schemas, templates, scripts, examples, and tests the earlier leaves owned. The phase 01-04 leaf folders and the parent seed are gone, consistent with this repo's post-merge folder-cleanup pattern. So integration is no longer an assembly job — it is a **verification-and-documentation** leaf over an already-built system.

That reframing matters because the dominant risk shifts. The brief's stated worry is false readiness (a manifest existing while skills/artifacts/evidence are only planned). The artifacts now exist, so the live risk is the inverse: (1) green static checks being mistaken for a working live ChatGPT workflow, and (2) scope creep where "integration" silently re-opens or "improves" merged leaf surfaces. The lowest-net-complexity execution is a read-only verification pass that consumes the framework's existing enforcement and adds no new framework code unless a concrete gap is found.

The single most important honest finding integration must surface: every content phase is pinned to the generic global `browser-core` skill, and the manifest's own Skill Gap Analysis rates them Medium confidence with "PR-domain skill missing" (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). A blueprint that passes `contracts:verify` while its content phases have no PR-domain skill is exactly the advisory-without-promotion-path case the brief's Constraints forbid declaring "ready" without documenting.

# Recommended Direction

Run this leaf as verification-only, producing a verification report plus a residual-risk list — not new framework surfaces.

1. **Static verification (automatable now).**
   - `bun run contracts:verify` — already returns `contracts: ok` on this checkout, which proves the manifest's Blocking handoff-schema rows and the four `deterministic-deliverable-verification` final-review barriers are internally coherent (`.claude/workflow/scripts/contracts-verify.ts`, `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
   - Run the narrow blueprint-relevant checks rather than insisting the whole suite must pass for sign-off: blueprint pack-refs, blueprint call-refs, and `browser-run-manifest` schema validation are the ones that bind this blueprint (`bun run framework:verify` chains them; the PR blueprint has no dedicated `test:*` runner the way satellite-network does — note that absence rather than invent one).
   - `rg` placeholder-residue scan across the manifest and umbrella, honoring the umbrella's own exemption that `templates/runtime-pack/` `<FILL: ...>` tokens are intentional (`.claude/workspaces/seo/data-led-pr-campaign/README.md` Placeholder Gate).
   - `rg` media-list scan to confirm media-list/journalist-prospecting/outreach scope appears only as explicit exclusion, never as a phase or contract.
   - Contract/naming verification against the umbrella README, not against runtime presence: the deliverable filename patterns (`{client}-press-release-mm-dd-yyyy.pdf/.md`, `research-article-mm-dd-yyyy.md`, `journalist-pitch-mm-dd-yyyy.md`) and the two-root split (`seo/deliverables/pr/` for hard output, `.spec/workspaces/seo/` for runtime evidence) are defined in `.claude/workspaces/seo/data-led-pr-campaign/README.md`.
   - Browser-lane verification: confirm every phase `skill:` is `browser-core` or `manual` and that Constraint 3 pins the single Tier-1 `connectors/browser-automation` lane with no alternate browser MCP (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
   - Prompt preservation: confirm the source prompt is referenced as snapshot/umbrella input and not embedded inline, via the `filled-prompt` `prompt_snapshot` digest contract and the `templates/runtime-pack/source-prompt.md` skeleton (`.claude/workspaces/seo/data-led-pr-campaign/README.md`), with the live prompt retained at `issues/open/pr-blueprint-phasing/source-pr-prompt.md`.
   - Gate/checkpoint verification: confirm the research-QA gate blocks final copy (Constraint 1 + handoff `PCC-DLPR-005` + the writers' `consumed_research_qa` frontmatter) and that operator checkpoints land after angle review, research QA, and each of the three deliverables (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
   - No-stop invariant present in browser guidance (Constraint 7, `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

2. **Runtime smoke (cannot be automated — document, do not block on artifacts).** The live path drives `chatgpt.com` through `browser-core` with operator-owned login and model state, so a real run cannot be CI-gated. `seo/deliverables/pr/` is a runtime output root and is legitimately absent until a campaign runs; integration must verify the *contract names it*, not its presence. Deliver a manual dry-run contract describing the operator-driven smoke instead of asserting a passing live run.

3. **Residual-risk list (the readiness honesty surface).** Record, at minimum: the PR-domain skill gap on all content phases; the live ChatGPT path being unverifiable in CI; and any check that could not run, with the reason. Do not declare the blueprint "production-ready" — declare it "framework-contract-verified, live-run pending," which is the accurate state the brief's Constraints demand.

# Risks

- **False readiness from green static checks.** `contracts: ok` verifies contract coherence, not that the human ChatGPT workflow produces the three deliverables. Treating the green check as end-to-end readiness is the core trap; the residual-risk list is the mitigation.
- **Scope creep into merged leaves.** The merged manifest/umbrella are accepted artifacts. Editing them under "integration" reopens settled acceptance surfaces. Integration should change framework files only if verification finds a concrete, named defect.
- **PR-domain skill gap treated as silent pass.** The manifest self-rates content phases Medium / "PR-domain skill missing." Letting that ride without a documented promotion path violates the brief's exclusion against declaring readiness on advisory-only contracts.
- **Stale brief inputs.** The brief cites `issues/pr-blueprint-phasing/SERIES.md` and a parent seed that no longer resolve at those paths post-merge, and a `seo/` artifact_root vs the actual `seo/deliverables/pr/` runtime root. Integration should verify against live surfaces, not the brief's stale path strings.
- **Over-running `framework:verify`.** The full suite includes many checks unrelated to this blueprint (and currently emits unrelated `test-audit-backlink-portfolio` warnings). Gating PR-blueprint sign-off on the entire suite couples this leaf to unrelated drift; scope the pass to the blueprint-binding checks.

# Simpler Alternative

Write no verification script and create no new framework surface. Integration is a consumer of enforcement the framework already owns — `contracts:verify`, the `validate-handoff-schema` hook, the `deterministic-deliverable-verification` barriers, the `browser-run-manifest` schema, and the umbrella's documented contracts. The leaf's whole deliverable set is: (a) a run log of the existing verification commands with their results, (b) a manual dry-run contract for the live ChatGPT path, and (c) a residual-risk list. If every static check passes and the only open items are the inherently-manual live run and the named PR-domain skill gap, integration is complete and the leaf reports "framework-contract-verified, live-run pending" rather than fabricating an end-to-end pass.

# Checklist

- [ ] Confirm assembled state: manifest + umbrella present, phase 01-04 leaf folders absent (merged/cleaned), so integration is verification-only.
- [ ] `bun run contracts:verify` -> capture `contracts: ok` and confirm no PR-blueprint findings (separate the unrelated `test-audit-backlink-portfolio` warnings).
- [ ] Run the blueprint-binding subset of `framework:verify` (pack-refs, call-refs, browser-run-manifest schema); record results.
- [ ] `rg` placeholder scan on manifest + umbrella, honoring the `templates/runtime-pack/` `<FILL>` exemption.
- [ ] `rg` scan confirming media-list / outreach scope is exclusion-only.
- [ ] Verify deliverable filename patterns and the `seo/deliverables/pr/` vs `.spec/workspaces/seo/` two-root split against the umbrella README contract (not runtime presence).
- [ ] Verify every phase `skill:` is `browser-core` or `manual` and Constraint 3 pins the single browser lane.
- [ ] Verify prompt-preservation contract (`prompt_snapshot` digest + `source-prompt.md` template + retained `issues/open/pr-blueprint-phasing/source-pr-prompt.md`); confirm no inline embed in the manifest.
- [ ] Verify research-QA gate blocks final copy and the six operator checkpoints are present.
- [ ] Verify the no-stop invariant (Constraint 7) is present in browser/run guidance.
- [ ] Write the manual dry-run contract for the live ChatGPT path; do not block readiness on `seo/deliverables/pr/` existing.
- [ ] Write the residual-risk list: PR-domain skill gap, live-run-unverifiable-in-CI, any unrunnable check + reason.
- [ ] Confirm no merged leaf surface was edited unless a concrete verification defect required it.
- [ ] Report status as "framework-contract-verified, live-run pending" rather than "production-ready" unless every advisory has a documented promotion path.

## Rebuttal Addendum

Responding to Codex's independent position.

**Where we converge (most of it).** Codex and I land in the same place on the substance: integration is a real verification gate, not a recap; honest advisory contracts beat fake blocking ones; the deliverable set is frozen at the three hard outputs with press-release markdown retained only as render source; browser work must not be forced into a premature flat pack; the smoke is a documented manual dry run because operator-authenticated ChatGPT state cannot be CI-gated; and the load-bearing behavior to prove is "final copy cannot exist before selected-angle and research-QA approval artifacts exist." I do not contest any of that — it matches what the live manifest and umbrella already enforce (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `.claude/workspaces/seo/data-led-pr-campaign/README.md`).

**Where Codex is overtaken by events (the one real divergence).** Codex's Recommended Direction opens with "start integration only after the phase-01 contract leaves have been synthesized and approved" and then "the integration implementation should assemble the accepted decisions into `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` and any sibling umbrella artifacts." On this checkout that premise no longer holds: the manifest exists with all ten phases and a populated `## Phase Contracts` section, the umbrella ships its schemas/scripts/templates/tests, and the phase 01-04 leaf folders plus the parent seed are already gone (merged and cleaned). Integration has no leaves left to wait on and nothing left to assemble. Codex's position reads as if written against the brief's original "assemble" framing rather than re-grounded against the merged artifacts.

**Why that divergence is not harmless.** Codex's own second risk is scope creep at the finish line — but its "assemble the accepted decisions into the manifest" instruction is the mechanism that would cause exactly that. The manifest and umbrella are merged, accepted surfaces; "assembling decisions into" a file that already exists means editing settled artifacts. Taken literally, Codex's direction reopens the very surfaces its risk section says to leave alone. The clean resolution is to drop "assemble" entirely: integration is verification-only and edits a merged framework file solely if a concrete verification defect is found.

**Two sharpenings to Codex's checklist.**
- Codex's "verify blueprint manifest exists and schema passes" understates the operative gate. The binding check is `bun run contracts:verify`, which validates the Phase Contracts (handoff-schema rows plus the four `deterministic-deliverable-verification` final-review barriers) and already returns `contracts: ok` here (`.claude/workflow/scripts/contracts-verify.ts`, `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). The frontmatter schema (`.claude/schemas/blueprint.schema.yaml`) is a shape check, not the cross-phase contract proof; verification should cite contracts:verify as the real signal.
- Codex's idealized phase chain ("prompt intake → ideation → operator review → research build → research QA → final writing → browser recording") is not the actual spine. The live manifest has no standalone "ideation" phase; angle work is folded into `pr-angle-review` (a manual checkpoint consuming `angle-options.md` / `selected-angle.md`) and the spine is the ten named phases ending in `pr-final-review` (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). Verification must walk the manifest's real phases, not the idealized chain, or it will look for a consumer that does not exist.

**Net.** This is near-total agreement with one substantive correction: Codex's "wait then assemble" should become "verify only," because the assembly is already merged. Adopt Codex's honest-advisory, anti-scope-creep, anti-overreach, manual-smoke stance verbatim — it is correct — but bind the verification to the live manifest spine and to `contracts:verify` as the gate, and forbid editing the merged manifest/umbrella absent a named defect.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-14: Independent Claude planning position written. Grounded against the already-merged `data-led-pr-campaign` manifest + umbrella; reframed the leaf from assembly to verification-only and flagged the PR-domain skill gap as the primary false-readiness surface. Noted stale brief paths (parent seed / `issues/pr-blueprint-phasing/`) and the now-resolved `issue-series-structure.md` reference (file absent, but reference index no longer cites it).
- 2026-06-14: Claude rebuttal addendum written against Codex's independent position. Near-total agreement; one substantive correction (Codex's "wait for phase-01 then assemble into the manifest" is overtaken by the merged artifacts and would reopen settled surfaces, so it should become verification-only) plus two checklist sharpenings (cite `contracts:verify` as the gate; walk the live ten-phase manifest spine, not the idealized chain).
