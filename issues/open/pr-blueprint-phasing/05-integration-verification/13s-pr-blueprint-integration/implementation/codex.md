# Position

The implementation should not execute the current broad stub in `implementation/plan.md` as written. It should first be synthesized down to the planning decision: a verification-only execution pass over the already-merged `data-led-pr-campaign` manifest and umbrella, with edits allowed only under the defect-fix boundary test. The live blueprint is already present as a ten-phase SEO manifest with `## Phase Contracts`, `browser-core`/manual phase ownership, `seo/deliverables/pr/` hard-output constraints, and no-stop browser guidance, so the implementation target is evidence and readiness truth, not assembly. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`

The primary executable signal is `bun run contracts:verify`, because the framework docs define Phase Contracts as the cross-phase promise surface and the repo script checks blueprint Phase Contracts against known enforcement layers. I ran it in this pass; it returned `contracts: ok` with unrelated warning output under `test-audit-backlink-portfolio`, which should be recorded as unrelated suite drift rather than as a PR-blueprint failure. `.claude/docs/framework-overview.md`; `.claude/workflow/scripts/contracts-verify.ts`; `package.json`

Implementation should produce a verification report, manual live-run smoke contract, residual-risk list, and defect-fix log. The defect-fix log should be empty unless a repo-owned check fails or two accepted contract surfaces contradict each other. That boundary preserves the planning synthesis and keeps "integration" from turning into opportunistic manifest or script editing.

# Recommended Direction

Rewrite the implementation execution brief during synthesis before execution. The rewrite should remove or narrow stale steps such as "assemble blueprint manifest references," "run framework verification" as an undifferentiated requirement, and "fixture or manual dry-run smoke as available." Replace them with a concrete verification sequence that walks the synthesized planning checklist and records results against the live surfaces.

The minimum execution path should be:

1. Confirm the planning premise: the manifest and umbrella exist, the phase 01-04 implementation leaves have been merged/cleaned up, and this leaf is only verifying the accepted system.
2. Run `bun run contracts:verify`; record `contracts: ok` plus the existing unrelated `test-audit-backlink-portfolio` warnings separately.
3. Walk the manifest's actual ten-phase spine from `pr-campaign-preflight` through `pr-final-review`; verify it ends in `pr-final-review` and uses the blocking Phase Contract rows already present. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
4. Verify the umbrella's two-root model and deliverable contract: runtime state under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`, hard deliverables under `seo/deliverables/pr/`, and the press-release markdown treated as render source/archive rather than a fourth promised client deliverable. `.claude/workspaces/seo/data-led-pr-campaign/README.md`
5. Verify research QA is a live gate by citing the script families that throw unless `research-qa.md` is approved and stamp `consumed_research_qa`. `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/press-release-deliverables.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-deliverables.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/journalist-pitch-deliverables.mjs`
6. Verify browser evidence shape against the manifest and schema: `connectors/browser-automation` to `browser-core`, no alternate browser lane, no-stop invariant, run manifest/log residency, and op entries without control-flow keys. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/schemas/browser-run-manifest.schema.yaml`
7. Run narrow static scans for placeholder residue and forbidden media-list/outreach scope, respecting the umbrella's intentional `<FILL: ...>` template exemption. `.claude/workspaces/seo/data-led-pr-campaign/README.md`
8. Write the manual ChatGPT smoke contract as an operator-run path, not a CI blocker.
9. Record residual risks: PR-domain skill gap on content phases, live ChatGPT smoke pending, any broader `framework:verify` drift if that command is run, and the still-absent `issue-series-structure.md` reference.

# Risks

- The current implementation brief still says "assemble blueprint manifest references" and "run framework verification" broadly. If implemented literally, it can reopen merged surfaces or bind this leaf to unrelated framework-suite drift instead of the PR blueprint contract.
- `contracts:verify` currently succeeds but emits unrelated warnings. Treating those warnings as this leaf's failure would blur issue ownership; ignoring them entirely would hide useful environment context. The implementation report should separate them.
- The live ChatGPT workflow cannot be honestly proven in CI because login, model state, generation behavior, and no-stop observation are operator-owned. A manual smoke contract is the right artifact; a fake automated pass is worse than no smoke.
- The manifest's skill-gap table still names "PR-domain skill missing" for content phases. That is an accepted residual risk unless implementation finds a concrete contradiction with the synthesized plan, not a mandate to invent new skills in this leaf. `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- The reference-index/root-artifact drift around `issue-series-structure.md` remains open because `Test-Path issue-series-structure.md` is false in this checkout. This implementation should not claim it fixed that drift unless a later approved change actually restores or corrects the root artifact. `.claude/docs/reference-index.md`

# Simpler Alternative

The smallest acceptable implementation is a no-edit verification report plus residual-risk log: run `bun run contracts:verify`, walk and cite the manifest/umbrella/script contracts, document the manual live-run smoke path, and leave every product surface untouched. That is preferable if no repo-owned check fails and no contract contradiction is found.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it matches the planning synthesis rather than the stale broad stub.
- [ ] Confirm current lifecycle state remains `I-draft` until both implementation consultant files have independent positions and rebuttal addendums.
- [ ] Capture `bun run contracts:verify` output, including `contracts: ok` and unrelated warning classification.
- [ ] Verify manifest phase order, phase ownership, checkpoints, no-stop invariant, browser lane, and Phase Contracts.
- [ ] Verify umbrella runtime-root and hard-deliverable contracts, including placeholder-scan exemptions for runtime-pack templates.
- [ ] Verify all three final-copy script families enforce approved `research-qa.md` and stamp `consumed_research_qa`.
- [ ] Verify browser-run evidence shape against `.claude/schemas/browser-run-manifest.schema.yaml`.
- [ ] Run targeted placeholder and forbidden-scope scans over manifest plus umbrella surfaces.
- [ ] Write manual live ChatGPT smoke instructions and mark live-run status as pending unless the operator actually performs it.
- [ ] Record residual risks and an expected-empty defect-fix log.
- [ ] Make no manifest, umbrella, script, schema, or test edit unless the defect-fix boundary test is satisfied.

## Rebuttal Addendum

Claude's implementation position is directionally correct and improves the execution contract in three places: it puts the four verification artifacts under this issue leaf's `implementation/` folder, narrows broad `framework:verify` language to blueprint-binding checks instead of unrelated suite state, and identifies a concrete cross-surface mismatch candidate in the umbrella README's artifact table. Those points fit the planning synthesis because they preserve the merged manifest/umbrella as settled surfaces while still giving implementation enough evidence to produce a real readiness verdict. `package.json`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`

I would adopt Claude's artifact-location recommendation without modification. A verification report, manual dry-run contract, residual-risk list, and defect-fix log are issue work product, not durable blueprint runtime contract until a later approved change promotes them. Keeping them under `issues/open/pr-blueprint-phasing/05-integration-verification/13s-pr-blueprint-integration/implementation/` avoids turning this verification leaf into another blueprint-authoring leaf.

I would also adopt Claude's verification-command narrowing. `bun run contracts:verify` remains the primary Phase Contracts signal and still returns `contracts: ok` on this checkout, with only unrelated `test-audit-backlink-portfolio` warnings. The broader `framework:verify` script chains unrelated checks, so implementation should run the blueprint-binding tests directly and record any unrun or failed check with attribution instead of using the whole suite as this leaf's sign-off gate. `package.json`; `.claude/workflow/scripts/contracts-verify.ts`

Claude's research-article artifact-table point is a useful boundary-test case, but it needs one guard in synthesis: the implementation plan should say to verify and log the mismatch first, then edit only if both halves of the defect-fix boundary are satisfied. I confirmed the two research-article scripts and their test file exist on disk, while the umbrella README's `## Artifacts` table lists press-release and journalist-pitch scripts but omits `scripts/research-article-draft.mjs`, `scripts/research-article-deliverables.mjs`, and `tests/research-article-scripts.test.mjs`, even though the same README names `research-article.md` as a required runtime artifact and `seo/deliverables/pr/{client}-research-article-mm-dd-yyyy.md` as a hard deliverable. That is a contract-table incompleteness candidate, not new behavior. `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-draft.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/scripts/research-article-deliverables.mjs`; `.claude/workspaces/seo/data-led-pr-campaign/tests/research-article-scripts.test.mjs`

The only part I would tighten is the wording around "implementation must resolve this concretely." Resolution should not imply an automatic README edit before the synthesized implementation brief exists. The safer synthesis wording is: confirm the disk state; if the scripts and tests exist, allow the smallest README artifact-table correction and record it in `implementation/defect-fix-log.md`; if any expected script or test is absent, record a residual risk instead. That keeps Claude's valuable finding inside the approved defect-fix lane and prevents the exception from becoming a general polish pass.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-14: Initial independent Codex implementation position written from the synthesized planning decision and live verification surfaces.
- 2026-06-14: Implementation rebuttal addendum written; accepted Claude's verification-only artifact placement and blueprint-binding check narrowing, with a tighter defect-fix guard for the research-article artifact-table mismatch.
