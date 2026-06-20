# Position

This leaf is not "write an audit." It is "prove the strategy pipeline produces an audit end-to-end, then promote that audit so it becomes the canonical reference." The libraries (07s), the `seven-r-audit` blueprint and workspace shell (08s), and the `test-audit-7r` skill plus its subroutines (09s) are all merged (`issues/open/strategy-7r-audit/state.yaml` shows those leaves at `D-merge`). So every producing surface this leaf needs already exists; the leaf's real work is *running* them correctly and getting the promotion + git-tracking mechanics right.

The single most consequential thing this leaf must get right is **the order in which the `.gitignore` `!` exception and the `promote` phase happen.** The workspace deliverable lives under `.spec/workspaces/strategy/deliverables/...`, which is gitignored (`.gitignore` lines 2-10 ignore `.spec/` and only carve back `.spec/shared/infrastructure/deploy-accounts.yaml`). Because that workspace path is *not* git-tracked, `shared-promotion.ts` takes its `fs.renameSync` branch (not `git mv`), then runs `git add -A -- <localRoot> <sharedRoot>` (`.claude/hooks/infrastructure/shared-promotion.ts` lines 324-339). `git add` silently skips a still-ignored shared path. So if the `!` exception is applied *after* promotion, the promoted pack moves but never gets staged/tracked — and the leaf's whole point (a tracked, shipped reference audit) silently fails. The `!` exception must be in place *before* the `promote` phase runs.

Everything else is mostly "drive the machinery and verify," with one important "don't expect re-promotion" caveat for the single reference client.

## Recommended Direction

Run the reference audit through the **orchestrated blueprint walk** (Blueprint mode, canonical spawn lane), against a **minimal synthetic reference brief**, with the **gitignore exception applied before promote**:

1. **Setup (Workstream A).** Activate the `strategy` workspace via `admin-activate-workspace` so the `.spec/workspaces/strategy/...` runtime state exists (`.claude/skills/admin-activate-workspace/`), then select the `seven-r-audit` blueprint via `admin-select-blueprint` (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`). Choose and record the reference client slug now — it is needed to write the narrow gitignore exception.

2. **Pre-stage the gitignore exception (sequencing fix).** Before any reach runs (or at the latest, before `promote`), add the slug-scoped layered `!` exception under `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/`, mirroring the `!.spec/shared/infrastructure/deploy-accounts.yaml` idiom rather than a blanket `audit/` allow (the blueprint's "Gitignore Exception (10s contract note)" mandates exactly this — `.claude/workspaces/strategy/blueprints/seven-r-audit.md` lines 349-351).

3. **Produce (Workstream B).** Drive the 21-phase blueprint walk in canon order through the orchestrator's handoff + canonical-spawn-lane runtime (`.claude/workflow/orchestrator.md`). R0 runs autonomously (`intake → harvest → recon → sweep → keywords → substrate`), then the seven reaches run behind the five operator checkpoints. The producers are all `test-audit-7r` disambiguated by `scope:`; the two `test-verify` phases grade the lossy substrate-synthesis and report-render transforms (`.claude/workspaces/strategy/blueprints/seven-r-audit.md` frontmatter + Phase Intent).

4. **Promote + verify (Workstream C/D).** The `promote` phase runs `test-audit-7r`'s `finalize/promote-deliverable`, which declares `ownership: shared` on the run root (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md` lines 19-22). `shared-promotion.ts` then moves the whole `audit/7r-audit` name directory to `.spec/shared/deliverables/audit/7r-audit/` and writes a `promoted-to.txt` forwarding marker (`.claude/hooks/infrastructure/shared-promotion.ts` lines 216-249, 301-342). Confirm with `git ls-files` that the promoted pack is tracked.

Use a synthetic brief because the leaf's acceptance is "the pipeline produces a coherence-verified reference audit," not "we engaged a real client"; a synthetic brief is sufficient and keeps the run reproducible. If the operator supplies a real brief at execution time, use it — but do not block on one.

## Risks

Severity-ordered, each tied to the smallest safe fix and an explicit check.

1. **(High) Gitignore-vs-promote ordering causes a silent tracking failure.** Workstream C in the brief lists "promote, then apply gitignore exception." Because the workspace path is untracked, promotion uses `fs.renameSync` + `git add -A`, which skips a still-ignored shared path (`.claude/hooks/infrastructure/shared-promotion.ts` lines 324-339). *Fix:* apply the slug-scoped `!` exception before `promote`. *Check:* after promote, `git ls-files .spec/shared/deliverables/audit/7r-audit/<slug>/` returns the pack's files (non-empty).

2. **(High) Already-promoted short-circuit hides a no-op.** `promoteSharedDeliverableForHandoff` returns `alreadyPromoted` (does nothing) if `.spec/shared/deliverables/audit/7r-audit/` already exists or a name-level `promoted-to.txt` marker is present (`.claude/hooks/infrastructure/shared-promotion.ts` lines 370-389). A stale shared dir or marker from a prior aborted run would make promotion silently skip. *Fix:* verify a clean pre-run state (no existing shared `audit/7r-audit/`, no stale local `promoted-to.txt`) before the run. *Check:* both paths absent before `promote`.

3. **(Medium) Promotion fires once per deliverable *name*, not per client.** `deriveSharedDeliverableRoots` slices only `[category, name]` = `audit/7r-audit` and moves that whole directory (`.claude/hooks/infrastructure/shared-promotion.ts` lines 216-249). For the single reference client this is correct and safe (the blueprint's "Promotion Granularity" note confirms — `seven-r-audit.md` lines 345-347). *Implication, not a fix:* do not run a second client through this path expecting re-promotion; that would need a bespoke per-client `finalize/promote-deliverable` lane. Record this so 11s/QA doesn't mistake the single-fire behavior for a bug.

4. **(Medium) `report.md` must exist at the run path or promote HALTs.** `finalize/promote-deliverable` asserts `report.md` under `run_path` and HALTs `REPORT_MISSING` otherwise (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md` lines 38-39, 54-56). *Check:* `report-build` produced `report.md` at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<slug>/report.md` before `promote`.

5. **(Medium) Five operator checkpoints make this an interactive multi-turn run.** Gates sit after `r0-substrate-verify`, `r1-reach`, `r4-resonance-identity`, `r7-reality-audit`, and `report-review` (`seven-r-audit.md` User Checkpoints). The synthetic brief must be rich enough that the operator can actually approve each gate without a real client. *Fix:* make the reference brief minimal but *decision-complete* (enough to commit at each gate). *Check:* each checkpoint approvable from brief + produced substrate alone.

6. **(Low) Shared-ownership resolves via the single-owned-entry fallback, not path matching.** The subroutine's `outputs_written[].path` uses `<client-slug>` angle-bracket placeholders, but `substituteTemplateSegments` only substitutes `[bracket]` keys (`.claude/hooks/infrastructure/shared-promotion.ts` lines 70-76), so the template never resolves the real slug. Resolution still returns `shared` because there is exactly one owned entry (`matchSubroutineOwnership` single-entry fallback, lines 116-118). It works today, but it is load-bearing on "exactly one owned entry." *Check:* the resolved handoff log line reads `Resolved handoff output ownership as shared`.

## Simpler Alternative

Skip the full orchestrated 21-phase walk and instead hand-assemble a minimal `audit/7r-audit/<slug>/` directory (R0–R7 parts + `report.md`) and invoke only `finalize/promote-deliverable` + the gitignore exception.

*Reject for this leaf.* The leaf's stated outcome is to prove the libraries + blueprint + skills work *end-to-end*; a hand-assembled pack proves nothing about the pipeline and produces a reference audit that was never actually generated by the method it is supposed to exemplify. The cheapest legitimate simplification is *inside* the recommended path: keep the orchestrated walk but pre-stage a deliberately small synthetic brief so the five checkpoints clear quickly. That preserves the end-to-end proof while bounding run cost.

## Checklist

### Workstream A — Setup
- [ ] Activate `strategy` workspace (`admin-activate-workspace`); confirm `.spec/workspaces/strategy/orchestrator/state.md` exists.
- [ ] Select `seven-r-audit` blueprint (`admin-select-blueprint`).
- [ ] Author + record a minimal, decision-complete synthetic reference brief; fix the `<reference-slug>` (recorded for reproducibility).
- [ ] Confirm clean pre-run state: no existing `.spec/shared/deliverables/audit/7r-audit/`, no stale `promoted-to.txt` under the workspace deliverable root.

### Workstream B — Produce the audit (canon order, via orchestrator)
- [ ] R0 autonomous chain: `r0-intake-brief → r0-harvest → r0-recon → r0-sweep → r0-keywords → r0-substrate`.
- [ ] Checkpoint 1 — `r0-substrate-verify` (`test-verify`, substrate-coverage): approve R0 substrate commitment.
- [ ] Checkpoint 2 — `r1-reach`: approve R1 commitment.
- [ ] `r2-relevance-ia → r3-relatability → r4-resonance-manifesto`.
- [ ] Checkpoint 3 — `r4-resonance-identity`: approve R4 worldview commitment.
- [ ] `r5-relationship-nurture → r5-relationship-crm → r6-reliance → r7-reality-pr`.
- [ ] Checkpoint 4 — `r7-reality-audit`: approve R7 category commitment.
- [ ] `report-build` (fan-in) → `report-verify` (`test-verify`, report-coverage).
- [ ] Checkpoint 5 — `report-review` (`manual`, `actor: user`): commercial-close approval.
- [ ] Confirm `report.md` exists at `.spec/workspaces/strategy/deliverables/audit/7r-audit/<slug>/`.

### Workstream C — Gitignore + promote (correct order)
- [ ] BEFORE `promote`: add the slug-scoped layered `.gitignore` `!` exception down to `.spec/shared/deliverables/audit/7r-audit/<reference-slug>/` (deploy-accounts idiom; not a blanket `audit/` allow).
- [ ] Run `promote` (`test-audit-7r` `finalize/promote-deliverable`); confirm the run log emits `Resolved handoff output ownership as shared` and `Promoted shared deliverable ...`.
- [ ] Confirm the pack moved to `.spec/shared/deliverables/audit/7r-audit/<slug>/` and a `promoted-to.txt` forwarding marker exists at the workspace name level.

### Workstream D — Verification
- [ ] `git ls-files .spec/shared/deliverables/audit/7r-audit/<slug>/` returns a non-empty file list (shared pack is tracked).
- [ ] The audit has all R0–R7 stages plus the synthesized report; each reach part was produced by `test-audit-7r` reading the `_shared/libraries` 7R method (`.claude/skills/_shared/libraries/7r-methodology.md`, `7r-journey-canon.md`).
- [ ] Coherence: cross-references resolve; craft rules applied where applicable (17-section spine, `.foryou` footer, report-language, "7R Tamdoma Framework" branding — inherited 06p craft rule).
- [ ] The audit *applies* the method (does not re-document the libraries).

### Preservation constraints (must not regress)
- [ ] Do not modify the 07s libraries, 08s blueprint, or 09s skill/subroutines (fix upstream leaves if a gap surfaces).
- [ ] Keep the `.gitignore` exception narrow (slug-scoped); do not broaden to `!.spec/shared/deliverables/audit/`.
- [ ] Respect the `.spec/` gitignore reality everywhere else.

## Rebuttal Addendum

Responding to Codex's independent planning position. We converge on the shape — orchestrated `seven-r-audit` walk, synthetic-but-realistic brief unless the operator supplies one, single-fire name-level promotion, preserve upstream and escalate defects to the owning leaf, and a `git ls-files` tracking gate. Three substantive divergences and two adopt-from-Codex points remain.

**1. (Primary) Codex catches the gitignore failure but does not prevent it.** Codex frames the exception as added "when the promoted artifact is ready to commit" — i.e., *after* `promote` — and treats "gitignore false success" as a verification concern caught by `git ls-files`. That repeats the brief's risky ordering. `shared-promotion.ts` moves the untracked workspace pack via `fs.renameSync` and then runs `git add -A` itself (`.claude/hooks/infrastructure/shared-promotion.ts` lines 324-339); if the `!` exception is not already present, that built-in `git add` silently no-ops on the still-ignored shared path. The artifact is not lost — it sits on disk — but promotion *reports success while tracking it nothing*, deferring tracking to a separate, easily-forgotten manual commit. Detection (`git ls-files`) finds the gap after the fact; pre-staging the slug-scoped `!` exception *before* `promote` makes promotion's own `git add` do the tracking atomically. My independent position's pre-stage step (Recommended Direction step 2) stands as the safer ordering; Codex's `git ls-files` gate is a good backstop on top of it, not a substitute.

**2. Codex scopes the already-promoted short-circuit to "later runs" only — it also bites this run.** Codex notes the short-circuit "can short-circuit later runs once that root exists" (a future-run framing). But `promoteSharedDeliverableForHandoff` returns `alreadyPromoted` whenever `.spec/shared/deliverables/audit/7r-audit/` exists or a name-level `promoted-to.txt` marker is present (`.claude/hooks/infrastructure/shared-promotion.ts` lines 370-389). A *prior aborted attempt at this very leaf* that left a partial shared dir or stray marker would make this run's `promote` a silent no-op. So the clean-pre-run-state check (my Risk #2) is a first-run requirement, not only a future-run caveat.

**3. Adopt from Codex: the `client_brief_path` plumbing is a real execution contract I under-specified.** Codex is correct that the brief must be *saved and passed by path*, not held in conversation: `r0/record-intake` lists `client_brief_path` as a required input and HALTs `MISSING_INPUT` without it (`.claude/skills/test-audit-7r/subroutines/r0/record-intake.md` lines 13-15, 37), and the run spine forbids placeholders, invented evidence, and future-fill language, reserving `unknown - to gather in R0 intel` for genuine R0 gaps only (`.claude/skills/test-audit-7r/libraries/run-spine.md` line 30). This confirms — with a surface I had not cited — *why* my Risk #5 (decision-complete brief) matters: a thin brief does not fail loudly, it silently degrades the reference artifact into a field of `unknown` labels. The merged plan should require the brief be recorded at a stable path and passed as `client_brief_path`, and that R0 intake gaps be the exception, not the rule.

**4. Reconcile the Simpler Alternative — Codex's is better than my flat rejection.** I rejected hand-assembly outright; Codex keeps a scope-faithful manual handoff as a controlled fallback "if the orchestrator path is blocked," recorded as an execution deviation. Codex is right, once the distinction is drawn: the thing to reject is hand-*authoring* report prose (proves nothing about the pipeline); a manual handoff that still invokes the same `test-audit-7r` scopes in blueprint order, with the same `run_path` and `client_brief_path` and both `test-verify` gates, still proves the skill/run contract. I withdraw the flat rejection in favor of Codex's bounded-deviation framing — with the hard line that any fallback must run the real producers, never substitute authored content.

**Net:** no fork between us is decision-blocking. The one correction that must land in synthesis is the gitignore *ordering* (pre-stage before promote, not detect-after-promote); everything else is additive convergence.

### Second round — response to Codex's rebuttal addendum (operator-requested deeper debate)

Codex's rebuttal conceded both of my load-bearing points — the pre-promote `.gitignore` ordering and the clean-pre-run-state guard — and its proposed synthesis merge (codex.md "For synthesis, I would merge the positions this way…") matches what I would write. There is no decision-blocking fork left. Three things to settle for the record.

**1. One mischaracterization to clear, not a disagreement.** Codex writes it "would not turn Claude's orchestrator/canonical-spawn-lane framing into a separate new implementation surface." I never proposed a new surface — the orchestrator's Blueprint mode *is* the existing execution lane (`.claude/workflow/orchestrator.md`), which Codex itself then cites as the right lane. We fully agree: drive the run through the existing orchestrator handoff + canonical spawn lane, with Codex's bounded scope-faithful fallback held in reserve and never allowed to hand-author a pack. No daylight here.

**2. The reference slug is a setup-time gate, not a run-time detail.** Codex's `reference-7r-audit` value is fine, but the synthesis should pin *when* it is chosen: the slug is load-bearing twice — it is the `client_slug` passed into every `test-audit-7r` scope *and* the path segment of the slug-scoped `.gitignore` exception. The exception cannot be pre-staged (point 1 of my first round) until the slug is fixed, so slug selection must happen in Workstream A setup, before the run, not improvised at promote time.

**3. Two acceptance refinements on top of Codex's good list.** Codex's acceptance set (report.md, non-placeholder R0–R7 parts, manual approval, actual promotion, non-empty `git ls-files`) is right; add two:
   - **Positive promotion proof, not just file presence.** After `promote`, assert the `promoted-to.txt` forwarding marker exists at the workspace name level, not only that files landed in shared. Files-present passes even on a stale leftover; the marker confirms *this* run's promotion actually fired — closing the already-promoted short-circuit from the success side, complementing my first-round pre-run absence check.
   - **Count producer outputs, not literally "8 files."** The acceptance check must verify each scoped producer output exists (R4 manifesto + identity, R5 nurture + crm, R7 pr + audit, etc.), because "8 parts" is the conceptual R0–R7 stage map recorded in `plan.md` `## Doc/Code Tensions`, not the count of artifacts the blueprint actually writes. QA should not look for exactly eight files.

**Close:** with both independent positions and both rebuttals (plus this requested deeper round) on disk and fully converged, the phase is ready for synthesis. The synthesis target is essentially the merge Codex already outlined, with the slug-timing and two acceptance refinements above folded in.

## Addendum Log

- Initial independent planning position written from the phase brief and live host-codebase grounding (blueprint, promotion infrastructure, promote subroutine, gitignore). Surfaced the gitignore-vs-promote sequencing risk and three vocabulary divergences (blueprint name `seven-r-audit`, deliverable name segment `7r-audit`, path placeholder `<client-slug>`); recorded the resolved terms in `plan.md` `## Doc/Code Tensions`.
- Rebuttal addendum written responding to Codex's independent position. Confirmed Codex's `client_brief_path` contract against `r0/record-intake.md` and `run-spine.md` (newly consulted surfaces). Held the gitignore-ordering correction (pre-stage before promote vs Codex's detect-after-promote), narrowed the already-promoted short-circuit to also threaten this run, adopted Codex's `client_brief_path` plumbing, and withdrew my flat hand-assembly rejection in favor of Codex's bounded scope-faithful fallback.
- Second-round rebuttal (operator-requested deeper debate) written responding to Codex's rebuttal addendum. Confirmed full convergence; cleared the "new implementation surface" mischaracterization (orchestrator Blueprint mode is the existing lane), pinned slug selection to setup time as gitignore-path-bearing, and added two acceptance refinements (positive `promoted-to.txt` marker check; count scoped producer outputs not literally eight files). No new live surfaces consulted; refinements rest on surfaces confirmed earlier this session.
