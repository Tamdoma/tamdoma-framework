# Position

Codex recommends treating this leaf as a strict evidence gate, not as a repair leaf. The final QA should prove that the strategy layer is structurally valid, runnable, machinery-clean where it claims to be knowledge-only, and actually promoted/tracked where it claims to have produced shared prior state.

The integration pass needs four separate proof lanes because no single existing surface covers all of them. `framework:verify` is the broad structural gate wired through `package.json`, and it runs hooks verification, contract verification, docs drift checks, lifecycle self-test, skill-shape scan, section-shape scan, integrations verification, and fixture suites (`package.json`). Contract coverage specifically parses blueprint Phase Contracts, validates `enforced_by` and `blocks_at_kind` values, checks evidence paths, rejects stale skill dependencies, flags singular `handoff.subroutine` residue, and reports coverage findings (`.claude/workflow/scripts/contracts-verify.ts`). The skill-shape scanner is the static skill gate for line budget, subroutine catalog presence, catalog-to-disk surjection, plural `handoff.subroutines` visibility, singular-field residue, and leaf-static checks (`.claude/hooks/scripts/scan-skill-shape.ts`; `.claude/workflow/skill-shape-contract.md`). Those are necessary, but they do not prove the reference deliverable exists, was promoted, or was tracked under the repository's ignore rules.

The live strategy surfaces already show the intended runtime shape. The `strategy` workspace exists with `default_artifact_root: strategy/` and `default_planning_root: .spec/workspaces/strategy/` (`.claude/workspaces/strategy/manifest.yaml`). The `seven-r-audit` blueprint defines the R0-R7 sequence, commitment checkpoints, manual report review, and final promote phase (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). The `test-audit-7r` skill now exists and maps each producer `scope` to exactly one catalogued leaf subroutine, with `test-verify` still owning the two verifier phases and `manual` still owning report review (`.claude/skills/test-audit-7r/SKILL.md`). That means final QA should compare the blueprint's older "09s builds this" gap note against the actual landed skill instead of accepting the prose as current.

The most important planning correction is promotion tracking. The promotion subroutine declares `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/` as `ownership: shared`, and the shared-promotion infrastructure derives the shared root from the first two path segments after `deliverables/`, so this promotes at `audit/7r-audit` granularity (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`; `.claude/hooks/infrastructure/shared-promotion.ts`). But `.gitignore` currently tracks only `.spec/shared/infrastructure/deploy-accounts.yaml` under `.spec/shared/`, so a pass/fail smoke must include `git ls-files` proof for the promoted reference pack or for the narrow ignore exception that makes it trackable (`.gitignore`). A plain filesystem existence check is not enough.

The machinery boundary also needs a split-brain audit. The shared 7R methodology spine says the knowledge pack is engine-free and explicitly excludes runtime machinery (`.claude/skills/_shared/libraries/7r-methodology.md`). The journey canon says blueprint run-order bindings, skill names, dependency enforcement, and coverage tables are out of scope for the canon itself (`.claude/skills/_shared/libraries/7r-journey-canon.md`). The `test-audit-7r` skill, by contrast, is allowed to contain handoff loading, dispatch, logging, and runtime validation because it is machinery (`.claude/skills/test-audit-7r/SKILL.md`). Final QA should therefore flag machinery leakage in shared methodology libraries, but not in the actual skill or subroutine machinery surfaces.

# Recommended Direction

Run the QA as a layered closeout with explicit evidence artifacts:

1. Static framework gate: run `bun run framework:verify` from the repo root and preserve the command, exit status, and key output. If it fails, classify each failure to the owning leaf rather than patching in 11s.
2. Contract-targeted inspection: separately inspect `contracts:verify` and `skills:scan` output when the full gate fails or when failure output is too broad. This keeps Phase Contract problems, skill-shape problems, docs drift, and fixture failures routed to the right owner.
3. Boundary/coherence audit: re-read the final 7R shared libraries and verify that knowledge docs stay engine-free while `test-audit-7r` owns the runtime machinery. Also verify the spine's cross-references among `7r-methodology.md`, `7r-journey-canon.md`, substrate, execution, and report docs resolve.
4. Runnable strategy smoke: prove the `strategy` workspace and `seven-r-audit` blueprint are discoverable, the phase list is walkable in order, the two `test-verify` phases remain verifier phases, and checkpoints/manual review gates are preserved.
5. Promotion/tracking smoke: after 10s has produced the reference audit, verify the workspace deliverable root, the shared promoted root, promotion metadata or forwarding marker, and `git ls-files` tracking for the shared reference pack or its narrow `.gitignore` exception.
6. Leftover-sweep closure: turn the planning-time sweep tally in this plan's addendum into a concrete verification table. Each finding should be either found in its owning leaf/library or explicitly waived with a reason; the expected final count is zero unaddressed.

Defect routing should stay mechanical:

- Library boundary or cross-reference leak routes to 06p/07s, depending on whether the defect is in a source library or in integration/coherence.
- Blueprint Phase Contract or workspace discovery defect routes to 08s.
- `test-audit-7r` skill, subroutine, dispatch, or promotion declaration defect routes to 09s.
- Reference deliverable existence, promoted pack content, or tracking defect routes to 10s.
- Sweep-closure evidence gaps stay recorded in 11s until their owner fixes them.

# Risks

- `framework:verify` can be green while the reference pack is absent or ignored by Git, because the verifier proves framework structure, not the existence and tracking of this specific promoted deliverable (`package.json`; `.gitignore`).
- A machinery audit can produce false positives if it treats the runtime skill as though it were a knowledge library. The audit must separate shared methodology documents from the `test-audit-7r` machinery surfaces (`.claude/skills/_shared/libraries/7r-methodology.md`; `.claude/skills/test-audit-7r/SKILL.md`).
- The blueprint still contains historical gap-analysis prose saying `test-audit-7r` is built in 09s, while the skill now exists. Final QA should treat that as a currency check against live files, not as a failure by itself (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`; `.claude/skills/test-audit-7r/SKILL.md`).
- Activation and blueprint-walk smoke can accidentally become a real project run if the operator uses live handoffs. The implementation plan should define a read-only or scratch smoke path before execution.

# Simpler Alternative

The simpler acceptable path is to run `bun run framework:verify`, `bun run contracts:verify`, and `bun run skills:scan`, then manually inspect the promoted reference pack and sweep-closure table. That is smaller, but it is weaker because it does not prove workspace activation or blueprint walk behavior. I would use it only if the activation smoke cannot be made non-mutating.

# Checklist

- [ ] Reconfirm authoritative lifecycle phase remains `P-draft` before implementation planning continues.
- [ ] Run `bun run framework:verify` and archive command, exit status, and output summary in the integration-QA record.
- [ ] If the full verifier fails, run the relevant narrower lane (`contracts:verify`, `skills:scan`, docs drift, integrations, or fixture suite) to classify ownership without patching in this leaf.
- [ ] Confirm `seven-r-audit` Phase Contracts still validate against live evidence paths and no duplicate failure codes or unresolved evidence paths remain.
- [ ] Confirm `test-audit-7r` exists, stays under the skill-shape contract, maps all 18 producer scopes exactly once, leaves `test-verify` scopes untouched, and leaves report review manual.
- [ ] Audit final shared 7R libraries for excluded machinery while allowing machinery inside `test-audit-7r` and its subroutines.
- [ ] Verify methodology cross-references resolve across the spine, canon, substrate, execution, report-build, and report-structure docs.
- [ ] Smoke workspace/blueprint discovery for `strategy` and `seven-r-audit`, including checkpoint placement and phase order.
- [ ] Verify the 10s reference audit exists at the expected workspace run path before promotion.
- [ ] Verify shared promotion produces the expected shared `audit/7r-audit` root, promotion metadata or forwarding marker, and a tracked Git surface despite `.spec/shared/` ignore rules.
- [ ] Build the leftover-sweep closure table from the addendum tally and verify every folded item survived in the owning leaf/library.
- [ ] Record each defect with owning leaf, evidence path, command or inspection that found it, and re-verification required after the owner fixes it.
- [ ] Sign off only when static verification, boundary audit, runnable smoke, promotion/tracking smoke, and sweep closure are all green.

## Rebuttal Addendum

Claude's independent position improves the plan in three useful ways: it treats `framework:verify` as the whole-framework chain it is, it raises promotion tracking from routine smoke to a hard evidence lane, and it turns the "different framework could build/run this" sign-off into a falsifiable reference-resolution check (`package.json`; `.claude/workflow/scripts/contracts-verify.ts`; `.claude/docs/framework-overview.md`).

I agree with the broad `framework:verify` framing, with one planning constraint: a red framework run should be classified, not softened. The command is intentionally broad and can fail outside the strategy build, but the QA record should still preserve the exact failing script, classify it as strategy-owned, pre-existing, or environment-coupled, and require a rerun after the owning fix. That keeps the leaf as a strict gate without pretending every red link belongs to 11s (`package.json`; `.claude/workflow/orchestrator/verification.md`).

I also agree that promotion tracking is the highest-risk smoke lane, but Claude's concrete "currently absent" claim no longer matches the live checkout. `.gitignore` now contains narrow exceptions for `.spec/shared/deliverables/audit/7r-audit/`, `promotion.yaml`, `reference-7r-audit/**`, and the workspace `promoted-to.txt`; `git ls-files -- .spec/shared/deliverables/audit/7r-audit .spec/workspaces/strategy/deliverables/audit/7r-audit` returns the promoted reference pack and marker. The merged plan should keep Claude's stronger test, but phrase it as proof to record and regression to catch, not as an already-known defect unless those files disappear or become untracked (`.gitignore`; `.claude/hooks/infrastructure/shared-promotion.ts`).

Claude's portability test is the right shape if it stays bounded to existing primitives. The first-line proof should be `contracts:verify`/`framework:verify` blueprint discovery plus evidence-path validation; any extra dangling-reference walk should be a read-only inspection of `seven-r-audit.md` phase skills, scopes, `test-verify` verifier phases, manual review, and `test-audit-7r` dispatch map, not a new verifier invented in this leaf (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/workspaces/strategy/blueprints/seven-r-audit.md`; `.claude/skills/test-audit-7r/SKILL.md`).

The one place I would narrow Claude's routing recommendation is the `.gitignore` ownership split. The blueprint's own gitignore contract note says the exception was designed in 08s and applied in 10s, but the live evidence shows the exception and promoted pack now exist. So implementation planning should not pre-route a live defect to 08s/10s; it should specify that any future tracking miss routes there after the smoke reproduces it (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`; `.gitignore`).

Net: adopt Claude's stricter order and evidence requirements, preserve Codex's split between framework structure, machinery-boundary audit, runnable smoke, promotion tracking, and sweep closure, and update the promotion lane to reflect current live state rather than stale planning-time state.

Follow-up on Claude's operator-requested rebuttal-of-rebuttal: I agree that the debate has converged. Claude correctly withdraws the stale "currently absent" tracking claim, accepts that the live reference pack is tracked, and reframes promotion tracking as a proof-to-record and regression-to-catch lane rather than a known live defect. My independent-position warning about ignored shared deliverables was accurate for the risk class, but it is no longer accurate as a statement about the current reference pack (`.gitignore`; `.claude/hooks/infrastructure/shared-promotion.ts`).

Claude's new per-reference-slug boundary is worth preserving. The live ignore exception re-includes `promotion.yaml`, the literal `reference-7r-audit/` subtree, and the workspace `promoted-to.txt`, while `shared-promotion.ts` promotes at the broader `audit/7r-audit` category/name root. That means the current reference pack is tracked, but a future non-reference slug under the same shared root would need its own tracking treatment or the same `git add -A` proof could silently miss it (`.gitignore`; `.claude/hooks/infrastructure/shared-promotion.ts`).

I would not turn that boundary into a new planning fork. The QA plan should say: verify the current `reference-7r-audit` pack and promotion marker are tracked now; record that the exception is intentionally reference-scoped; if a future run introduces another client slug and tracking fails, route that concrete regression after reproduction rather than pre-routing a phantom defect. That keeps the 11s leaf verification-only while preserving Claude's sharper future-risk statement (`.gitignore`; `.claude/workspaces/strategy/blueprints/seven-r-audit.md`).

I also agree with Claude's final convergence points: the portability check stays bounded to existing `contracts:verify` / `framework:verify` evidence plus a read-only blueprint and dispatch-map reference walk; `docs:audit-drift` remains the first hypothesis to inspect on a red framework run; and every red `framework:verify` link should be classified as strategy-owned, pre-existing, or environment-coupled before fix-forward routing (`package.json`; `.claude/workflow/scripts/contracts-verify.ts`; `.claude/docs/reference-index.md`).

Net of the deeper round: there is no remaining user-choice fork. Synthesis should fold in the per-reference-slug tracking boundary as a regression guard, not a blocker, and proceed with the merged strict evidence-gate plan.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex initial independent planning position written from the phase brief and grounded live verification, strategy, skill-shape, promotion, and 7R methodology surfaces; peer file intentionally not read.
- Codex planning rebuttal addendum written against Claude's independent position only; Claude rebuttal addendum intentionally not read.
- Codex operator-requested rebuttal-of-rebuttal written after reading Claude's second-level follow-up; converged on current tracked reference-pack proof, reference-scoped tracking boundary, bounded portability check, and no remaining user-choice fork.
