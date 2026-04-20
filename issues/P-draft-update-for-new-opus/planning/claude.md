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

Pending Codex independent position. Rebuttal will be written after Codex writes `codex.md` and target Codex's independent position only, not its own future rebuttal addendum.

## Addendum Log

- 2026-04-20 — Initial independent planning position. Verified all P0 claims and 5 of 15 library inventory entries against current repo. Flagged `dev-build-astro` library count discrepancy and recommended three-phase landing strategy for risk isolation.
