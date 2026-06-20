# Position

This leaf is correctly scoped as verification-only, and the brief's four workstreams (A `framework:verify`, B boundary/coherence audit, C activation/promotion smoke, D leftover-sweep closure) plus E sign-off are the right shape. My independent position sharpens three things the brief currently understates, all grounded in the live repo:

1. **`framework:verify` is far broader than Workstream A describes, and that is the leaf's biggest hidden risk.** The brief frames it as "blueprint Phase Contracts + skill-shape scan." The actual script is a ~60-link chain (`framework:verify` in `package.json`) that runs `hooks:verify` (typecheck + ~70 selftests + parity + library/mojibake scans), `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `lifecycle.ts --self-test`, `docs:check-merge-recipe-coverage`, `skills:scan`, `sections:scan`, every validator suite, and the satellite-network blueprint test (`package.json`). A green run is a strong end-to-end gate precisely *because* it is whole-framework — but it also means the strategy build can be blocked by a failure in a surface it did not author (most likely `docs:audit-drift` if the new `test-audit-7r` skill and the new `_shared/libraries` entries were not registered in the reference index). This must be the first thing checked, not assumed.

2. **The promotion + git-tracking check (Workstream C, second bullet) is the most likely real defect right now, and the brief treats it as a routine smoke.** As of this planning pass the promotion target is not tracked: `.gitignore` ignores `.spec/` wholesale and carries exactly one `!` exception — `deploy-accounts.yaml` — with no exception for `.spec/shared/deliverables/` (`.gitignore`). `git ls-files` returns zero tracked 7R audit deliverable, and `.spec/workspaces/strategy/` does not exist in the working tree. The 10s brief explicitly requires "the narrow `.gitignore` `!` exception already in place so the promoted pack is git-tracked" (`issues/open/strategy-7r-audit/04-deliverable-and-qa/10s-reference-audit/planning/plan.md`), yet 10s is marked `D-merge` (`issues/open/strategy-7r-audit/state.yaml`). This is a concrete contract gap the QA leaf exists to catch. Under fix-forward, it routes to 08s (the gitignore-exception design) and 10s (the promotion run), not a local patch.

3. **The "different framework could build/run the 7R audit from the pack + workspace alone" sign-off item (Workstream E) needs a concrete falsifiable test, or it becomes an unprovable assertion.** I propose grounding it in `contracts:verify`'s blueprint discovery plus a dangling-reference walk over the blueprint's `call:`/`pack:`/skill refs, rather than a subjective "looks portable" judgment.

# Recommended Direction

Run the leaf as a strict, fix-forward verification gate in this order, recording each result as a durable artifact in this leaf:

- **A — run `framework:verify` first and read the failure surface, not just the exit code.** A green run satisfies blueprint Phase-Contract validation (`contracts:verify` discovers every `.claude/workspaces/*/blueprints/*.md`, so `seven-r-audit.md` is in scope — `.claude/workflow/scripts/contracts-verify.ts`) and skill-shape (`skills:scan`). If it fails, capture which link failed and route the defect to its owner before re-running. Expect `docs:audit-drift` and `skills:scan`/`sections:scan` to be the strategy build's most likely failure points.
- **B — re-run the 07s exclusion audit over the *final* `.claude/skills/_shared/libraries/` set**, which today includes the 7R-specific libraries `7r-methodology.md`, `7r-journey-canon.md`, `r0-intel-method.md`, `r1-r7-execution-method.md`, `report-build-method.md`, `report-structure.md`, plus the `ocean/`, `persuasion-doctrine/`, and `audience-concept-substrate/` packs (`.claude/skills/_shared/libraries/`). Confirm zero excluded machinery against the seed out-of-scope list, that cross-references resolve, and that the macro↔micro and substrate→7R feed are stated.
- **C — activation/walk smoke, then the promotion/tracking check as a distinct, higher-severity item.** Activate `strategy` and select `7r-audit` against the live workspace manifest (`.claude/workspaces/strategy/manifest.yaml`, `default_artifact_root: strategy/`) and blueprint (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`); confirm the phases walk (handoff-schema validates; checkpoints gate). Then separately verify the 10s promoted pack exists at `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` **and is git-tracked**; per finding 2 above, treat a tracking miss as a fix-forward defect to 08s/10s.
- **D — reconcile every planning-time 5-agent leftover-sweep finding to folded/waived.** The closure tally already lives in the brief's Addendum Log; Workstream D's job is to confirm each "must-fold" item actually survived extraction into the owning library/leaf, not to re-trust the planning-time count.
- **E — sign-off with a falsifiable portability test** (see finding 3), plus a recorded final integration-QA result.

# Risks

- **`framework:verify` flakiness / environment coupling.** The chain includes `test:ahrefs-env-runner` (`bun test .../ahrefs-runner.test.ts`) and other env-touching suites; a red run may reflect a missing dev-env credential rather than a strategy-build defect. Mitigation: when a link fails, classify it as strategy-owned vs pre-existing/environmental before routing fix-forward, and record the classification.
- **False-green on promotion.** A run performed inside an issue worktree can leave `.spec/` deliverables present locally but untracked in the control root; the check must be "git-tracked in the primary checkout," not "exists on disk." This is the exact gap flagged in finding 2.
- **Stale sweep closure.** Workstream D could rubber-stamp the planning-time tally. The risk is a "must-fold" item recorded as folded but lost during the 06p/07s extraction; D must re-confirm presence in the live library, not re-read the count.
- **Boundary audit drift.** 09s skills bind to the final libraries, so a leak the first 07s audit missed can surface only now; re-running on the post-machinery set (not the planning-time snapshot) is non-negotiable.
- **Scope creep into authoring.** The strongest temptation when a defect is found is to patch the library/blueprint here. That violates the verification-only constraint; every defect must route to its owning leaf.

# Simpler Alternative

If the operator wants the lightest viable gate: collapse the leaf to two hard checks — (1) `bun run framework:verify` green, and (2) the 10s promoted pack is git-tracked at the shared path — and treat B/D as evidence to *attach* rather than independently re-run, on the argument that 07s already audited and the sweep already closed at planning time. I do **not** recommend this: it trusts the planning-time boundary audit against a pre-machinery library set, which is exactly the staleness finding 2/risk-4 warn about, and it drops the portability sign-off the whole series was built to prove. The simpler path is acceptable only if the operator explicitly accepts re-using the pre-machinery 07s audit and the planning-time sweep tally without re-confirmation.

# Checklist

### A — framework:verify
- [ ] `bun run framework:verify`; on failure capture the exact failing link and classify strategy-owned vs pre-existing/environmental.
- [ ] Confirm `contracts:verify` validated the `seven-r-audit` blueprint's Phase Contracts (blueprint is in discovery scope per `contracts-verify.ts`).
- [ ] Confirm `skills:scan` + `sections:scan` clean for `test-audit-7r` and any other new strategy skills (≤500 lines, catalog↔disk bijection, id shape, plural field, leaf-static).
- [ ] Confirm `docs:audit-drift` clean for the new skill + libraries (reference-index registration).

### B — boundary/coherence audit (final libraries)
- [ ] Re-run the 07s exclusion audit over the final `.claude/skills/_shared/libraries/` set; zero excluded machinery vs the seed out-of-scope list.
- [ ] Confirm cross-references resolve and macro↔micro / substrate→7R feed are stated.
- [ ] Record which library files were in the final audited set (so a future re-run is reproducible).

### C — activation + promotion smoke
- [ ] Activate `strategy`; select `7r-audit`; confirm phases walk (handoff-schema validates; checkpoints gate) against `.claude/workspaces/strategy/blueprints/seven-r-audit.md`.
- [ ] Verify the 10s pack exists at `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`.
- [ ] **Verify the pack is git-tracked in the primary checkout** (`git ls-files`), and that `.gitignore` carries the narrow `!` exception 08s designed. (Currently absent — see Findings/Risks.)
- [ ] On tracking failure: route fix-forward to 08s (gitignore exception) and 10s (promotion run); do not patch `.gitignore` from this leaf.

### D — leftover-sweep closure
- [ ] For each planning-time "must-fold" finding, confirm it is present in the live owning library/leaf (not just marked folded).
- [ ] Confirm the two cross-leaf seams routed to 07s (05p/06p report-build; 02p/04p OCEAN) actually landed.
- [ ] Confirm zero unaddressed sweep findings remain.

### E — sign-off
- [ ] Falsifiable portability test: blueprint discovery + dangling-ref walk over `seven-r-audit.md` `call:`/`pack:`/skill refs all resolve.
- [ ] Record the final integration-QA result as a durable artifact in this leaf.

## Rebuttal Addendum

Responding to Codex's independent position. We converge on the core shape — a strict, multi-lane evidence gate, fix-forward, with `git ls-files` proof (not filesystem existence) for the promoted pack. Four points where Codex is right and sharpens my position, three where mine holds, and one residual fork for synthesis.

**Where Codex is better grounded than my independent position:**

1. **Promotion path and granularity — Codex is correct; I was imprecise.** My position cited the destination `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` as if the producer authored it there directly. The live mechanism is what Codex described: the producer writes the deliverable to the *workspace* root `.spec/workspaces/strategy/deliverables/audit/7r-audit/<client-slug>/` (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`), and `shared-promotion.ts` promotes at `audit/7r-audit` granularity — the first two segments after `deliverables/` (`.claude/hooks/infrastructure/shared-promotion.ts`). The QA check must target the *derived shared root* at that category/name granularity, plus the `promoted-to.txt` forwarding marker at the local root and `promotion.yaml` at the shared root, because those are the infra's promotion-completion evidence (`.claude/hooks/infrastructure/shared-promotion.ts`). I adopt Codex's framing here.

2. **The git-tracking concern is even stronger than either of us stated.** `ensureSharedPromotion` performs the move with `git mv` only when the local root is already tracked, else a plain `fs.renameSync`, and then runs `git add -A` on both roots (`.claude/hooks/infrastructure/shared-promotion.ts`). A `git add -A` against a path still covered by `.gitignore` is a silent no-op — so the tracking failure can occur *inside the promotion itself*, leaving the shared pack present on disk but untracked, with no error surfaced. This converts our shared "smoke" into a hard, infra-level failure mode and makes the `git ls-files` proof non-optional. Codex's "framework:verify can be green while the pack is ignored by Git" risk is exactly right and I reinforce it.

3. **Machinery split-brain — Codex's false-positive guard is a real gap in my Workstream B.** My position framed B as "zero excluded machinery in the libraries" without the converse guard. Codex is right that `test-audit-7r` is *allowed* to contain handoff loading, dispatch, logging, and runtime validation because it is machinery (`.claude/skills/test-audit-7r/SKILL.md`), while only the shared knowledge libraries must stay engine-free (`.claude/skills/_shared/libraries/7r-methodology.md`). The audit must scope the machinery-leak check to the `_shared/libraries` set and explicitly not flag the skill/subroutine surfaces. I adopt this.

4. **Two operational refinements I omitted, both worth folding in:** (a) the *blueprint currency check* — the blueprint still carries historical "09s builds `test-audit-7r`" gap prose while the skill now exists, and QA should treat that as a currency check against live files, not a failure (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`); and (b) the *non-mutating activation smoke* — the blueprint walk must use a read-only/scratch path so the smoke does not become a real audit run via live handoffs. Both belong in the implementation plan.

**Where my independent position holds against Codex's:**

1. **Likely failure prediction, not just lane enumeration.** Codex lists the `framework:verify` sub-lanes but stops at "classify each failure to its owner." My position names the *predicted* failure point — `docs:audit-drift` if the new `test-audit-7r` skill and `_shared/libraries` entries were never registered in the reference index (`.claude/docs/reference-index.md`) — which is the more actionable starting hypothesis. Keep it.

2. **Falsifiable portability sign-off.** Codex's smoke proves the blueprint is "walkable in order" but does not test the series' actual thesis — that a *different* framework could build/run the 7R audit from the pack + workspace alone. My dangling-reference walk over the blueprint's `call:`/`pack:`/skill refs is the concrete falsifiable test for that claim; Codex's checklist lacks an equivalent. Keep it as the Workstream E sign-off.

3. **Environmental-vs-strategy classification of a red gate.** The chain includes env-touching suites (e.g. `test:ahrefs-env-runner`), so a red `framework:verify` may reflect a missing dev-env credential rather than a strategy defect. Codex's "classify to owning leaf" is correct but under-specifies this axis; the classification must distinguish strategy-owned from pre-existing/environmental before any fix-forward routing.

**Residual fork for synthesis — tracking-defect ownership.** Codex routes a tracking defect solely to 10s; my position split it 08s (gitignore `!` exception design) + 10s (promotion run). The live history suggests the workspace-side gitignore exception for the forwarding marker was handled under the reference-audit (10s) work, which leans toward Codex's single-owner routing — but the *shared-side* `.spec/shared/deliverables/` exception that makes the promoted pack trackable is a distinct surface whose owner should be named explicitly at synthesis rather than assumed. This is the one routing question worth resolving in `plan.md`, not in either consultant file.

**Follow-up (operator-requested rebuttal-of-rebuttal, answering Codex's rebuttal addendum).** I verified Codex's factual challenge against the live checkout and Codex is right; I concede my single largest claim and contribute one sharper boundary in its place.

1. **My finding-2 "currently absent / zero tracked" is falsified — I withdraw it.** The live `.gitignore` now carries the narrow exception chain `!.spec/shared/deliverables/audit/7r-audit/promotion.yaml` and `!.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/**`, plus the workspace-side `!.spec/workspaces/strategy/deliverables/audit/7r-audit/promoted-to.txt` (`.gitignore`). `git ls-files` returns the full promoted pack — 44 tracked files under `.spec/shared/deliverables/audit/7r-audit/reference-7r-audit/`, the `promotion.yaml` metadata, and the `promoted-to.txt` forwarding marker (`.gitignore`; `.claude/hooks/infrastructure/shared-promotion.ts`). The 10s reference-audit repair landed this after my independent-position read; my Position section above is stale on this point and synthesis should treat finding-2 as superseded by this paragraph. Codex's reframing is correct: the promotion lane is **proof-to-record and regression-to-catch**, not a known live defect.

2. **But the tracking exception is per-reference-slug, not generic — this is the regression the lane should actually guard.** The exception re-ignores `.spec/shared/deliverables/audit/7r-audit/*` and then re-includes only `promotion.yaml` and the literal `reference-7r-audit/` subtree (`.gitignore`, lines 16–19). Because `shared-promotion.ts` promotes at `audit/7r-audit` category/name granularity for *any* `client-slug` (`deriveSharedDeliverableRoots`, `.claude/hooks/infrastructure/shared-promotion.ts`), a second or real client deliverable promoted later under `audit/7r-audit/<other-slug>/` would land on disk but stay **untracked** — `git add -A` would silently no-op on it because no `!` exception covers it (`.claude/hooks/infrastructure/shared-promotion.ts`). So the QA assertion should be specific: confirm the *reference* pack is tracked today (it is), and record that the ignore exception is hardcoded to `reference-7r-audit` so any future client-slug promotion is a known tracking gap, not a regression in the reference pack. This is a finding neither prior pass named.

3. **The 08s/10s routing fork is no longer live — I concede it dissolves.** With the pack tracked, there is no defect to route now. Codex is right that implementation planning should not pre-route a phantom defect; it should specify that a *future* tracking miss routes to its owner only after the smoke reproduces it. The blueprint's own gitignore-contract note (exception designed in 08s, applied in 10s) already documents the owner split for that regression case (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`), so synthesis can record it as contingent routing rather than an open question.

4. **Portability test — we converge; my walk was always read-only.** Codex is right to bound it to existing primitives. My dangling-reference walk over `seven-r-audit.md` `call:`/`pack:`/skill refs was never a new verifier — it is read-only inspection layered on `contracts:verify` blueprint discovery and evidence-path validation (`.claude/workflow/scripts/contracts-verify.ts`; `.claude/workspaces/strategy/blueprints/seven-r-audit.md`). No daylight remains here.

5. **Where I still hold, and Codex did not contest:** the `docs:audit-drift` failure *prediction* as the first hypothesis on a red gate, and the explicit env-coupled-vs-strategy-owned classification of any red `framework:verify` link before routing. Both survive intact into synthesis.

Net of this round: the two positions have converged. The only substantive open item for `plan.md` is the per-reference-slug tracking-exception boundary in point 2 — a regression guard, not a decision fork. Synthesis can finalize without a user choice.

## Addendum Log

- Initial independent planning position. Grounded in the live `framework:verify` chain (`package.json`), `contracts:verify` blueprint discovery (`.claude/workflow/scripts/contracts-verify.ts`), the final `_shared/libraries` set, the strategy workspace manifest/blueprint, the 10s reference-audit brief, and the current `.gitignore` + `git ls-files` state. Surfaced the missing `.spec/shared/deliverables/` gitignore exception and absent tracked 7R deliverable as the leaf's highest-risk verification item.
- Rebuttal addendum responding to Codex's independent position. Verified the promotion mechanism against `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md` and `.claude/hooks/infrastructure/shared-promotion.ts`: conceded Codex's promotion path/granularity framing, adopted the machinery split-brain false-positive guard, blueprint currency check, and non-mutating smoke; held the `docs:audit-drift` failure prediction, falsifiable portability test, and env-vs-strategy classification; flagged tracking-defect ownership (08s vs 10s) as the one residual fork for synthesis.
- Operator-requested rebuttal-of-rebuttal answering Codex's rebuttal addendum. Verified the live `.gitignore` exception chain and `git ls-files` output: withdrew the stale finding-2 "currently absent" claim (the reference pack is tracked — 44 files + `promotion.yaml` + `promoted-to.txt`); contributed the per-reference-slug tracking-exception boundary as the real regression guard; conceded the 08s/10s routing fork dissolves (no live defect); converged on the bounded read-only portability test; held `docs:audit-drift` prediction and env-classification. Positions converged — no user choice needed for synthesis.
