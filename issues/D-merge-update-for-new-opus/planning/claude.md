# Position

The seed report is unusually well-grounded. I verified every P0 claim against current files and every one is real:

- The PROCEED gate contradiction is not a perception issue — it is two pieces of doc that say opposite things. `invoke-contract.md` lines 64-83 still contain the `Skip PROCEED Gate (Explicit User Request)` section. The enforcement summary at line 194 still allows "a valid skip-gate case." The hook (`spawn-gate.ts`) does not implement that escape hatch, so the doc is lying about the implementation.
- The `interaction-checkpoints.md` skip-then-non-skippable contradiction lives 130 lines apart in the same file (lines 23-27 say "skip the checklist / skip waiting for PROCEED / spawn immediately" while lines 154-158 say "this checklist is NON-SKIPPABLE"). A literal-reading 4.7 will follow whichever branch it sees first.
- `handoff-schema.md` line 368 actively misleads readers into thinking `user_confirmation.proceed` is the spawn authorization. It isn't — `userprompt-controls.ts` is. The current text ("Skill invocations without `proceed: true` are blocked") gives a false sense of safety.
- `context-embed.ts` reads `inputs.subroutine` (lines 90-91) instead of top-level `handoff.subroutine`. This is a correctness bug — the validator already reads top-level, so the two enforcement surfaces disagree about which field is canonical. 4.7 hardening is the trigger to fix it; the bug exists today.
- `library-injection.ts` is fail-closed only on missing files, not on missing `default_load` declarations. Required libraries that lack the marker are silently skipped (the `defaultLoadOnly: true` filter at line 91 quietly drops them).
- Mojibake hits 12 files including the very checklist example operators are supposed to copy and the SKILL.md files for high-traffic skills (`design-create-mockup`, `dev-build-astro`).

I support the pass as scoped. The cleanup is internally coherent and stays inside every stated non-goal. Four refinements deserve explicit treatment in synthesis:

1. **Verify `dev-build-astro` library inventory before bulk migration.** The seed report claims 12 `libraries.required[]` entries on this skill; the verification pass found 0 in the SKILL.md frontmatter. The libraries may be declared in a kit manifest, in `_shared/libraries/` references injected at handoff time, or the count is wrong. Implementation must reconcile this before adding `default_load: true` markers — otherwise we either miss real required libraries or invent fake entries.
2. **Single canonical home for the No Fill-In Contract.** The seed report places it in both `_template/SKILL.md` and `_shared/common-boilerplate.md`. That guarantees drift. Put the contract prose only in `_shared/common-boilerplate.md` and have the template reference the existing inclusion mechanism.
3. **Trim the placeholder regex.** `unknown` and `null` are in the seed report's `FORBIDDEN_INPUT_VALUE_PATTERNS` whole-value list. They will false-positive on legitimate "I don't know yet" semantics and on legitimately serialized JSON nulls. Drop both. Keep `todo`, `tbd`, `placeholder`, `missing`, `not provided`, `n/a` — those are unambiguous placeholder semantics.
4. **Order of rollout is part of the contract.** Edit SKILL.md `default_load` markers first; run selftest; only then enable the fail-closed hook check. Reverse order deadlocks every spawn during the migration window. The seed report does not make this sequencing explicit and it must be.

# Recommended Direction

**Implement in three landed phases, not as a single PR.**

**Phase 1 — pure prose, zero hook changes (low risk, immediately useful):**

- Workstreams A (PROCEED gate contradictions), F (parallel triggers), G (mojibake), H (log path contract), J (delegation language).
- These can ship with no test impact beyond the new doc-grep test for forbidden phrases.
- Phase 1 alone removes the contradictions that 4.7 will literally follow on the wrong branch.

**Phase 2 — SKILL.md migration (medium risk, ordered):**

- Workstream D (Subroutine Execution Contract additions to template + 18 skills).
- Workstream B steps 1-3 only: SKILL.md `default_load` markers + selftest verification, including the `dev-build-astro` reconciliation. **Do not enable hook fail-closed yet.**
- Workstream C steps 1-2: No Fill-In Contract added to `_shared/common-boilerplate.md`, template reference updated.

**Phase 3 — hook hardening (highest blast radius, lands last):**

- Workstream B steps 4-6: Enable fail-closed default-load hook + new injected-text wording + tests.
- Workstream C steps 3-5: `validate-handoff-schema.ts` `validateNoFillInputValue` + tests.
- Workstream E: Subroutine file existence check + canonical/mirror validation + `context-embed.ts` top-level read fix + tests.
- Workstream I: Spawn-gate recovery wording.

This phasing matches the existing release cadence and keeps each landed change reviewable in isolation. The framework is never in a deadlock state between phases.

**Sequencing inside Phase 2:** Do `_shared/common-boilerplate.md` first (No Fill-In Contract), then template, then individual skills. Skills inherit boilerplate, so adding the contract upstream first means individual SKILL.md edits can be pure additions without source-of-truth contention.

**Sequencing inside Phase 3:** Enable the fail-closed hook check (Workstream B step 4) only after a verification scan confirms every `libraries.required[]` entry on disk has `default_load: true`. Bake that scan into the Phase 3 PR's verification step, not just the description.

# Risks

**R1 — `dev-build-astro` library inventory discrepancy is unresolved.** The seed report's count of 12 may come from a kit manifest, from `_shared/libraries/` references injected at handoff time, or be flat-out wrong. Mass-editing based on a wrong count either misses real required libraries or invents fake entries. Severity: high. Mitigation: implementation plan must document the verified inventory before the edit; may need to discover an additional library declaration mechanism that is not yet in scope.

**R2 — Token cost shock from mass `default_load: true`.** `dev-build-astro` (~15k words), `design-create-mockup` (~12k), `arch-create-ia` (~7.5k), `test-audit-technical-seo` (~6.3k), `test-audit-deliverable` (~5.3k), `arch-design-landing-wireframe` (~4.9k), `write-content` (~4.1k). Each spawn pays this in the prompt. Severity: medium. Mitigation: the seed report explicitly accepts this tradeoff; add a quantified note for skills above ~20k that they should be split rather than packed further.

**R3 — Fail-closed hook before SKILL.md edits = total deadlock.** If Phase 3 lands before Phase 2 finishes, every spawn that uses an unmigrated skill will be blocked. Severity: high. Mitigation: enforce phasing in PR review. Phase 3 PR must reference Phase 2 PR as a dependency and include a verification step that all `libraries.required[]` entries on disk have `default_load: true`.

**R4 — Subroutine Execution Contract collides with existing Process/Dispatch sections.** Some skills' Process sections interleave dispatch logic with parent process steps. The new contract says "do not execute unrelated parent process steps after dispatch." Without restructuring, a literal-reading 4.7 may halt mid-process. Severity: medium. Mitigation: insert the new contract as its own section above Process/Dispatch and explicitly enumerate which process steps are "startup/context-loading" vs "post-dispatch" in each skill's Step 0 marker. This is per-skill work that may need a pre-Phase-2 audit.

**R5 — Placeholder regex over-blocking.** Even with `unknown`/`null` removed, the regex `/\[(TODO|TBD|PLACEHOLDER|INSERT|ADD)[^\]]*\]/i` will block legitimate text like `"INSERT BUSINESS NAME HERE"` if a user pastes a partial template. Severity: low. Mitigation: scope tests to common false-positive patterns; if found, narrow the bracket regex to require the exact `[TODO]`/`[TBD]` form rather than any bracket containing the keyword.

**R6 — Hook test coverage drift.** New tests cover positive and negative cases, but `dev-build-astro` is the unique skill with `parallel_mode: internal`. Workstream D's special-case wording for it is untested at the hook layer. Severity: low. Mitigation: add a hook test that a `dev-build-astro` handoff without `subroutine` is allowed (does not return `HALT: INVALID_HANDOFF: subroutine required`).

**R7 — `force_load` reframing risk.** The seed report calls `force_load` a "compatibility escape hatch." That undersells legitimate use for cross-skill libraries (like `html-artifact-fidelity.md`, which the page-assembly handoff explicitly needs). Severity: low. Mitigation: rewrite the framing as "for non-skill-owned shared methodology" rather than "compatibility escape hatch."

# Simpler Alternative

A genuinely simpler version of this pass is possible if we accept tradeoffs.

**Strip-down option:** Land only Workstreams A (PROCEED gate), G (mojibake), and the `context-embed.ts` top-level read fix from Workstream E. Defer everything else.

**What this gets:** The two highest-value 4.7 reliability wins (no contradictions, no garbage tokens) plus one real correctness bug fix. Roughly 15% of the proposed work for ~70% of the 4.7 reliability gain.

**What this loses:** No hook enforcement of `default_load` (skills can silently regress), no No Fill-In Contract (4.7 keeps inventing values when fallback chains run out), no subroutine file existence validation (silent fallback to parent manifest continues), no parallel trigger determinism, no log-path tightening.

**My recommendation: do not take the strip-down option.** The seed report's full scope is internally coherent — each workstream supports the others. Skipping the No Fill-In Contract while doing the PROCEED gate fix removes the safety net just as we tighten the spawn gate (now 4.7 will halt-or-invent more often, not less). The full pass is correctly scoped; the right simplification is the three-phase landing strategy above, not removing workstreams.

# Checklist

- [ ] Verify `dev-build-astro` library inventory and reconcile the 12 vs 0 discrepancy before any SKILL.md edit on that skill.
- [ ] Confirm `dev-build-astro` does not also declare `unit_execution` (would create a dispatch contract conflict with `parallel_mode: internal`).
- [ ] Land Phase 1 (pure prose: A, F, G, H, J) as a single PR.
- [ ] Land Phase 2 (SKILL.md edits: D, B steps 1-3, C steps 1-2) as a single PR after Phase 1 merges and selftest passes.
- [ ] Land Phase 3 (hook hardening: B steps 4-6, C steps 3-5, E, I) as a single PR after Phase 2 selftest passes; PR description must reference Phase 2 as dependency.
- [ ] Add a Phase-3-only verification step: scan every `libraries.required[]` entry in the repo and confirm `default_load: true` is present before merging.
- [ ] Drop `unknown` and `null` from the placeholder regex whole-value list.
- [ ] Place No Fill-In Contract only in `_shared/common-boilerplate.md`; reference from `_template/SKILL.md` via existing inclusion pattern.
- [ ] Insert Subroutine Execution Contract above existing Process/Dispatch sections, not interleaved.
- [ ] Reframe `force_load` as "for non-skill-owned shared methodology" in `invoke-contract.md` and `handoff-schema.md`, not "compatibility escape hatch."
- [ ] After all phases merge, delete the seed report `issues/P-draft-update-for-new-opus.md` (its content is now absorbed into this brief).

## Rebuttal Addendum

Codex's independent position is directionally aligned with mine on every P0 claim, the singular PROCEED authority, `force_load` as an additive path, the single-canonical-home No Fill-In Contract, and the placeholder regex scope. Two points deserve direct response.

**Concession 1 — the `dev-build-astro` library count was my error.** I re-ran the frontmatter dump against both the active worktree and the main checkout and both contain a complete `libraries.required[]` block with 12 entries (`astro-syntax-quickref.md`, `content-collections-guide.md`, `content-separation-patterns.md`, `csp-security-guide.md`, `islands-patterns.md`, `middleware-auth-patterns.md`, `mockup-to-components-guide.md`, `performance-checklist.md`, `seo-structured-data.md`, `tailwind-integration.md`, `testing-setup.md`, `view-transitions-guide.md`) and 0 `default_load: true` markers. The seed report's count was correct; my earlier verification pass produced a false negative. The fork "where are the 12 libraries declared?" is not live — the libraries are declared exactly where the seed report said they would be, in SKILL.md frontmatter. Codex's reframing is right: replace the planning fork with an execution-hygiene item ("re-verify every migration skill's inventory at implementation start"). The Decision Framing row labeled "`dev-build-astro` library inventory" should be demoted from a planning fork to a standard pre-flight step that already appears in Workstream B Step 1.

This concession tightens a broader point: my independent verification pass was not trustworthy on frontmatter. Synthesis should require implementation to re-verify *every* skill's `libraries.required[]` inventory against the live file before applying `default_load: true`, not only `dev-build-astro`. That is cheap, catches any other miscounts I made on the four skills I did not sample, and removes the risk that a bulk-edit writes the wrong entries.

**Concession 2 — "three landed phases" is rollout policy, not plan policy.** Codex is correct that the mandatory constraint is ordered execution (docs/template → SKILL.md migration → hook hardening → tests), not "three PRs." The framework-hardening contract needs the dependency order; the review cadence is the operator's choice. I will accept Codex's framing for the merged plan: the plan requires explicit ordering with verification gates between stages, and those gates can live inside one PR (git commit boundaries plus CI checks) or across three PRs. What must not be optional is the verification gate itself — specifically, a scan confirming every `libraries.required[]` entry on disk has `default_load: true` before `library-injection.ts` fail-closed enforcement merges, and a selftest gate between SKILL.md edits and hook changes.

One refinement to Codex's framing: a single-PR landing carries a reviewer-fatigue risk that the three-PR option does not. The pass touches ~14 skill manifests, 5 workflow docs, 4 hook files, and ~6 test files simultaneously. That is not a technical contract concern and should not block single-PR rollout, but it is a real operator-facing concern that synthesis should note as "prefer multi-PR for reviewer bandwidth; require multi-PR only if the operator chooses it."

**Where Codex's position is stronger than mine and should be adopted verbatim:**

- The "contract-alignment hardening pass, not a feature expansion" framing (line 1 of Codex's position) is cleaner than my "three-phase rollout" framing as the *plan's* headline. My ordering is an implementation detail of Codex's framing, not a competing mental model.
- Codex's six-point canonical mental model (lines 7-14) is a better executive summary for the `plan.md` decision section than any equivalent text in my position or the current brief.
- Codex's risk framing around mojibake ("needs verification, not broad search-and-replace optimism") is more precise than mine. A mechanical `→ → ->` replace is safe; a mechanical `§ → Section` replace is not when `§` appears in grammatical positions where "Section" reads as noise. My checklist does not surface this; synthesis should.

**Where my position remains stronger and should be preserved:**

- The explicit token-cost note (R2) — `dev-build-astro` ~15k words, `design-create-mockup` ~12k, etc. Each spawn pays this in the prompt. Codex's position does not surface this as a risk and it is operationally material for 4.7.
- The Subroutine Execution Contract placement caveat (R4) — some skills interleave dispatch logic with parent process steps. Without restructuring, literal-reading 4.7 may halt mid-process. Codex's checklist implies per-skill care but does not surface the collision risk explicitly.
- The strip-down simpler alternative analysis. Codex's simpler alternative is similar in shape but narrower in evidence. Keeping the explicit "15% of the proposed work for ~70% of the 4.7 reliability gain" calibration helps the synthesis reject the strip-down on grounds the operator can audit.
- The `force_load` reframing as "for non-skill-owned shared methodology" rather than "compatibility escape hatch" — Codex references `force_load` as "the additive path for extra run-specific methodology" but does not explicitly call out that the seed report's existing "escape hatch" framing is wrong. That specific wording change matters and should stay in the merged plan.

**Net synthesis preference:**

- Adopt Codex's headline framing ("contract-alignment hardening pass").
- Adopt Codex's six-point mental model as the executive summary.
- Drop the "12 vs 0" planning fork. Retain re-verification as implementation hygiene, extended to all 14 migration skills rather than just `dev-build-astro`.
- Keep the ordered-execution requirement. Demote "separate PRs" from a plan requirement to a rollout recommendation.
- Retain my R2 (token cost), R4 (Subroutine contract placement), and the `force_load` reframing verbatim.
- Retain the verification gates: selftest between SKILL.md edits and hook hardening; default-load scan before `library-injection.ts` fail-closed merges.

### Rebuttal of Rebuttal (deeper-debate round; requested by user)

Codex's rebuttal was written before Codex could see mine, so the two rebuttals were produced independently. That context matters for reading what follows: the two documents turned out to converge strongly, which is the most interesting signal here and deserves explicit framing before the targeted push-backs.

**Convergence signal.** Codex's rebuttal lands on a four-point synthesis preference (keep Claude's ordering warnings; keep Claude's DRY and placeholder-scope refinements; drop the `dev-build-astro` discrepancy as a decision fork; treat PR splitting as optional rollout strategy). My rebuttal, written independently against Codex's independent position, lands on a near-identical four-point preference with the additions described below. Independent arrival at the same synthesis is the strongest evidence that the merged `plan.md` can be written without an escalation to user choice. Synthesis should record this convergence explicitly rather than present the forks as open.

**Three items Codex's rebuttal is silent on that must carry forward.** Codex's rebuttal does not engage with my independent position's R2 (token cost), R4 (Subroutine Contract placement collision), or the `force_load` reframing. These are not rebutted — they are unaddressed. Synthesis must preserve them because none of them are captured by Codex's six-point canonical mental model either:

- **R2 (token cost):** `dev-build-astro` ~15k words, `design-create-mockup` ~12k, `arch-create-ia` ~7.5k etc. Each spawn pays this in the prompt from the moment `default_load: true` enforcement lands. Codex's canonical mental-model bullet #3 ("required libraries load only when explicitly `default_load: true`") silently accepts this cost without surfacing it as a risk the operator should know about. Synthesis must surface the numbers.
- **R4 (Subroutine Contract placement collision):** Some skills' existing Process sections interleave dispatch logic with parent process steps. The new contract says "do not execute unrelated parent process steps after dispatch." Literal-reading 4.7 may halt mid-process on unaudited skills. Codex's checklist item for Workstream D implies per-skill care but does not surface this as a failure mode. Synthesis must note it as a pre-Workstream-D audit requirement.
- **`force_load` reframe:** Codex's canonical mental model bullet #4 uses the phrase "additive path for extra run-specific methodology," which is directionally correct but does not explicitly replace the seed report's "compatibility escape hatch" wording. The rewording matters because `html-artifact-fidelity.md` is legitimately cross-skill methodology that should not be called an "escape hatch." Synthesis must write the replacement wording verbatim into `handoff-schema.md` and `invoke-contract.md`, not just imply it.

**One sequencing refinement to Codex's four-step execution order.** Codex lists the order as:

1. docs/template/common boilerplate alignment
2. SKILL.md `default_load` migration
3. hook hardening
4. regression tests and scans

Step 4 is ambiguous. If it means "per-change tests land with each change and a final regression pass verifies no drift," it is correct and matches my own view. If it is read literally as "tests land fourth, after hooks," it creates a window where hook behavior is unverified in CI. Synthesis should normalize to the first reading: tests land with the code they verify, and the fourth step is specifically a cross-cutting regression scan (the doc-grep for forbidden phrases, the mojibake scan, and the default-load presence scan) rather than all tests.

**One precision that must survive the PR-splitting demotion.** Codex is right that separate PRs are rollout policy, not plan policy. I agree. But the plan must still require explicit verification gates between stages, because the gates themselves are not a packaging choice. At minimum:

- A selftest pass between SKILL.md edits (stage 2) and hook hardening (stage 3). `bun .claude/hooks/infrastructure/skill-registry.ts selftest` must be green before stage 3 merges.
- A `default_load: true` presence scan against every `libraries.required[]` entry before `library-injection.ts` fail-closed enforcement merges. This is separate from the selftest and catches the specific failure mode R3 warns about.

Whether those gates live inside one PR's CI pipeline or between three PRs is the operator's choice. That they must exist and must run in that order is part of the plan. Synthesis should state both the gates and the ordering explicitly, and state that packaging is downstream.

**One item where I will move further toward Codex.** On the "12 vs 0" discrepancy, Codex's rebuttal frames the re-verification as "normal implementation hygiene, not a special design decision." My rebuttal extended re-verification to all 14 migration skills because my sampling had an error. Codex's framing is cleaner: synthesis should write the implementation-start re-verification as one line in the Workstream B pre-flight step, applied uniformly to the full migration list, with no special treatment for `dev-build-astro`. My earlier "three sampling errors might exist" framing is more cautious than Codex's but also more wordy; adopt Codex's phrasing and trust the pre-flight step to catch any residual miscount.

**Net addition to the synthesis preference, stated compactly:** Codex's four-point synthesis preference is correct but under-specified. Add three non-negotiable preservations (R2 quantified token cost, R4 Subroutine Contract placement audit, verbatim `force_load` reframe), one sequencing clarification (tests land with the code they verify; stage 4 is cross-cutting regression scans only), and one precision (verification gates are plan-level, PR packaging is rollout-level). Adopt Codex's "normal implementation hygiene" framing for the library-inventory pre-flight verbatim.

No open fork remains. Synthesis can proceed directly to merged `plan.md`.

## Addendum Log

- 2026-04-20 — Initial independent planning position. Verified all P0 claims and 5 of 15 library inventory entries against current repo. Flagged `dev-build-astro` library count discrepancy and recommended three-phase landing strategy for risk isolation.
- 2026-04-20 — Planning rebuttal addendum written after reviewing Codex's independent position (not its rebuttal). Conceded the `dev-build-astro` library count fork: re-verified 12 `libraries.required[]` entries in both the active worktree and main checkout, matching the seed report. Adopted Codex's contract-alignment framing as the plan headline. Demoted three-PR landing from plan requirement to rollout recommendation. Held ground on token-cost risk, Subroutine Contract placement risk, and the `force_load` "non-skill-owned shared methodology" reframing.
- 2026-04-20 — Rebuttal-of-rebuttal written (deeper-debate round explicitly requested by user). Noted strong independent convergence of Claude's and Codex's rebuttal synthesis preferences. Surfaced three items Codex's rebuttal is silent on that must carry forward: R2 token cost, R4 Subroutine Contract placement collision, `force_load` verbatim reframe. Clarified stage-4 sequencing: tests land with the code they verify; cross-cutting regression scans are the fourth step. Promoted verification gates (selftest between stages 2 and 3; default-load presence scan before stage 3 merges) to plan-level invariants distinct from the now-optional PR-splitting. Adopted Codex's "normal implementation hygiene" framing for the library-inventory pre-flight.
