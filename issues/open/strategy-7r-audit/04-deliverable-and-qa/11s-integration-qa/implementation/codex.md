# Position

Codex's implementation position is that this leaf should execute as a verification-and-evidence gate, not as a feature-building leaf. The current `implementation/plan.md` is still a pending scaffold, so implementation synthesis must first rewrite it into an execution-grade contract before `implement-issue` runs; the executable substance should be inherited from the synthesized planning brief, not invented from the scaffold.

The implementation should produce proof, classification, and routing. It should not author new 7R methodology, add new framework machinery, or patch defects locally unless the synthesized plan later makes a specific fix-forward exception. `framework:verify` is wired as the broad framework gate, including hooks verification, contract verification, reference-index drift, lifecycle self-test, skill-shape scans, section scans, validators, integration verification, and selected fixture suites (`package.json`).

The strongest implementation shape is five lanes: run and classify the whole-framework verification chain; re-audit the final knowledge libraries for machinery leakage; smoke the strategy workspace and `seven-r-audit` blueprint without turning the smoke into a real production run; prove the reference promotion/tracking state; and close the leftover-sweep findings against live owning surfaces. This matches the planning decision while keeping the implementation phase falsifiable and bounded.

# Recommended Direction

1. **Start by replacing the scaffold during implementation synthesis.** The synthesized `implementation/plan.md` should copy the planning decision into an execution contract with concrete evidence artifacts, ordered workstreams, verification commands, and fix-forward routing. It should explicitly block running `implement-issue` from the current scaffold.

2. **Run `framework:verify` as the first executable gate.** Capture the command output enough to identify the exact failing script if red. Classify each failure as strategy-owned, pre-existing framework debt, or environment-coupled before assigning any fix. `framework:verify` is broader than `contracts:verify`; treating it as only Phase Contracts plus skill shape would miss the actual script chain (`package.json`).

3. **Use narrow follow-up commands to localize red failures.** If the whole chain fails, re-run the smallest failing script, with `docs:audit-drift` as the first hypothesis when the failure concerns the new `test-audit-7r` skill or 7R library registration. `contracts:verify` is the Phase Contract freshness and blueprint-boundary verifier, while `skills:scan` is the static skill-shape verifier (`.claude/workflow/scripts/contracts-verify.ts`, `.claude/workflow/skill-shape-contract.md`, `.claude/hooks/scripts/scan-skill-shape.ts`).

4. **Re-run the machinery-boundary audit over the final knowledge-library set only.** The final audit should cover the shared 7R knowledge libraries and their cross-references, including the spine, journey canon, substrate/OCEAN relationship, and report method files. It should not flag `test-audit-7r` dispatch, handoff, HALT, logging, or promotion mechanics as leaks, because those are skill machinery and belong in the skill (`.claude/skills/_shared/libraries/7r-methodology.md`, `.claude/skills/_shared/libraries/7r-journey-canon.md`, `.claude/skills/_shared/libraries/audience-concept-substrate/audience-concept-substrate.md`, `.claude/skills/test-audit-7r/SKILL.md`).

5. **Make the activation/walk smoke read-only or scratch-scoped.** Confirm the `strategy` workspace manifest and `seven-r-audit` blueprint resolve, the phase list walks in canon order, `test-verify` stays on the two verifier phases, `report-review` stays manual, and `promote` routes through `test-audit-7r` scope dispatch. Do not create a second reference run or mutate the already-promoted pack just to prove the blueprint (`.claude/workspaces/strategy/manifest.yaml`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/skills/test-audit-7r/SKILL.md`).

6. **Treat promotion as proof-to-record plus regression guard.** The reference pack is currently tracked: `git ls-files` returns `promotion.yaml`, the `reference-7r-audit/` pack, and workspace `promoted-to.txt`. The implementation should record that proof, then record the known per-reference-slug `.gitignore` boundary as a future regression guard instead of routing a non-existent current defect (`.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`).

7. **Close the leftover-sweep findings against live surfaces.** For every planning-time must-fold item, implementation should confirm the expected content survived in the owning leaf/library. This leaf should not re-trust the planning-time tally; it should record `folded-into-<surface>` or `waived-with-reason` with evidence.

8. **End with a single durable QA record.** The record should include command results, targeted reruns, inspected files, failure classification, owner routing for every defect, promotion/tracking proof, leftover-sweep closure, and the final sign-off condition. The exact artifact path can be chosen in synthesis, but it should live under this implementation leaf and not become a second canonical plan file.

# Risks

1. **The implementation scaffold is stale.** If execution starts from the current `implementation/plan.md`, the leaf has no real work contract. Synthesis must rewrite the plan first.

2. **`framework:verify` may fail outside the strategy work.** The command is intentionally broad, so a red run can be pre-existing or environment-coupled. The implementation must classify the failing script before sending work back to a strategy leaf (`package.json`).

3. **A boundary audit can overreach.** Scanning `test-audit-7r` for handoff, dispatch, HALT, or promotion terms would create false positives; only the knowledge libraries need the engine-free machinery check (`.claude/skills/test-audit-7r/SKILL.md`, `.claude/skills/_shared/libraries/7r-methodology.md`).

4. **The smoke test can accidentally mutate state.** Activation and blueprint walk evidence should use read-only inspection or scratch state. The goal is proof that the blueprint is runnable, not another reference deliverable.

5. **Promotion tracking has two different truths.** The current reference pack is tracked, but the `.gitignore` exception is scoped to `reference-7r-audit`. The implementation should preserve both facts: current pass, future guard (`.gitignore`, `.claude/hooks/infrastructure/shared-promotion.ts`).

# Simpler Alternative

The simplest acceptable fallback is a reduced evidence pass: run `bun run framework:verify`, run targeted `contracts:verify` / `skills:scan` / `docs:audit-drift` only if needed, prove the promoted reference pack with `git ls-files`, and record the result.

I would not choose that as the main implementation plan because it skips the final-library machinery audit and leftover-sweep closure, which are explicit acceptance criteria in the planning decision. It is useful only as a time-boxed triage path if the full framework gate fails before the leaf reaches its domain-specific checks.

# Checklist

- [ ] Rewrite `implementation/plan.md` during synthesis so it is no longer a pending scaffold.
- [ ] Run `bun run framework:verify`; capture exact failing script and classification if red.
- [ ] Re-run the smallest failing script for localization; inspect `docs:audit-drift` first for strategy registration drift.
- [ ] Confirm `contracts:verify` discovers and validates `seven-r-audit` Phase Contracts.
- [ ] Confirm `skills:scan` and `sections:scan` accept `test-audit-7r` and related static skill surfaces.
- [ ] Re-audit final 7R knowledge libraries for excluded machinery, scoped away from skill machinery.
- [ ] Confirm cross-references across 7R methodology, journey canon, substrate/OCEAN, and report method surfaces resolve.
- [ ] Perform a read-only or scratch activation/walk smoke for `strategy` + `seven-r-audit`.
- [ ] Confirm `test-verify` remains verifier-owned and `report-review` remains manual in the blueprint.
- [ ] Confirm `test-audit-7r` dispatch covers every producer/promote scope exactly once.
- [ ] Verify `promotion.yaml`, `reference-7r-audit/`, and `promoted-to.txt` exist and are tracked with `git ls-files`.
- [ ] Record the per-reference-slug tracking exception as a future regression guard, not a current defect.
- [ ] Reconcile every leftover-sweep finding to live folded evidence or an explicit waiver.
- [ ] Record owner routing and re-verification requirements for every reproduced defect.
- [ ] Produce one durable implementation QA record and sign off only when all lanes are green or routed.

## Rebuttal Addendum

Claude's strongest correction should be adopted: `framework:verify` includes `docs:audit-drift`, but that package script is wired as `bun issues/.scripts/audit-reference-index-drift.ts --self-test`, so it proves the drift-audit fixture lane, not the live registration state of `test-audit-7r` or the new 7R shared libraries (`package.json`, `issues/.scripts/audit-reference-index-drift.ts`). My independent position over-relied on that framework-chain link as the first hypothesis for live registration drift. Implementation synthesis should add an explicit live reference-index audit with recorded refs or `--worktree` input, and it should not count a green `docs:audit-drift` self-test as proof that `.claude/docs/reference-index.md` is current (`issues/config.yaml`, `issues/.scripts/audit-reference-index-drift.ts`).

I also agree with Claude's unmasked-gates sequencing, with one framing adjustment. Direct `contracts:verify`, `skills:scan`, `sections:scan`, and lifecycle self-test runs are useful before or beside the full chain because `framework:verify` is a fail-fast `&&` chain and early framework debt can prevent the strategy-owned gates from executing (`package.json`). That should strengthen, not replace, the planning decision that the full `framework:verify` chain remains the official end-to-end gate. The synthesized execution plan should therefore capture both: unmasked strategy-owned evidence plus the final whole-chain green run or classified/routed red result.

My main pushback is on the proposed live-activation cleanup. Claude is right to prefer a static or scratch-scoped walk, because activation creates or reuses workspace runtime state under `.spec/workspaces/<name>/` (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`). But `clean:state` only removes `.hook-state.json` files, so it is not a complete rollback for a real `admin-activate-workspace` smoke (`package.json`). The implementation plan should avoid live activation unless a scratch root is explicitly available; if a live activation is truly required, the mutation must be recorded as test evidence rather than hidden behind `clean:state`.

Everything else is mostly convergence. Claude's A1/A2 additions make Workstream A more falsifiable; my original lane separation still keeps the leaf bounded: final-library-only machinery audit, read-only blueprint/dispatch smoke, promotion proof-to-record plus per-reference-slug regression guard, and live leftover-sweep closure. The merged implementation plan should rewrite the scaffold first, then combine these into one execution-grade evidence contract without adding new methodology or local repair work.

## Addendum Log

- Materialized as pending scaffold from parent seed `issues/open/7r-framework.md`.
- Codex independent implementation position added from the synthesized planning brief and live grounding: recommends a scaffold-rewrite guard, strict verification/evidence execution, whole-chain `framework:verify` classification, final-library-only machinery audit, read-only activation smoke, proof-to-record promotion tracking, and leftover-sweep closure.
- Codex rebuttal added: accepts Claude's live reference-index drift correction and unmasked strategy-gate sequencing, preserves full `framework:verify` as the official end-to-end gate, and rejects treating `clean:state` as a full rollback for live workspace activation.
