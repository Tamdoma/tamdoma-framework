# Planning Brief — switch-workspace-blueprint

## User Intent Snapshot

- **Requested change:** Let a website-building blueprint, after deployment, run the **Technical SEO Audit** (a blueprint that lives in the separate **SEO** workspace) and then continue in the website workspace to consume the audit's results. Decide whether the framework should grow a *general* "a blueprint phase invokes another blueprint and returns" mechanism — where the called blueprint may be in the same or a different workspace — with the Technical SEO Audit flow as its first real application.
- **Outcome sought:** A grounded go/no-go on the general blueprint-call/return mechanism, plus (if go) an implementation-ready design; (if no-go) a minimal operator-driven fallback plan. Either way, the three website builders gain an opt-in post-deploy flow that runs `technical-seo-audit` (SEO workspace) and then `technical-seo-fix` (website workspace) and returns.
- **Why this matters now:** Website builders already contain lighter SEO phases (`seo-planning`, `seo-validation` via `test-audit-technical-seo`), but the *full* Technical SEO Audit (remote Screaming Frog crawl → triage → remediation pack) is a heavier standalone SEO-workspace blueprint. Today nothing connects the end of a website build to it except manual operator re-activation — `technical-seo-fix` literally documents "the operator switches back to the SEO workspace manually." The operator wants this stitched into the builder walk.
- **Constraints and exclusions:** Lowest net complexity that satisfies the issue. Must not materially degrade the mental model (workspace → blueprint → phase → skill). Keep the Technical SEO Audit where it is (an SEO-workspace blueprint) — do not relocate or duplicate it into the website workspace. Reuse the existing `technical-seo-fix` blueprint for consumption rather than duplicating fix logic. Keep this distinct from the in-flight `extension-system` (extensions stay intra-workspace phase bundles). Compose existing primitives with additive state only — **no net-new phase-kind / no new orchestrator phase semantics** (this is the go/kill bar).
- **Decision trigger:** **Decide-first, then build.** Planning resolves whether a phase-driven blueprint-call/return mechanism can be built within the bar above. **Go** if it composes `admin-activate-workspace` + the resume/park primitive + shared-deliverable handoff using only additive state fields and the existing phase item shape. **Kill → fallback** to the manual operator switch + auto re-entry path if it would require a new phase-kind or new orchestrator semantics.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Scope

A **phase-driven blueprint call/return** capability and its first application:

- **Mechanism (subject to the go/kill bar):** a blueprint phase can invoke another blueprint and resume the caller afterward. The called blueprint may be in the **same** workspace (e.g. `technical-seo-fix`) or a **different** workspace (e.g. `seo/technical-seo-audit`). The orchestrator parks the caller (return frame: origin workspace, origin blueprint, resume index), activates/selects the callee, runs it to completion, then re-activates the caller and resumes at its next phase. Built only from: `admin-activate-workspace`, the resume/park primitive (`admin-create-resume-state` + `workflow_state` + `resume-state.md`), shared-deliverable handoff, and **additive** state fields on the existing per-workspace runtime state and/or root sentinel. One level of call/return; multiple sequential calls allowed (audit then fix).
- **First application — opt-in post-deploy SEO flow** appended to the tail of the three website builders (`national-brand-website`, `local-business-website`, `ecommerce-website`), after `analytics-apply-execute`:
  1. An **opt-in checkpoint** at the excursion point (run the technical SEO audit now, or skip).
  2. **Call `seo/technical-seo-audit`** against the deployed URL → its `seo-review` checkpoint → auto-promotes the remediation pack to `/.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/`.
  3. **Call `website/technical-seo-fix`** (same workspace) → consumes the shared pack → its `review-and-plan` checkpoint → applies approved fixes → verifies → finalizes.
  4. **Return gate** back in the builder, operator-confirmed.

State/orchestrator surfaces in scope: per-workspace runtime state `/.spec/workspaces/<name>/orchestrator/state.md`, root sentinel `/.spec/orchestrator/state.md`, config `/.spec/config.md`, and orchestrator runbooks under `.claude/workflow/orchestrator/` (state-and-modes, startup, compact-boundary-resume). Authoring/validation surfaces: `blueprint.schema.yaml`, `state-workspace.schema.yaml`, and `framework:verify` coverage for the new additive fields. The three builder blueprints. The two called blueprints are **referenced**, not modified.

## Non-Goals

- No relocation or duplication of the Technical SEO Audit into the website workspace; no change to how the audit works internally.
- No duplication of fix-application logic — reuse `technical-seo-fix`.
- No nesting / full call stack and no divergent-branch forking in v1 (one level, sequential calls only; deeper nesting documented as a future seam).
- No merge with `extension-system`; extensions stay intra-workspace phase bundles.
- No re-running or changing the lighter in-blueprint SEO phases (`seo-planning`, `seo-validation`).
- No changes to `shared-promotion.ts` or the called blueprints' own checkpoints (beyond adding the one return gate).
- Not forcing the audit on every build (it is opt-in).
- `advertising-landing-page` (landing-pages workspace) and `technical-seo-fix` (a consumer, not a builder) are out of the builder set.

## Deliverables

Planning phase delivers:

1. A go/no-go decision on the phase-driven mechanism against the go/kill bar, with the concrete feasibility argument (does invoking a blueprint as a phase require a new phase-kind, or can it ride additive frontmatter fields + existing primitives?).
2. If **go**: an implementation-ready design — the additive blueprint frontmatter field(s) for a blueprint-call phase, the additive workspace/root state fields for the return frame, the orchestrator walk-composition + park/return rule, the opt-in and return-gate checkpoint placement, input flow (deployed URL → audit target; Astro project path → fix), and the `framework:verify` checks for the new fields.
3. If **no-go**: the manual fallback design — a builder checkpoint that hands off to a manual audit run, with auto re-entry to the consume step on website re-activation.
4. The mapping of the new tail phases onto all three builder blueprints.

## Inputs Reviewed

- `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`
- `.claude/workflow/orchestrator.md`, `.claude/workflow/orchestrator/state-and-modes.md`, `.claude/workflow/orchestrator/compact-boundary-resume.md`
- `.claude/skills/admin-activate-workspace/SKILL.md`, `.claude/skills/admin-select-blueprint/SKILL.md`
- `.claude/workspaces/{website,seo}/manifest.yaml`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `.claude/workspaces/website/blueprints/{technical-seo-fix,national-brand-website,local-business-website,ecommerce-website}.md`
- `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`
- `issues/.scripts/lifecycle.ts`, `issues/config.yaml`
- In-flight sibling: `issues/open/extension-system.md` (+ its leaf series)

## Findings

1. **The "two states" are real and already separated.** Root sentinel `/.spec/orchestrator/state.md` carries `workspace:` only; `mode:` lives in `/.spec/config.md`; per-workspace runtime (blueprint, phase, index, `workflow_state`) lives in its own folder `/.spec/workspaces/<name>/orchestrator/state.md`. Because each workspace's runtime is a separate folder, switching the active-workspace pointer does **not** destroy the original workspace's progress — it persists. A large part of "switch away and come back" already works at the storage layer; the missing pieces are the return frame and the orchestrator drive.

2. **Cross-workspace handoff already exists via shared deliverables.** `technical-seo-audit` (SEO) promotes a remediation pack; `technical-seo-fix` (website) consumes it. The audit's design is to "hand that plan off to other workspaces without mixing diagnosis and code changes."

3. **Park-and-resume already exists.** `admin-create-resume-state` parks one next-phase handoff and sets `workflow_state: awaiting_operator_resume`; startup reads `resume-state.md` and resumes after explicit authorization. Built for compaction, but structurally "suspend a workspace's next step, do something else, resume." Closest existing primitive to the return frame.

4. **Mini-blueprint** (`admin-design-mini-blueprint`) is an existing transient one-off plan primitive (the `extension-system` "escape hatch") — an alternative worth weighing.

5. **Shared promotion of the audit pack is real and wired (verified).** `spider-findings-triage.md` declares `ownership: shared` (line 24); the framework auto-promotes `[deliverable_dir]` to `/.spec/shared/deliverables/seo/technical-seo-audit/<site-slug>/` after review. Promotion is generic (`outputs.ownership: shared` in `shared-promotion.ts`), not a per-skill registry. The operator's Fork-D assumption holds.

6. **All three builders share an identical tail:** `... seo-validation → deployment → analytics-apply-preflight → analytics-apply-execute`. The new opt-in excursion + consume phases append after this in all three.

7. **The mechanism generalizes beyond workspace-switching.** Reusing `technical-seo-fix` means a builder must invoke another blueprint **in the same workspace** too. So the true primitive is "a blueprint phase invokes another blueprint and returns" — workspace-crossing is one variant, not the defining trait. The SEO flow exercises both variants (cross-workspace audit, same-workspace fix), which strengthens the case for one general mechanism. (Slug `switch-workspace-blueprint` is kept as the headline handle; consider a rename like `invoke-blueprint-return` at synthesis.)

8. **The excursion is mid-walk, not terminal.** A consume step follows the audit, so the builder is not finished when the audit runs and must resume afterward — `deployment → [call technical-seo-audit] → [call technical-seo-fix] → done`. This is the mid-walk case of Fork C.

9. **`extension-system` is a distinct sibling.** It inserts optional phase *bundles* into one blueprint's walk, same workspace, registry-resident, up-front selection — explicitly intra-workspace. This issue is the cross-/same-workspace whole-blueprint round-trip cousin. Keep distinct; cross-reference.

10. **Input flow to confirm in design:** the audit needs the deployed URL (captured at the `deployment` phase); `technical-seo-fix` needs the Astro project path and the promoted pack path. These must thread through the call phases' handoffs.

## Decision Framing

### Resolved by grill (2026-06-11)

- **A — Issue identity:** decide-first, then build.
- **B — vs `extension-system`:** distinct mechanism.
- **C — Return semantics:** support both finished and mid-walk (SEO case is mid-walk).
- **D — Data flow:** audit promotes to shared (verified); each builder gains a consuming step.
- **E/Optionality:** operator opt-in at the excursion point (not forced, not up-front-only).
- **F — Consuming phase:** reuse the existing `technical-seo-fix` blueprint (revealing the same-workspace blueprint-call need → general mechanism).
- **G — Excursion trigger:** phase-driven (orchestrator suspends & resumes).
- **H — Go/kill bar:** greenlight only if it composes existing primitives with additive state and **no new phase-kind**; else manual fallback.
- **I — Builder set:** `national-brand-website`, `local-business-website`, `ecommerce-website`.
- **J — Checkpoints:** keep each called blueprint's own checkpoints; add one operator-confirmed return gate.
- **Recursion:** one level, multiple sequential calls; no nesting in v1.
- **Planning acceptance:** go/no-go + build plan if greenlit.

### The one genuine decision left for the consultants

**Can a phase-driven blueprint call/return be expressed within the go/kill bar (additive state, existing phase shape, no new phase-kind, no new orchestrator semantics)?**

- If a blueprint-call phase can be modeled as an existing phase shape carrying an additive field (e.g. an optional `invokes_blueprint:` + return marker) that the orchestrator handles by *composing* activate-workspace + park/resume + the existing checkpoint machinery — then **go**.
- If driving it requires a new phase execution model, a new phase-kind concept, or rewriting the walk semantics — then **kill** and adopt the manual operator switch + auto re-entry fallback.

This is the fork Claude and Codex must argue from the host codebase, each grounding feasibility in the actual orchestrator runbooks, schema shape, and state machinery. It is not operator fuzz; it is an engineering judgment the dual-consult is for.

## Detailed Checklist

### Workstream 1 — Feasibility / go-kill determination
- [ ] Map exactly which existing primitives cover each step of call/return (activate-workspace = switch; resume/park = return frame; shared deliverables = data handoff; config/sentinel/runtime = the three states).
- [ ] Determine whether a blueprint-call phase fits the existing phase item shape with additive fields, or demands a new phase-kind / new orchestrator semantics (the go/kill test).
- [ ] Decide whether the return frame lives on the root sentinel (global) or the caller's workspace runtime state (workspace) — name the additive field(s).
- [ ] Confirm `workflow_state` can carry an excursion-pending posture additively (vs. `awaiting_operator_resume`).

### Workstream 2 — Walk composition & checkpoints (if go)
- [ ] Define the orchestrator park → activate callee → select callee blueprint → run → re-activate caller → resume rule, deterministically reconstructable at a session boundary.
- [ ] Place the opt-in checkpoint, preserve both called blueprints' checkpoints, and add the single return gate.
- [ ] Specify input threading: deployed URL → audit; Astro project path + promoted pack path → fix.
- [ ] Specify the skip path (operator declines the audit → builder finishes normally).

### Workstream 3 — Builder blueprint edits
- [ ] Append the opt-in excursion + two sequential calls (audit, then fix) to `national-brand-website`, `local-business-website`, `ecommerce-website` after `analytics-apply-execute`.
- [ ] Add the corresponding Phase Contracts rows for the new boundaries.

### Workstream 4 — Validation & regression (if go)
- [ ] Add `framework:verify` coverage for the new additive blueprint/state fields and call-target resolution.
- [ ] Prove all existing blueprints validate unchanged; new fields are additive.
- [ ] Prove the return frame survives resume/compaction.

### Workstream 5 — Fallback design (if no-go)
- [ ] Specify the manual operator switch + auto re-entry path and where its checkpoint sits.

## Acceptance Criteria

Planning is accepted when:
- [ ] A go/no-go decision is recorded with a feasibility argument grounded in the orchestrator runbooks, `blueprint.schema.yaml`, and the state machinery.
- [ ] If go: the additive blueprint field(s), the additive return-frame state field(s), the walk-composition/park-resume rule, checkpoint placement (opt-in + preserved sub-checkpoints + one return gate), input threading, and `framework:verify` coverage are all specified to implementation-ready detail.
- [ ] If no-go: the manual fallback path is specified to the same readiness.
- [ ] The new tail is mapped onto all three builders, with existing blueprints proven to stay valid (additive only).
- [ ] The boundary against `extension-system` and the one-level no-nesting limit are stated.

## Done Means

A grounded, approved planning decision: whether the framework adopts a phase-driven blueprint call/return mechanism (within the additive/no-new-phase-kind bar) or the manual fallback — and, for the chosen path, an implementation-ready design that lets the three website builders optionally run the Technical SEO Audit after deploy and then consume its shared remediation pack via `technical-seo-fix`, returning to finish.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/workflow/orchestrator/state-and-modes.md`
- `.claude/workflow/orchestrator/compact-boundary-resume.md`
- `.claude/skills/admin-activate-workspace/SKILL.md`
- `.claude/skills/admin-select-blueprint/SKILL.md`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`
- `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/hooks/infrastructure/shared-promotion.ts`
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md`
- `issues/open/extension-system.md`

## Doc/Code Tensions

- **Vocabulary / slug:** "switch to a different workspace... go back" has no existing codebase term. Closest constructs: `admin-activate-workspace` (the switch) and `admin-create-resume-state`/`awaiting_operator_resume` (park/resume). The grill revealed the mechanism generalizes to *same-workspace* blueprint calls (Finding 7), so the working slug `switch-workspace-blueprint` undersells it; a rename such as `invoke-blueprint-return` is flagged for synthesis. No "excursion," "return frame," or "blueprint call/return" construct exists today.
- **Sibling overlap (resolved):** `extension-system` (intra-workspace phase bundles) vs this issue (cross-/same-workspace whole-blueprint round-trip) — kept distinct per operator decision.
- **Go/kill tension to resolve in positions:** Fork G (phase-driven excursion) vs Fork H (no new phase-kind) may be in tension; the feasibility of expressing a blueprint-call phase additively is the central engineering judgment for the consultants.
- No live-surface contract was found to be violated during the planning grounding pass; the shared-promotion contract was checked against `shared-promotion.ts` + `spider-findings-triage.md` and confirmed.

## Addendum Log

- 2026-06-11: Issue created with planning-grill signal ("Interview and grill me relentlessly until we both come to a mutual understanding"). Grill pass run in place of the first independent Claude position.
- 2026-06-11 (grill round 1): Resolved Forks A–D; verified shared promotion is wired; opened Forks F–J.
- 2026-06-11 (grill round 2): Resolved F (reuse technical-seo-fix → mechanism generalizes to same-workspace blueprint calls), G (phase-driven), H (compose existing primitives + additive state, no new phase-kind), I (three builders).
- 2026-06-11 (grill round 3): Resolved optionality (operator opt-in at excursion), J (keep called-blueprint checkpoints + one return gate), recursion (one level, sequential calls), planning acceptance (go/no-go + build plan if greenlit). Grill complete; brief sharpened across all five consequence surfaces.
