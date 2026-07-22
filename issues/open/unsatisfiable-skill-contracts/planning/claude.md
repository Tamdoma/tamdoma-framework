# Position

The brief is correct that all three defects are real and independently confirmed, but the defect model in the brief is flat — it treats the three as peers. They are not. Defect 3 (fixture/validator) is upstream of defect 2 (log-write refusal) in the live enforcement chain, and recognizing that ordering changes both the repair sequence and how much gate surgery defect 2 actually needs.

The chain: a handoff that fails `validate-handoff-schema.ts` never dispatches, and the declared-output window — which is built at validated Task dispatch and already includes `outputs.log_path` among its exact admitted paths — never opens (`buildDeclaredOutputAuthority` collects `handoff.outputs.log_path` into `exactPaths`, `.claude/hooks/pretool/declared-output-window.ts:53`; the window is opened from the Task adapter, `.claude/hooks/pretool/pretool-task.ts:56-57`). When the window is open, a write to the declared log path is admitted even though the base lane rule would block it (`matchDeclaredOutputWindow` override inside the blocked-classification branch, `.claude/hooks/validation/validate-orchestrator-work.ts:329`). So for handoff-declared log paths, the framework already has a lawful admission mechanism that is indifferent to the skill's declared output type — it is starved by defect 3, not missing.

What remains genuinely broken for defect 2 is the base lane rule: the canonical `logs/<category>/<skill>/` lane admits a write only when the exact-name registry lookup returns `outputType === 'log'` (`decideSkillOutputPath`, `.claude/hooks/validation/validate-orchestrator-work.ts:241`), and `output-type` is a closed two-value frontmatter field parsed as `artifact | log` (`parseSkillOutputType`, `.claude/hooks/infrastructure/skill-registry.ts:133-135`). The connector declares `output-type: artifact` (`.claude/skills/dev-lens-connector/SKILL.md` frontmatter), so any log write outside an open window is refused.

Defect 1 needs no design at all — both contracts agree once read together (`admin-activate-partner/SKILL.md:85` defines the stored `name` as the partner `id`; `connectors/doctor.md:51` compares against the returned partner `name`), and the operator constraints already lock the fix at the consumer.

# Recommended Direction

Ordered by dependency, honoring all four operator-locked postures:

1. **Defect 1 (field agreement) — mechanical, first.** Rewrite `connectors/doctor.md` Step 3 to compare the partner YAML `name` against the returned record's `id`, and name the comparison field (`id`) explicitly in both skills' prose. Update the doctor fixtures in `scripts/verify-connector-fixtures.ts`, which the doctor gate names as its executable owner (`.claude/skills/dev-lens-connector/subroutines/connectors/doctor.md:31`).

2. **Defect 3 (read-only handoff shape) — before defect 2, because it unblocks the window.** Implement the locked log-only handoff shape by reusing the existing skill-manifest machinery rather than adding a parallel declaration surface: `SkillContract` already carries a `produces: ProducesEntry[]` manifest with per-output path patterns (`.claude/hooks/types/contracts.ts:41-56`), and the handoff validator already loads skill frontmatter manifests for required-input enforcement (`.claude/hooks/validation/validate-handoff-schema.ts:7-8`). The natural shape: the validator relaxes the unconditional deliverable requirement (`.claude/hooks/validation/validate-handoff-schema.ts:1150-1156`) only when every subroutine target in the handoff is declared log-only by the owning skill's manifest. Whether the declaration rides on `produces`, on the existing `inputs.variants` per-target blocks (`.claude/skills/dev-lens-connector/SKILL.md` frontmatter), or on a small per-subroutine field is an implementation-planning fork — but it must extend one of those existing frontmatter surfaces, not invent a new registry.

3. **Defect 2 (universal log lane) — smallest sufficient gate change.** Amend `decideSkillOutputPath` so canonical-log-lane admission requires the exact skill-name and category match but no longer requires `outputType === 'log'` — any registered skill may write into its own `logs/<category>/<skill>/` lane (`.claude/hooks/validation/validate-orchestrator-work.ts:237-244`). This is a one-condition change that preserves every other blocked classification (deliverables/, qa/, browser-automation/ remain Task-subagent-only, `.claude/hooks/validation/validate-orchestrator-work.ts:217-233`) and leaves the declared-output window untouched. The lane's structural requirements (path names a real registered skill, category matches) continue to do the real work.

4. **Closure checks (warn-first) — as fixture-runner-style verify scripts.** The three checks should follow the codebase's established deterministic-verification pattern: standalone `test/run-fixtures.ts`-style runners wired into `framework:verify` (the pattern used by `admin-fetchmerge/test/run-fixtures.ts` and `admin-pre-update-check/test/run-fixtures.ts` per their reference-index rows, `.claude/docs/reference-index.md`). Blocking for the `dev-lens-connector`/`admin-activate-partner` path, warning elsewhere, per the locked rollout. Check shapes:
   - output-type/write-lane closure: for every registered skill, simulate `decideSkillOutputPath` against the skill's own canonical log path and any `produces` path patterns; fail on refusal.
   - fixture/validator closure: run every `fixtures/handoffs/*.json` under each skill through the real `validate-handoff-schema.ts` validator; expected-invalid fixtures (the `invalid-*` naming convention already in use, `.claude/skills/dev-lens-connector/fixtures/handoffs/`) must fail and all others must pass.
   - producer/consumer field agreement: this one resists full automation (the contracts are prose); make the check verify the specific machine-checkable pairing (partner YAML schema field vs the field named in the doctor's comparison line) and accept that the general class is caught by convention, not parser. Do not overbuild a prose-NLP checker.

5. **Fleet sweep — run checks 4a/4b against all skills inside this issue**, fix surfaced instances, and escalate any fix that opens a real design fork, per the locked bounding rule.

# Risks

- **Widened orchestrator write surface (defect 2).** Dropping the `outputType === 'log'` condition means the orchestrator-side Write path can reach any skill's log lane, not just log-typed skills'. The existing code comments that the check "grants structural contract authority only; hook input carries no caller identity" (`.claude/hooks/validation/validate-orchestrator-work.ts:240`), so this was never an identity gate — but the sweep of `test-declared-output-window.ts` and the orchestrator-write tests must prove no fixture depended on artifact-typed skills being log-lane-blocked.
- **Read-only declaration drift (defect 3).** If the read-only marker lives apart from the subroutine files themselves, a future write-performing subroutine could keep a stale log-only declaration and dodge the deliverable requirement. The closure check 4b partially covers this; implementation planning should also require the declaration to sit adjacent to the per-target variant blocks it describes.
- **Sweep size unknown.** The fleet sweep may surface artifact-typed skills whose fixtures fail check 4b for reasons unrelated to the three classes (pre-existing schema drift). The escalation rule in the brief covers design forks, but the issue should also predeclare that out-of-class failures are recorded, not absorbed.
- **Window/TTL interplay.** My reading says the declared-output window admits `log_path` writes once dispatch succeeds; if the connector's subagent (not the orchestrator) performs the log write, the base-lane change may be the only live path. The planning synthesis should not assume which writer performs the log write — the implementation plan must verify both writer paths against `test-declared-output-window.ts` fixtures.

# Simpler Alternative

Fix defect 1's prose, fix defect 3's validator recognition, and change nothing in `decideSkillOutputPath` — betting that once handoffs validate and dispatch, the declared-output window admits every log write the connector needs. This is genuinely smaller (zero gate surgery) but it makes log-write lawfulness contingent on an open window (TTL, closure, recovery semantics), leaves the base lane contradiction in place for any log write outside a window, and quietly fails the operator's locked universal-log-lane posture. Rejected: the locked posture names the base gate, and the window was designed as a scoped override, not the primary lane.

# Checklist

- [ ] Doctor Step 3 compares YAML `name` against record `id`; both skills' prose names the comparison field explicitly.
- [ ] `verify-connector-fixtures.ts` doctor fixtures updated: id/display-name-differ tenant passes; genuine mismatch still halts `INVALID_PARTNER_IDENTITY`.
- [ ] Read-only recognition designed on an existing frontmatter surface (`produces` or `inputs.variants`); validator accepts all-read-only handoffs with only `outputs.log_path`.
- [ ] `client-review.json` and `verify-closures.json` pass the real validator; all `invalid-*` fixtures still fail for their original reasons.
- [ ] `decideSkillOutputPath` admits exact-name, category-matched log-lane writes independent of `outputType`; deliverables/qa/browser-automation classifications unchanged.
- [ ] `test-declared-output-window.ts` and orchestrator-write tests pass, extended with an artifact-typed-skill log-write fixture.
- [ ] Three closure checks land as `framework:verify`-wired runners: blocking on the Lens/activate-partner path, warn elsewhere.
- [ ] Fleet sweep executed; per-skill findings recorded; in-class defects fixed; out-of-class findings and design-fork fixes escalated.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- 2026-07-22: Scaffold created during portable seed import.
- 2026-07-22: Independent Claude planning position written against the grill-sharpened brief; key finding — the declared-output window already admits declared `log_path` writes, making defect 3 upstream of defect 2.
