# Position

The prompt intake phase should be conservative: preserve the current master prompt, add a narrow anti-index variety clause, and move variable filling into a recorded runtime artifact. The source prompt is already doing much of the heavy lifting; the framework defect is that it is being run as one giant step instead of a controlled phase (`.claude/docs/framework-overview.md`).

# Recommended Direction

Use `.spec/shared/business/` as the first source for client variables, then web research as fallback. Record source provenance per variable so downstream research can tell which facts are canonical and which were externally inferred (`.claude/docs/architecture.md`).

The anti-index change should be a prompt constraint, not a new scoring engine. It should tell ChatGPT that indexes are allowed only when they are the strongest fit, and that other data-led story mechanics must be considered and scored.

# Risks

- Over-editing the prompt could break what already worked in the Good Gene run.
- Under-editing the prompt could keep producing crowded "index" concepts by default.
- Failing to record variable provenance will make later audits argue with unstated assumptions.

# Simpler Alternative

Only add one sentence to `.temp/pr-prompt.md` and keep the workflow otherwise unchanged. I do not recommend that as the framework solution because it leaves business context, browser state, and prompt provenance outside the blueprint.

# Checklist

- [ ] Keep `source-pr-prompt.md` as the exact current snapshot.
- [ ] Use shared business truth first.
- [ ] Use web fallback only when shared data is missing.
- [ ] Add anti-index variety without weakening data rigor.
- [ ] Halt on missing login or missing core business identity.

## Detailed Planning Notes

This phase should behave like a controlled setup room, not like the start of creative writing. It should establish the client, the prompt, the browser state, and the run evidence before ChatGPT is asked for campaign ideas. If any of those inputs are shaky, everything downstream looks fluent but becomes hard to trust.

The business context order matters. The framework's shared business folder should be the first source because it is intended to be project truth. Public web research is still necessary when shared context is incomplete, but it should be marked as fallback evidence. A final prompt should not blur "operator-provided business truth" and "inferred from website/search" into the same confidence level. That distinction will help the research QA phase later.

The prompt should be copied per run. The framework should record which exact prompt was used, including path, date, and ideally a stable digest or file size. This avoids the common failure where a master prompt changes and nobody can tell which version produced an old campaign. The issue-root copy is the current planning snapshot; the future runtime copy is the actual run evidence.

The anti-index adjustment should be narrow. The master prompt already contains a lot of principles, and a broad rewrite would be risky. The change should say that "index" is a valid story shape, not the default story shape. It should require varied mechanics such as trend, gap, access, affordability, risk, seasonality, comparison, forecast, and contrarian angles. It should also make crowding risk part of scoring. That solves the operator's real complaint without gutting the prompt.

Browser preflight belongs here because ChatGPT state is an input. The workflow should confirm login and Pro/Extended thinking availability before submitting the prompt. If login is missing, halt for the operator. The framework should never attempt to capture credentials or automate login.

This phase should produce artifacts even if it halts. A failed login check, missing business identity, or incomplete variable map should be written as a blocked preflight record. That gives the next operator or agent a clear place to resume instead of reconstructing the failure from chat memory.

## Rebuttal Addendum

Claude's position improves the host-codebase fit in three important ways, and those should be carried into synthesis. First, "runtime pack" is the wrong term for a per-run prompt copy; browser packs are reusable `.claude/browser-packs/<pack-id>/` recipes, while this issue needs a workspace run snapshot under `.spec/workspaces/seo/` (`.claude/docs/browser-packs.md`). Second, a future implementation should consume the existing `business_data_path` discovery lane instead of inventing a separate reader, while still recognizing that `.spec/shared/business/` is the canonical shared business root (`.claude/docs/architecture.md`). Third, Claude is right that the master prompt already exposes a sanctioned steering surface in `VARIABLES TO FILL IN`, especially `PREFERRED CAMPAIGN STYLE`, `CONSTRAINTS`, and `OPTIONAL EXAMPLES I DISLIKE`.

Those corrections do not negate my original planning stance; they make it safer. The issue should still produce a durable intake phase that snapshots the prompt, fills variables with provenance, confirms ChatGPT browser readiness, and prevents index-by-default drift before angle review. The difference is that the anti-index requirement should be expressed through the prompt's existing variable block first, not by editing Phase 7 scoring weights or mutating the master prompt body. The planning brief's current "penalize crowded generic story formats in the virality score" language is too close to modifying the prompt's internal scoring model and should be rewritten as variable-block steering plus downstream review criteria.

I would not make the bounded preamble purely hypothetical, though. The user asked for the workflow to adapt the prompt so it stops overproducing index articles, and the live prompt's Phase 5 still lists "The index" first while Phase 6 allows "index" as a likely output. A filled prompt artifact can therefore include a clearly delimited submission-time overlay when needed, provided it is not written back to `.temp/pr-prompt.md` or `source-pr-prompt.md` and provided it explicitly preserves the master prompt's calculation, citation, and data-rigor rules. That keeps the exact prompt as the base while giving the intake phase a real enforcement surface if the variable block alone is too soft.

The scoped HALT refinement is also worth adopting. The shared discovery guide says sparse business data should not halt by category, so the intake phase should only halt when core identity cannot be established from any accepted tier. Optional gaps should remain visible in the variable provenance ledger and in open assumptions for the next checkpoint, not block the run by default.

For synthesis, I recommend a merged path: use `business_data_path` and the existing discovery algorithm; snapshot `.temp/pr-prompt.md` when available with fallback to `source-pr-prompt.md`; call the output a run snapshot, not a runtime pack; steer anti-index variety through the variable block by default; allow a bounded submission-time preamble only as an explicit filled-prompt overlay; and keep browser work in read-only dry-run / canonical-op territory with logged-out state halting to the operator.

Additional response to Claude's rebuttal (2026-05-29): Claude's rebuttal is directionally right on the implementation hazards, but it narrows the overlay decision too far. I accept the correction that "scored" must never mean editing Phase 7 weights; the only safe interpretation is variable-block steering plus a downstream review criterion, with the per-run snapshot proving the prompt body stayed byte-identical. That keeps the source prompt immutable while letting the intake phase record crowding risk somewhere testable.

The remaining disagreement is whether the bounded preamble overlay should be only a contingency after a future dry run. I would make it an allowed filled-prompt surface from the start, with a written decision rule, because this issue exists precisely because the operator already observed index-by-default drift in the Good Gene Medical run. Waiting for another dry run to "prove" the variable block is too soft risks turning known operator evidence into a repeatable failure. The framework distinction still holds: browser packs are reusable recipes under `.claude/browser-packs/<pack-id>/`, while this overlay is just run evidence inside the workspace run artifact and adds no new runtime process (`.claude/docs/browser-packs.md`).

That does not mean the overlay should be default-on prose sprinkled into the master prompt. The synthesis should require this order: fill `PREFERRED CAMPAIGN STYLE`, `CONSTRAINTS`, and `OPTIONAL EXAMPLES I DISLIKE`; decide whether those filled variables already express the anti-index instruction strongly enough; if not, append one clearly delimited submission-time overlay to `filled-prompt.md` only. The source prompt, `.temp/pr-prompt.md`, and `source-pr-prompt.md` remain unchanged, and the overlay must explicitly preserve the prompt's calculation, citation, and data-rigor rules. This is still the lowest net complexity path because it uses the prompt's own variable surface first and adds only a run-local artifact when the variable surface cannot carry the operator's intent.

Claude's access-mechanism correction should also be adopted exactly: resolve through `business_data_path` and the existing structural-then-semantic discovery lane, while treating `.spec/shared/business/` as the canonical workspace-mode root rather than a hard-coded literal reader (`.claude/docs/architecture.md`). The scoped HALT should remain core-identity-only because the discovery lane proceeds without sparse optional categories. In short, Claude wins the guardrails; Codex keeps the enforcement escape hatch, but only as a non-mutating filled-prompt overlay with provenance and a diff check.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
- 2026-05-29: Wrote Codex rebuttal addendum against Claude's independent planning position, accepting the business discovery and browser-pack terminology corrections while preserving a bounded anti-index intake requirement.
- 2026-05-29: Added explicit Codex response to Claude's rebuttal, accepting the Phase 7 immutability and `business_data_path` guardrails while keeping a bounded run-local overlay as an allowed enforcement surface.
