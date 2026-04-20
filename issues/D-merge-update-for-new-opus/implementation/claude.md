# Position

The inherited planning synthesis is directionally sound. The four-stage ordered execution (docs → manifests → hooks → cross-cutting scans) with two plan-level verification gates is the right structure, and every workstream maps to a real enforcement surface. The execution brief is executable as written, but there are five implementation-time questions the plan answers at a planning level that still need a concrete answer before code is written. Those are the focus of this independent position.

The most important observation is that this pass spends most of its risk budget on two hinges:

1. **The default-load presence scan** (Stage 2E second gate, Stage 4 standing CI) is the single check that prevents the "Stage 3 deadlock" failure mode. It does not exist yet. Its implementation determines whether R2 (total spawn deadlock) stays mitigated in practice.
2. **The per-skill Subroutine Execution Contract pre-audit** (Stage 2A) is the single check that prevents the R3 mid-process halt failure mode. Its output has no designated home in the plan. If the audit runs in a consultant's head and never gets written to disk, R3 is not actually mitigated — we just moved the failure from "discovered during execution" to "discovered during QA review of the execution."

Both items are mitigations the plan correctly identifies; both need concretization before implementation starts. Everything else is comparatively routine.

Secondary observations:

- **Hook pipeline ordering must be confirmed, not assumed.** `library-injection.ts` and `context-embed.ts` both live in `.claude/hooks/infrastructure/enforcement/rules/`. If `context-embed.ts` runs before `library-injection.ts`, the default-load check sees an already-modified manifest. If it runs after, the subroutine determination runs on the unhardened library state. I did not verify the order in this pass; implementation must read `.claude/hooks/infrastructure/enforcement/` to confirm the rule sequence before editing either file.

- **Subroutine ID path conventions are heterogeneous in the existing repo.** `dev-build-astro`'s manifest I already dumped earlier uses `phases/mockup-analysis`, `analytics/apply-config`, `targeted/apply-change`, `phases/component-library-analysis`. Other skills likely use `units/*` (the seed report's `units/service-page` example). The new `subroutineFileExists(skillName, subroutineId)` helper in `validate-handoff-schema.ts` must handle all these prefixes. Writing a fixed-path resolver would silently miss heterogeneous subroutine IDs.

- **The "18th skill" in Workstream D / Stage 2B is still unidentified.** The planning `plan.md` lists 17 named skills plus a note that the 18th "needs re-confirmation against the live repo." Implementation cannot start Stage 2B without identifying it. This belongs to Stage 0 pre-work, not buried inside Stage 2A.

- **`dev-build-astro` needs its own Subroutine Execution Contract variant.** The standard contract is "on subroutine dispatch, run Step 0 boot, then jump to the subroutine, do not run unrelated parent process steps." `dev-build-astro` has `parallel_mode: internal` and a long sequential-then-parallel Process (phases 5.0-5.4). When a subroutine is NOT specified, it must run the full internal phase sequence. When a subroutine IS specified (e.g., `phases/mockup-analysis`), it must run boot + that phase, not the full sequence. Writing one contract for all 18 skills forces a poor compromise here.

- **Backward-compat window for `inputs.subroutine`.** The plan keeps `inputs.subroutine` as a compatibility fallback indefinitely. That is fine for this pass but should be recorded as "indefinite; future deprecation is out of scope." Otherwise the next 4.8 hardening pass will re-litigate the question.

# Recommended Direction

**Insert a Stage 0 pre-work micro-stage before Stage 1 begins.**

Stage 0 is three days or less of read-only investigation that produces concrete answers to the implementation-time questions the plan leaves open. It blocks Stage 1 only by a few days; every subsequent stage benefits from having these answers in hand.

Stage 0 deliverables (all in one audit file, `.claude/docs/2026-04-opus-47-hardening-audit.md`, checked into the same PR as Stage 1):

1. Hook rule pipeline ordering, documented as a linear list of rule files in execution order with what each one reads and writes. Read `.claude/hooks/infrastructure/enforcement/` to produce this.
2. Subroutine ID path conventions across all 18 subroutine-dispatch skills, documented as a lookup table: `skillName -> { prefixes: [...], lookup: (subroutineId) => path }`. This is the spec the `subroutineFileExists` helper follows.
3. The 18th subroutine-dispatch skill identified by grepping `.claude/skills/*/SKILL.md` for dispatcher wording and comparing against the 17-named list.
4. `dev-build-astro` Subroutine Execution Contract variant drafted — specifically distinguishing the no-subroutine (full phase sequence) path from the with-subroutine (boot + targeted phase) path, and verifying compatibility with `parallel_mode: internal`.
5. Skill-registry selftest's actual validation surface audited. Read `.claude/hooks/infrastructure/skill-registry.ts` and document what selftest actually checks. This clarifies the division of labor between "selftest green" (Stage 2E first gate) and "default-load presence scan green" (Stage 2E second gate).
6. Per-skill Subroutine Execution Contract audit (the Stage 2A pre-audit, pulled forward into Stage 0). For each of the 18 skills, enumerate which Process steps are "startup/context-loading" vs "post-dispatch." This output is what Stage 2B consumes.

After Stage 0, execute Stage 1 → 2 → 3 → 4 as written in the plan, with these specific additions:

- **Implement the default-load presence scan as a reusable Bun script** `.claude/hooks/tests/scan-default-load-presence.ts`. It enumerates every `libraries.required[]` entry across all SKILL.md files and exits non-zero if any entry lacks `default_load: true`. Used as the Stage 2E second gate AND as a Stage 4 standing CI check from the same script.

- **Implement the mojibake regression scan as a reusable Bun script** `.claude/hooks/tests/scan-mojibake.ts`. Add it to CI immediately after Stage 1 lands (not just at Stage 4) so between-stage regressions are caught at PR time.

- **Write the `subroutineFileExists` helper using the Stage 0 lookup table, not a fixed-path resolver.** The helper should accept `(skillName, subroutineId)` and use the per-skill prefix conventions from the audit file. Cache results in a module-local Map keyed by `${skillName}:${subroutineId}` to avoid repeated stat calls on the hot path.

- **In `context-embed.ts`, log a deprecation warning when `inputs.subroutine` is read as fallback.** This is a one-line console.warn; it does not change behavior but makes the compat window visible in operator logs. Makes future deprecation surface evidence.

- **Before merging Stage 3, run `bun run hooks:typecheck` and `bun run hooks:verify` in addition to the named test scripts.** The plan's regression checklist includes these; reading the execution-brief as a sequence made it implicit whether they run between stages. Make them explicit Stage 2→3 and Stage 3→4 gates.

**Packaging preference:** Multi-PR. Stage 0 + Stage 1 land as PR#1 (pure prose + audit doc, low-risk). Stage 2 lands as PR#2 (manifest migration, gated on PR#1 selftest green). Stage 3 lands as PR#3 (hook hardening, gated on PR#2 selftest AND default-load scan both green). Stage 4 regression scans land in CI config as part of PR#3.

Single-PR is acceptable per the planning synthesis if the operator prefers, but the three-PR sequence is strictly safer for review bandwidth given the pre-audit plus the hook hardening blast radius.

# Risks

**R1 — Stage 0 discovers a fourth library-declaration mechanism I haven't accounted for.** Specifically, if the skill-registry selftest or some other infrastructure path declares libraries implicitly (e.g., inferring from a directory listing, a kit manifest, or a shared index), adding `default_load: true` to SKILL.md frontmatter might not be sufficient. Severity: medium. Mitigation: Stage 0 Item 5 (selftest audit) is specifically designed to surface this. If discovered, escalate to a mid-pass planning addendum before Stage 2 proceeds.

**R2 — Subroutine ID path conventions turn out to be fully free-form.** If different skills store subroutine files in completely different layouts (e.g., one uses `.claude/skills/foo/phases/bar.md`, another uses `.claude/skills/foo/subroutines/bar/index.md`), the `subroutineFileExists` helper becomes complex. Severity: medium. Mitigation: Stage 0 Item 2. If complexity is too high, fall back to a declarative per-skill `subroutines_path` field in SKILL.md frontmatter — but this is a mini-addendum and should be flagged.

**R3 — The `dev-build-astro` Subroutine Execution Contract variant breaks an existing use pattern.** `dev-build-astro` is invoked today by chain blueprints (local-business-website, national-brand-website, ecommerce-website) which pass inputs but no `subroutine`. The variant must preserve that "absent subroutine = full internal phase sequence" behavior verbatim. Severity: medium. Mitigation: Stage 0 Item 4 drafts the variant; Stage 3C test coverage includes "`dev-build-astro` handoff without `subroutine` is allowed" (already in the plan).

**R4 — Hook pipeline rule-order dependency surfaces during Stage 3 testing.** If `library-injection.ts` and `context-embed.ts` turn out to be order-dependent in a way Stage 0 missed, the fail-closed check might fire on valid handoffs or pass invalid ones. Severity: medium. Mitigation: Stage 0 Item 1 documents the order. Stage 3 tests must exercise the actual pipeline, not just the individual rules in isolation.

**R5 — Placeholder regex test coverage misses production patterns.** The plan tests blocked values (`"TBD"`, `"[TODO: add industry]"`) and allowed values (`"Unknown Coffee Company"`, JSON `null`). But production handoffs may include patterns neither side has seen. Severity: low. Mitigation: after Stage 3 lands, add a two-week observational window where the placeholder validator logs hits without blocking, then enable blocking on PR#4 after the patterns are verified non-false-positive. This is not in the current plan; if the operator rejects the observational window, merge directly but add the regex to a config-controlled allowlist so false-positives can be excluded without a hook edit.

**R6 — Stage 1 mojibake fix triggers merge conflicts with other in-flight PRs.** 12 files are edited; if other PRs touch them, rebase pain. Severity: low. Mitigation: schedule Stage 1 merge when no other SKILL.md-touching or workflow-touching PRs are open.

**R7 — `_shared/common-boilerplate.md` inclusion mechanism not verified.** The plan assumes the template has an inclusion mechanism for common boilerplate. If the template inlines copies instead (as is common in Markdown frameworks), the "single canonical home" plan becomes "write once, copy to template" — which re-introduces drift risk. Severity: low-medium. Mitigation: Stage 1B Step 3 already says "verify the template's existing inclusion mechanism works." This must be done before Stage 1B Step 2 ships, not after.

# Simpler Alternative

**Strip-down option:** Skip Stage 0 entirely; execute Stage 1 → 2 → 3 → 4 as the plan describes, answering the implementation-time questions ad hoc during each stage.

**What this gets:** Saves 2-3 days of upfront investigation. Stages begin immediately.

**What this loses:** Higher chance that Stage 2B or Stage 3 hits a question nobody answered upfront and stalls. The Subroutine Execution Contract audit, if run ad-hoc inside Stage 2A, has no designated output home and may not leave durable artifacts — which means R3 mitigation degrades to "we looked at it at the time" instead of "we have a documented per-skill classification." Also loses the hook-pipeline-ordering clarity, which means any surprise there gets discovered during Stage 3 testing rather than before.

**My recommendation: do not take the strip-down option.** The 2-3 days of Stage 0 investigation is cheap insurance against a mid-pass discovery that forces a planning addendum. The plan identifies all the right mitigations; it just needs to produce them as durable artifacts rather than as ad-hoc reasoning. Stage 0 is where those artifacts get created.

**Partial simplification (acceptable):** If the operator wants to save time, fold Stage 0 into the Stage 1 PR as a single PR that includes the audit doc plus the Stage 1 doc edits. This keeps the audit on disk but avoids an extra PR round-trip. Still recommend Stage 0 items be the first commits inside that PR.

# Checklist

## Stage 0 — Pre-Work Audit

- [ ] Create `.claude/docs/2026-04-opus-47-hardening-audit.md`. All Stage 0 outputs go in this single file.
- [ ] Read `.claude/hooks/infrastructure/enforcement/` directory. Document the rule execution order as a linear list: rule file → read/write surfaces → next rule. Call out any order-dependencies.
- [ ] Grep `.claude/skills/*/SKILL.md` for dispatcher wording to identify the 18th Subroutine Execution Contract skill. Cross-check against the 17 named skills in `implementation/plan.md` Stage 2B.
- [ ] For every subroutine-dispatch skill, enumerate actual subroutine file paths and prefixes. Produce a `skillName -> subroutineIdPrefixes[]` lookup table. Flag any skill where no consistent prefix pattern exists.
- [ ] For every one of the 18 skills, enumerate which Process steps are "startup/context-loading" (run always, even on subroutine dispatch) vs "post-dispatch" (skip when a subroutine is targeted). This is the Stage 2A audit pulled forward.
- [ ] Read `.claude/hooks/infrastructure/skill-registry.ts`. Document what `selftest` actually validates. Clarify the division of labor between selftest (shape-correctness of manifests) and default-load presence scan (content-correctness of `default_load` markers).
- [ ] Draft the `dev-build-astro` Subroutine Execution Contract variant text explicitly. Include the absent-subroutine path (full internal phase sequence) and the with-subroutine path (boot + targeted phase). Verify against `parallel_mode: internal` compatibility.
- [ ] Verify `_shared/common-boilerplate.md` inclusion mechanism. If the template inlines copies rather than referencing, document the discovered mechanism and adjust Stage 1B accordingly.

## Stage 1 — Docs and Common Boilerplate

Execute Workstreams A, B (No Fill-In Contract placement only), C (parallel triggers), D (mojibake, file-by-file), E (log path), F (delegation language) per `implementation/plan.md` Stage 1 subsections 1A-1F.

- [ ] 1A complete: PROCEED gate contradictions fixed in `invoke-contract.md`, `interaction-checkpoints.md`, `handoff-schema.md`. Specifically `user_confirmation.proceed` reframed as schema evidence only; `#### Skip PROCEED Gate` section deleted; `#### Default-Load Libraries` subsection replaced; `force_load` reframing inserted verbatim.
- [ ] 1B complete: No Fill-In Contract in `_shared/common-boilerplate.md` only; `_template/SKILL.md` references it via the verified inclusion mechanism.
- [ ] 1C complete: deterministic parallel trigger language in `parallel.md` and `orchestrator.md`.
- [ ] 1D complete: 12 mojibake files fixed with context-verified replacements. Decisions logged in the audit file.
- [ ] 1E complete: priority skills write to `handoff.outputs.log_path` exactly; examples labeled non-authoritative.
- [ ] 1F complete: delegation language audited and made explicit if not already.
- [ ] Add `scan-mojibake.ts` to CI so between-stage regressions are caught at PR time (not waiting until Stage 4).
- [ ] Stage 1 PR merges. Addendum log updated.

## Stage 2 — SKILL.md Manifest Migration

- [ ] 2A already done in Stage 0 (per-skill startup-vs-post-dispatch audit).
- [ ] 2B: Add "Subroutine Execution Contract" section to `_template/SKILL.md`. Apply per-skill wording to all 17 standard skills using the Stage 0 audit. Apply the `dev-build-astro` variant wording from Stage 0 Item 7. Document unit-execution skills' `HALT: INVALID_HANDOFF: subroutine required` response.
- [ ] 2C: Re-verify `libraries.required[]` inventory for every skill in the 14-skill migration list. Capture verified inventory per skill in the audit file.
- [ ] 2D: Edit all 14 SKILL.md files to add `default_load: true` immediately after `path` for every `libraries.required[]` entry. Include `dev-build-astro`'s 12 verified entries.
- [ ] 2E First gate: `bun .claude/hooks/infrastructure/skill-registry.ts selftest` green.
- [ ] 2E Second gate: `bun .claude/hooks/tests/scan-default-load-presence.ts` (new; write in Stage 3A but runnable earlier) green.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green.
- [ ] Stage 2 PR merges. Addendum log updated.

## Stage 3 — Hook Hardening

- [ ] 3A: Implement `scan-default-load-presence.ts` first (used as Stage 2 second gate). Then add fail-closed check in `library-injection.ts`. Replace injected-text wording at line 175. Add `test-library-default-load-enforcement.ts` with 5 named cases.
- [ ] 3B: Add `validateNoFillInputValue` helper in `validate-handoff-schema.ts`. Regex set MINUS `unknown` and `null`. Integrate into `validateInputsAgainstManifest`. Add tests for blocked + allowed cases.
- [ ] 3C: Add `subroutineFileExists` helper using Stage 0 lookup table, not fixed path. Add file-existence check, canonical-vs-mirror validation, deprecation-warn on `inputs.subroutine`-only reads. Update `context-embed.ts` to canonical-then-mirror read. Add hook-pipeline test exercising both rules in their documented order.
- [ ] 3D: Replace `spawn-gate.ts` line 103 block message with directive recovery wording.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green.
- [ ] Full regression checklist (11 items from `implementation/plan.md`) green.
- [ ] Stage 3 PR merges. Addendum log updated.

## Stage 4 — Cross-Cutting Regression Scans

- [ ] Doc-grep for forbidden phrases added as CI check.
- [ ] `scan-mojibake.ts` already in CI from Stage 1; confirm still green.
- [ ] `scan-default-load-presence.ts` from Stage 3A added as standing CI check (same script, second use).
- [ ] All 11 regression checklist items from `implementation/plan.md` pass.
- [ ] All 16 acceptance criteria from `planning/plan.md` verified.
- [ ] Stage 4 PR merges. Addendum log final entry.

## Follow-Up (post-pass)

- [ ] Delete seed report `issues/P-draft-update-for-new-opus.md`. Content is fully absorbed into `planning/plan.md` and `implementation/plan.md`.
- [ ] Verify 4.7 spawn determinism with a representative handoff through each of the 14 migrated skills. Log any residual nondeterminism for a future pass.

## Preservation (must not regress)

- [ ] `libraries.force_load` continues to work as the additive path for non-skill-owned shared methodology.
- [ ] Existing user-facing model unchanged: Handoff → PROCEED → Forked skill → Default-loaded libraries → Selected subroutine → Exact log path → Verify → Advance state.
- [ ] No new orchestration phase, control token, or second library-loading mechanism introduced.
- [ ] `posttool-core.ts` invented/missing heuristic remains as-is (not promoted to blocker).
- [ ] Backward-compat fallback in `context-embed.ts` for `inputs.subroutine` stays indefinitely (with deprecation warning), no future deprecation scheduled in this pass.

## Rebuttal Addendum

Codex's independent position is directionally aligned with mine on the four-stage execution shape, the deadlock risk of inverted Stages 2/3, the need to resolve the 18-skill list before bulk edits, and the need to concretize the default-load presence gate as a real artifact rather than prose. Three items deserve direct response.

**Concession 1 — Codex's `hooks:verify` framing is cleaner than my tests-path framing.** My independent position proposed the default-load presence scan as a standalone file at `.claude/hooks/tests/scan-default-load-presence.ts`. Codex correctly points out the repo already has `hooks:typecheck` and `hooks:verify` scripts in `package.json`, and the new scan should plug into that existing verification surface. This is the right framing. Adopt verbatim: the scan is a Bun script (location unchanged) but it gets wired to a new `package.json` script entry, e.g., `hooks:verify-libraries`, so it is callable by the same name-pattern operators already know. CI invokes it via the script name, not the file path. That makes the gate a first-class repeatable artifact rather than an ad-hoc scan. The same treatment should apply to the mojibake regression scan — wire it as `hooks:verify-mojibake` rather than calling the file directly.

**Concession 2 — Codex's "pre-flight within the pass" framing is cleaner than my "Stage 0" nomenclature.** My independent position labels the audit work "Stage 0" and treats it as a distinct pre-stage. Codex achieves the same outcome without inventing a new stage: treat the audit artifacts as Stage 1 pre-flight deliverables that must be checked in at the start of the Stage 1 PR before any Stage 1 edits ship. This avoids adding a stage name that would need propagation through the brief and rollout notes. The audit artifact itself is the real deliverable; whether it lives under "Stage 0" or "Stage 1 pre-flight" is cosmetic. Merged path: keep the single audit file `.claude/docs/2026-04-opus-47-hardening-audit.md` but call its production "Stage 1 pre-flight" in the implementation plan, not "Stage 0."

**Disambiguation on `dev-build-astro` handling.** Codex says `dev-build-astro` should be "handled as a normal verified member of the migration set, not as a special investigation branch." That framing is correct for Workstream B (library `default_load` migration) — 12 verified entries, migrated uniformly with the other 13 skills, no special investigation needed. But Codex's framing elides Workstream D (Subroutine Execution Contract), where `dev-build-astro` is genuinely different. It is the only skill in the migration with `parallel_mode: internal` and a Process that runs a full sequential-then-parallel phase cascade when no `subroutine` is specified. A single one-size-fits-all Subroutine Execution Contract text that says "on dispatch, run boot, then jump to the subroutine, skip unrelated parent steps" will either break the no-subroutine full-cascade path or contort itself with conditionals. These are separate concerns about the same skill: Workstream B is routine, Workstream D needs a contract variant. Merged path: adopt Codex's "normal member" framing strictly for library migration; retain my recommendation of a `dev-build-astro` Subroutine Contract variant drafted in Stage 1 pre-flight.

**Where Codex's position is silent and Claude's should carry forward:**

Codex's position does not engage with five execution-time items Claude's independent position raised. None are contradicted; none are addressed. Synthesis must preserve them because each maps to a concrete Stage 2 or Stage 3 edit decision:

- **Hook pipeline rule-order verification (Claude R4).** I resolved this during rebuttal preparation. Reading `.claude/hooks/infrastructure/enforcement/engine.ts:23-45` shows the rule priority map explicitly:
  ```
  library-injection: 22   (Schema/contract rules band)
  context-embed:     24   (Schema/contract rules band)
  spawn-gate:        40   (Advisory rules band)
  ```
  `library-injection` runs before `context-embed`, and both run before `spawn-gate`. This means: (a) `context-embed`'s new top-level `handoff.subroutine` read operates on a library-injected manifest, not a raw one — fine, because the subroutine field is independent of library state; (b) any Stage 3 test must exercise the rules in this order, not in isolation. Hold ground: this is a concrete Stage 1 pre-flight deliverable and should replace my earlier "must be verified" framing with the verified result.
- **Subroutine ID path convention heterogeneity (Claude R2).** `dev-build-astro`'s SKILL.md (already dumped in planning) uses `phases/`, `analytics/`, `targeted/` prefixes. The seed report referenced `units/service-page`. The `subroutineFileExists` helper in Workstream E cannot assume a fixed path shape. This is an execution-time concrete. Hold ground.
- **`_shared/common-boilerplate.md` inclusion mechanism verification (Claude R7).** Neither side verified whether the template currently inlines boilerplate or references it by path. If it inlines, "single canonical home" silently duplicates. Hold ground.
- **`console.warn` deprecation instrumentation on `inputs.subroutine` fallback reads.** Cheap observability win that makes the compat window auditable. Codex's position is silent. Hold ground.
- **Placeholder regex observational window or config-controlled allowlist (Claude R5).** Mitigates false-positives on production inputs that neither consultant has seen. Codex's position is silent. Hold ground at least as an optional mitigation, documented for operator choice at Stage 3B merge time.

**Concrete progress on Codex's "unresolved 18th skill" concern.** Codex is right that leaving the 18-skill list with a placeholder row is a real execution risk. During rebuttal preparation, I ran `grep -l '(Subroutine Dispatcher|dispatcher|subroutine:|units/|phases/)' .claude/skills/**/SKILL.md` and got 15 matches outside `_template/`. Cross-referencing against the planning plan's 17-name list shows four named skills were NOT matched by the grep (`cast-broadcast-framework-update`, `design-create-design-system`, `test-verify`, `write-draft-landing-copy`) and two skills matched that are NOT in the 17-name list (`arch-create-analytics-config`, `meta-update-skill-subroutines`). That is either evidence that my grep pattern is incomplete (those four named skills use different dispatcher wording) or that the 17-name list itself is imperfect. This is not conclusive enough to name "the 18th skill" in rebuttal, but it does mean the Stage 1 pre-flight item should be framed as "audit the full Subroutine Execution Contract skill set (not just confirm the 18th slot)" rather than "find one missing name." The audit should produce a reconciled concrete list with every Process section inspected, not a grep result.

**Where my position should move further toward Codex's:**

Codex's "tighten the edit target list before bulk edits" is an operational discipline recommendation more than a new technical point, but it is worth preserving as explicit synthesis guidance. The default implementation posture should be: no bulk edit begins until the target list for that edit is fully concrete on disk, with no TBDs. Claude's independent checklist implied this via the Stage 0 audit; Codex's framing states it as an execution discipline. Adopt Codex's phrasing in the synthesis.

**Net synthesis preference:**

- Adopt Codex's `hooks:verify`-style wiring for the default-load presence scan and the mojibake scan (new `package.json` script entries).
- Adopt Codex's "pre-flight within the pass" framing; rename my Stage 0 deliverables to "Stage 1 pre-flight deliverables."
- Adopt Codex's "tighten the edit target list before bulk edits" as explicit discipline in the merged plan.
- Preserve Claude's five execution-time items Codex did not engage with: hook rule-order (now verified), subroutine ID path heterogeneity, `_shared/common-boilerplate.md` inclusion verification, `console.warn` deprecation warning, placeholder regex mitigation.
- Retain the `dev-build-astro` Subroutine Contract variant as a separate Workstream D artifact, distinct from the uniform library migration treatment.
- Reframe the "18th skill" open question: Stage 1 pre-flight audits the full Subroutine Execution Contract target set from first principles (inspecting Process sections per skill), not as "find the 18th name."

No open fork remains that blocks synthesis. Both sides converge on strategy; the merged plan integrates Codex's procedural tightening with Claude's execution-time concretes.

### Rebuttal of Rebuttal (deeper-debate round; requested by user)

Codex's rebuttal was written before Codex could see mine, so the two rebuttals were produced independently — same as the planning phase. That context matters: several of Codex's explicit disagreements target my *independent* position, not my rebuttal, and my rebuttal already conceded on two of them. Strong convergence is the dominant signal.

**Convergence signal.** Codex's rebuttal lands on:

1. Default-load presence gate must be a real repeatable artifact (adopts my position).
2. Per-skill Subroutine Contract audit needs a durable on-disk home (adopts my position).
3. "Stage 0 nomenclature is unnecessary overhead; fold the work into the pass."
4. "The subroutine lookup should start from the existing canonical pattern, not a new per-skill table."
5. "No `inputs.subroutine` deprecation warning in this pass."
6. "The 18th-skill placeholder should be resolved during synthesis, not via a new audit phase."

Of these, my rebuttal addendum already conceded #3 explicitly — renaming my Stage 0 items to "Stage 1 pre-flight deliverables" and treating the audit file as a Stage 1 PR deliverable. Codex's rebuttal was written against my independent position, which still had the Stage 0 framing, so Codex did not see that concession. Synthesis should record that the Stage-0-vs-pre-flight-within-the-pass fork is already dead — both sides agree.

That leaves three specific Codex pushbacks worth direct response.

**Concession 3 — `subroutineFileExists` should use the existing canonical resolver, not a new per-skill lookup table.** Codex provides specific evidence: "the current validator already resolves subroutine manifests using the canonical pattern `subroutines/${subroutineId}.md` inside the skill directory," with explicit partitions like `phases/*`, `analytics/*`, `targeted/*`, `units/*`, `batch/*`, `finalize/*`, `verify/*`. I did not verify this specific claim during rebuttal preparation. If Codex's evidence is accurate — and it is more specific and concrete than my "subroutine IDs are heterogeneous" concern — then my proposal of a per-skill lookup table is over-engineering. YAGNI applies. Adopt Codex's approach: `subroutineFileExists(skillName, subroutineId)` uses whatever canonical path pattern the existing validator or registry uses; add tests covering the enumerated partition forms; introduce a more elaborate mapping only if repo evidence surfaces a real exception. The Stage 1 pre-flight item on "subroutine ID path conventions" becomes a *verification* task — locate and document the existing canonical resolver in the audit file — rather than a *specification* task producing a new lookup table. This is a genuine concession; my independent position was more defensive than the evidence warranted.

**Concession 4 — No `console.warn` deprecation warning in this pass.** Codex is correct that adding a deprecation warning expands scope beyond the contract-alignment hardening objective. The brief keeps `inputs.subroutine` as a silent backward-compat fallback; my proposed `console.warn` on fallback reads is a behavior change in operator logs that the brief does not require. Scope discipline matters more here than observability convenience. Drop the deprecation warning from the merged plan. If a future pass wants to deprecate `inputs.subroutine`, that pass can introduce whatever instrumentation it needs. For this pass: canonical-vs-mirror mismatch still blocks (error), mirror-only read still warns at the validator level (not the context-embed level) per the planning synthesis, and the `context-embed.ts` fallback itself is silent. This is cleaner than my earlier recommendation.

**Concession 5 (partial) — 18-skill reconciliation should happen during synthesis if possible.** Codex's framing: the synthesizer normalizes one explicit concrete list during implementation synthesis. My rebuttal reframed the question as "audit the full set in Stage 1 pre-flight" which punted the work from synthesis to execution. Codex's framing is more aggressive — try to resolve it during synthesis, and only fall back to Stage 1 pre-flight for the items that cannot be resolved from synthesis-time evidence. Adopt Codex's framing: the synthesizer attempts reconciliation; if it succeeds, the plan.md ships with a concrete list; if individual skills cannot be resolved without deeper per-file inspection, the plan.md calls those out explicitly as Stage 1 pre-flight blockers. This is a better resource allocation than my blanket "do it in pre-flight" approach.

**One correction to my own rebuttal's rule-priority finding.** My rebuttal addendum reported the priority order as `library-injection: 22 → context-embed: 24 → spawn-gate: 40`. Codex caught what I missed: `manifest-enforcement: 23` sits between `library-injection` and `context-embed`. Full Schema/contract rules band is `handoff-schema: 20 → phase-sequence: 21 → library-injection: 22 → manifest-enforcement: 23 → context-embed: 24`. This matters for Stage 3 testing — any test exercising the full pipeline must reflect the four-rule order in the Schema/contract band, not the three-rule subset I wrote. Merged plan should record the full band.

**Where Codex's rebuttal is silent and Claude's rebuttal should carry forward.** Codex's rebuttal engages aggressively with my independent position on Stage 0, subroutine lookup, and deprecation warning. It does not engage with three items from my rebuttal:

- **`_shared/common-boilerplate.md` inclusion mechanism verification (R7 in my independent; held in my rebuttal).** If the template currently inlines boilerplate rather than referencing it, the "single canonical home" strategy silently duplicates the No Fill-In Contract. This is an execution-time concrete that needs verification before Stage 1B Step 2 ships. Codex's rebuttal does not address.
- **Placeholder regex observational window or config-controlled allowlist (R5 in my independent; held in my rebuttal).** Mitigation for false-positives on production inputs. Codex's rebuttal does not address. Can be demoted to an operator-choice option documented at Stage 3B merge time, but should not disappear.
- **Multi-PR packaging recommendation.** My independent position recommended PR#1 (Stage 0+1), PR#2 (Stage 2), PR#3 (Stage 3+4). Codex's rebuttal does not address packaging, which is consistent with the planning synthesis leaving packaging as an operator choice. Preserve the recommendation (not requirement).

**Net synthesis preference (updated after this round):**

- Default-load presence scan as a `hooks:verify-libraries` script entry in `package.json` wired to a Bun script — convergent.
- Mojibake scan as `hooks:verify-mojibake` — convergent.
- Per-skill Subroutine Contract audit as a durable `.claude/docs/2026-04-opus-47-hardening-audit.md` artifact — convergent.
- Stage 1 pre-flight deliverables, not Stage 0 — convergent (my rebuttal conceded; Codex's rebuttal also pushed).
- `subroutineFileExists` uses the existing canonical resolver; tests cover enumerated partitions; no speculative per-skill lookup table — adopt Codex.
- No `inputs.subroutine` deprecation warning — adopt Codex.
- 18-skill reconciliation attempted during synthesis; residual items fall to Stage 1 pre-flight with explicit naming — adopt Codex.
- Rule priority band for Schema/contract rules recorded as `handoff-schema: 20 → phase-sequence: 21 → library-injection: 22 → manifest-enforcement: 23 → context-embed: 24` — correction to my own rebuttal.
- Preserve `_shared/common-boilerplate.md` inclusion verification as a Stage 1B precondition — Claude item, Codex silent.
- Preserve placeholder regex mitigation as operator-choice option at Stage 3B merge time — Claude item, Codex silent.
- Preserve multi-PR packaging recommendation (not requirement) — Claude item, Codex silent, consistent with planning synthesis.
- Preserve `dev-build-astro` Subroutine Contract variant as a separate Workstream D artifact distinct from library migration — my rebuttal concession, Codex did not contest.

No open fork remains that blocks synthesis. Both sides converged on strategy; the synthesized `implementation/plan.md` can be written directly without escalation to user choice.

## Addendum Log

- 2026-04-20 — Placeholder created via consult-issue create-flow.
- 2026-04-20 — Initial independent implementation position written against `implementation/plan.md` plus inherited `planning/plan.md` context. Proposed a Stage 0 pre-work micro-stage to produce durable artifacts for the Subroutine Contract placement audit, hook rule-order clarification, 18th-skill identification, subroutine ID path conventions, selftest validation surface, and `dev-build-astro` contract variant. Recommended multi-PR packaging (Stage 0+1, Stage 2, Stage 3+4). Surfaced 7 implementation risks not individually enumerated in the execution brief, with explicit mitigations.
- 2026-04-20 — Implementation rebuttal addendum written after reading Codex's independent position (not its pending rebuttal). Adopted Codex's `hooks:verify`-style `package.json` wiring for the default-load and mojibake presence scans. Adopted Codex's "pre-flight within the pass" framing; renamed my Stage 0 items to Stage 1 pre-flight deliverables. Disambiguated the `dev-build-astro` handling: normal for Workstream B library migration, distinct for Workstream D Subroutine Contract variant. Verified hook rule-order from `enforcement/engine.ts:23-45` as `library-injection` (22) → `context-embed` (24) → `spawn-gate` (40). Surfaced that my grep-based 18-skill reconciliation is inconclusive; reframed the Stage 1 pre-flight as "audit the full set" rather than "find the 18th name." Held ground on five execution-time items Codex's position was silent on.
- 2026-04-20 — Implementation rebuttal-of-rebuttal written (deeper-debate round at user request). Noted convergence signal; both sides independently arrived at: real default-load artifact, durable Subroutine Contract audit, pre-flight within the pass (not Stage 0). Three concessions to Codex: `subroutineFileExists` uses the existing canonical resolver (no speculative per-skill lookup table); drop `console.warn` deprecation warning (scope discipline); 18-skill reconciliation attempted during synthesis with Stage 1 pre-flight only for residuals. One correction to my own rebuttal: full Schema/contract rule-priority band includes `manifest-enforcement: 23` between library-injection and context-embed. Held ground on three items Codex's rebuttal did not engage with: `_shared/common-boilerplate.md` inclusion verification, placeholder regex mitigation, multi-PR packaging recommendation. No open fork blocks synthesis.
