# Position

This issue is worth doing, and it should be treated as a contract-alignment hardening pass rather than a feature expansion. The real problem is not "Claude Opus needs special handling"; it is that the framework currently has multiple sources of truth that disagree about the same spawn flow. In the current repo state, the contradictions described in the planning brief are real: `invoke-contract.md` still contains a skip-PROCEED path, `interaction-checkpoints.md` still says resolved inputs can skip waiting for PROCEED while later requiring explicit confirmation, `handoff-schema.md` still frames `user_confirmation.proceed` as required before invoke, `context-embed.ts` still reads `inputs.subroutine` instead of treating top-level `handoff.subroutine` as canonical, and `parallel.md` still uses loose "could benefit" language.

The planning brief is directionally strong, but one judgment item is stale in this worktree: `dev-build-astro/SKILL.md` does not have a "0 required libraries" problem here. The live file currently contains 12 `libraries.required[]` entries and 0 `default_load: true` flags. That means the planning fork is not "where are the libraries declared?"; it is "record the verified library inventory and migrate it safely before enabling fail-closed enforcement." I would not carry the inventory discrepancy forward as an open planning decision unless the main checkout still differs and that drift is confirmed.

My judgment is that the framework should converge on one canonical mental model:

1. User authority to spawn comes only from the explicit PROCEED family tokens.
2. `user_confirmation.proceed` is evidence recorded in handoff JSON, not a separate authorization channel.
3. Required libraries load from skill frontmatter when and only when they are explicitly marked `default_load: true`.
4. `libraries.force_load` remains the additive path for extra run-specific methodology.
5. Targeting a subroutine still runs parent-skill startup semantics first.
6. Skills must write logs to `handoff.outputs.log_path` exactly, with examples treated as non-authoritative.

That is the smallest coherent fix. It repairs the split-brain without inventing new phases, new control tokens, or new orchestration concepts.

# Recommended Direction

Keep the implementation narrow, but sequence it aggressively and explicitly.

First, fix the contract text and shared skill boilerplate so the docs, template, and common boilerplate agree on the control plane. That includes the PROCEED authority language, the No Fill-In Contract in one canonical shared location, the subroutine execution contract in the template, the deterministic parallel trigger wording, and the exact-log-path wording.

Second, migrate the affected skill manifests before any fail-closed hook change ships. In this repo state, `dev-build-astro` should be treated as part of that normal migration set, not as a special unresolved discovery item. The implementation plan should simply capture its verified 12-library inventory and add `default_load: true` to those entries with the same rules as the other skills.

Third, harden hooks and validators after the skill docs/manifests are in place. That means:
- `library-injection.ts` should fail closed when a required library is missing `default_load: true`, but only after the migration is complete.
- `context-embed.ts` should read top-level `handoff.subroutine` first and keep `inputs.subroutine` as a backward-compatibility mirror.
- `validate-handoff-schema.ts` should add subroutine file-existence checks, canonical-vs-mirror mismatch checks, and a no-fill placeholder validator that blocks obvious placeholders without blocking legitimate values like `unknown` or serialized `null`.

Fourth, lock the contract with tests and doc-grep scans in the same implementation pass so the framework cannot drift back.

I do not think this needs a new orchestration abstraction or a second loading mechanism. I also do not think the rollout must be split into separate PRs to be correct. The dependency order is mandatory; separate PRs are optional. A single implementation issue is fine if its execution plan preserves the order: docs/template -> skill manifest migration -> hook hardening -> regression tests.

# Risks

- The highest migration risk is ordering. If fail-closed `default_load` enforcement lands before the SKILL.md updates, normal spawns will start blocking for reasons that are technically correct but operationally self-inflicted.
- The highest validation risk is placeholder overreach. A whole-value blocker is appropriate for obvious placeholders like `TBD`, `TODO`, `placeholder`, `missing`, `not provided`, and `lorem ipsum`, but it should not criminalize legitimate literal values such as `unknown`, product names containing "Unknown", or intentional JSON-serialized `null`.
- The highest documentation risk is dual-source prose. If the No Fill-In Contract is written in both `_template/SKILL.md` and `_shared/common-boilerplate.md`, they will drift.
- The highest scope-creep risk is "fixing" related heuristics that were not asked for, especially promoting the existing invented/missing posttool heuristic into a blocker. That would be a separate behavior change, not hardening of the current contract.
- Mojibake cleanup needs verification, not broad search-and-replace optimism. Some replacements are obvious ASCII normalization; others can accidentally change meaning if applied mechanically.

# Simpler Alternative

A smaller patch would be: remove the skip-PROCEED prose, fix `context-embed.ts` to honor top-level `handoff.subroutine`, and update the shared boilerplate/template language without adding fail-closed library enforcement or placeholder validation.

I do not recommend that path. It would reduce the most visible contradictions, but it would still leave runtime enforcement weaker than the docs and still allow malformed handoffs to pass deeper into execution. The issue exists because the framework currently relies on humans and models to reconcile contradictions mentally. The fix should move the measurable parts into deterministic docs plus deterministic hooks.

# Checklist

Planning contract for implementation:

- [ ] Remove the stale `dev-build-astro` inventory discrepancy from implementation planning unless the main checkout is verified to differ from this worktree.
- [ ] Keep the scope anchored to contract alignment only: no new phase type, no new user token, no new orchestration concept, no second library-loading mechanism.
- [ ] Rewrite workflow docs so PROCEED authority is singular and explicit across `invoke-contract.md`, `interaction-checkpoints.md`, and `handoff-schema.md`.
- [ ] Normalize `parallel.md` and `orchestrator.md` to deterministic trigger wording rather than advisory "could benefit" phrasing.
- [ ] Add the No Fill-In Contract in one canonical shared location and have the template point to that source instead of duplicating prose.
- [ ] Add the Subroutine Execution Contract to the template and align the listed skills so targeted subroutine runs still include parent-skill startup semantics.
- [ ] Update affected SKILL.md manifests so every required library that should auto-load declares `default_load: true`, including the verified `dev-build-astro` inventory.
- [ ] Only after the manifest migration, add fail-closed enforcement in `library-injection.ts` and update injected wording from "MUST be applied" to "already loaded in this fork" semantics.
- [ ] Harden `validate-handoff-schema.ts` with subroutine file-existence checks, canonical-vs-mirror validation, and placeholder-value blocking with an intentionally narrow allowlist/denylist boundary.
- [ ] Fix `context-embed.ts` to prefer `handoff.subroutine` and treat `inputs.subroutine` as compatibility-only.
- [ ] Standardize log instructions so skills write exactly to `handoff.outputs.log_path` and any conventional path examples are clearly labeled non-authoritative.
- [ ] Add tests and grep-style guards for the doc phrases, placeholder blocking, default-load enforcement, top-level subroutine recognition, and mojibake regression.

## Rebuttal Addendum

Claude's position usefully sharpens the rollout-order risk, and I agree with most of its substance. The strongest points to carry forward into synthesis are:

- The core diagnosis is correct: the PROCEED contradiction, `interaction-checkpoints.md` contradiction, misleading `user_confirmation.proceed` wording, top-level-vs-mirror subroutine mismatch, silent `default_load` skipping, and mojibake are all real and worth fixing in one coherent planning pass.
- The No Fill-In Contract should live in one canonical shared location, not be duplicated across `_template/SKILL.md` and `_shared/common-boilerplate.md`.
- The placeholder guard should not block legitimate values like `unknown` or serialized `null`.
- Rollout order must be explicit: manifest and doc changes must precede fail-closed enforcement.

My main disagreement is with Claude's continued treatment of `dev-build-astro` library inventory as an unresolved planning fork. I re-checked the live file in both the active worktree and the main checkout, and both currently show 12 `libraries.required[]` entries in `.claude/skills/dev-build-astro/SKILL.md`. This means the "12 vs 0" discrepancy is not a live repo fact in either canonical location I can inspect now. It may have been true during an earlier verification pass, or it may have come from an encoding/read bug, but it should not remain as a standing planning blocker unless someone can point to a third authoritative surface that still disagrees. The right synthesis outcome is to replace that fork with a simpler execution note: re-verify the inventory at implementation start, then migrate the verified entries. That is normal implementation hygiene, not a special design decision.

My second disagreement is with elevating "three landed phases, not a single PR" into a planning requirement. The sequencing dependency is real; the separate-PR requirement is not. The user asked for a framework hardening pass, not a release-management policy. What the plan should require is ordered execution:

1. docs/template/common boilerplate alignment
2. SKILL.md `default_load` migration
3. hook hardening
4. regression tests and scans

That can be landed as one implementation issue or multiple PRs as long as the execution order is preserved and verification gates are explicit. I do agree with Claude that Phase-3-style enforcement must not merge before the migration is complete.

Claude's low-severity caution about `dev-build-astro` dispatch contract collision also lands more as a verification note than a current fork. I checked the skill in both the active worktree and the main checkout and found `parallel_mode: internal` with no `unit_execution` declaration present. That means the current plan should keep the verification item, but it does not need to frame this as an already-open contract conflict.

So my synthesis preference remains:

- keep Claude's ordering warnings
- keep Claude's DRY and placeholder-scope refinements
- remove the stale `dev-build-astro` discrepancy as a decision fork
- treat PR splitting as optional rollout strategy, not required plan policy

**User-requested second-round response:** Claude's rebuttal resolves the two biggest live disagreements, so there is not much real conflict left to defend. I accept Claude's two concessions in full:

- the `dev-build-astro` "12 vs 0" discrepancy should be removed from Decision Framing and Findings, because both the active worktree and the main checkout now show the same 12-entry `libraries.required[]` block in SKILL.md frontmatter
- "three landed phases" should be treated as rollout guidance rather than as a planning requirement, with the actual hard requirement being explicit execution order plus verification gates between stages

The remaining useful synthesis work is not another argument loop; it is selecting what survives into the merged brief.

What I want preserved from Claude's rebuttal:

- the token-cost risk should stay visible in synthesis as an operational tradeoff, even if it does not change the decision
- the Subroutine Execution Contract placement caveat should stay visible, because some skills may need more careful wording than a blind template transplant
- the `force_load` phrasing should be tightened specifically toward "non-skill-owned shared methodology" so the merged brief does not accidentally frame legitimate usage as an exception path
- the verification gates should be explicit and testable: selftest after SKILL.md migration, and a repo-wide scan confirming every migrated `libraries.required[]` entry has `default_load: true` before fail-closed enforcement lands

My only remaining pushback is on how far to generalize the earlier verification miss. Claude is right to lower confidence in the earlier spot-check, but I would phrase the merged plan as "re-verify every migration skill inventory before editing" rather than as a broader distrust statement about frontmatter verification in general. That keeps the implementation brief concrete and avoids turning one bad read into a meta-process problem.

At this point the disagreement space is narrow enough that synthesis should proceed. The planning brief still contains stale text about the `dev-build-astro` fork and overstates PR phasing as a decision item, so the next synthesis pass should rewrite those sections rather than preserving them as active forks.

## Addendum Log

- 2026-04-20 - Initial independent planning position written from `planning/plan.md` plus live repo context. Verified current contradictions still exist in workflow docs and hooks. Verified `.claude/skills/dev-build-astro/SKILL.md` currently contains 12 `libraries.required[]` entries and 0 `default_load: true` flags in this worktree, so the planning brief's "0 vs 12" discrepancy is stale here unless the main checkout differs.
- 2026-04-20 - Planning rebuttal addendum written after reviewing Claude's independent position. Re-verified `.claude/skills/dev-build-astro/SKILL.md` in both the active worktree and the main checkout: both currently contain 12 `libraries.required[]` entries, so the earlier "12 vs 0" fork does not appear to be live repo state now. Also re-verified `parallel_mode: internal` with no `unit_execution` declaration present for that skill in both locations.
- 2026-04-20 - User-requested rebuttal-of-rebuttal appended after reviewing Claude's rebuttal addendum. Accepted Claude's concessions on the resolved `dev-build-astro` inventory fork and on demoting multi-PR rollout from plan policy to rollout guidance. Held onto token-cost visibility, Subroutine Execution Contract placement risk, `force_load` wording, and explicit verification gates as synthesis must-keep items.
