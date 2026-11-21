# Rebuttal, Slot C: completion-log-stops

## Fork 1 · apply-change-context (#731)

- **Disagree with B on S1 (inject-only):** `.claude/skills/_shared/subroutines/targeted/apply-change.md` (sections `Step 5: Collect Affected Files`, `Step 6: Write the Standard Log`) omits `## Log facts` frontmatter and the `DONE`/`Log:` reply format, and Step 5 directs `HALT: AFFECTED_FILES_UNAVAILABLE` if modified paths cannot be determined—conflicting with zero-change runs. *Consequence if built inject-only:* zero-change runs can still skip the log or HALT on Step 5, and workers can emit frontmatter-less logs refused by `.claude/hooks/validation/validate-log-route.ts:146`. (Accept A on S2.)
- **Disagree with B on S3 (`write-content` re-record only):** `.claude/hooks/tests/fixtures/apply-change-routes/recordings/compositions/worker.log.md` also predates `log-facts` (no YAML frontmatter), and 1a changes `design-create-compositions`'s injected context (`.claude/skills/_shared/scripts/context-build.ts:322-334`). *Consequence if `compositions` is not re-recorded:* `.claude/hooks/tests/apply-change-routes.test.ts:266-327` keeps a stale recording whose model-facing input changed, violating `standing-design.md` (section `Standing design lines`, recorded-output rule).

## Fork 2 · positional-completion (#738)

- **Disagree with A/B on leaving `admin-activate-partner` `output-type: log` unchanged:** `.claude/skills/admin-activate-partner/SKILL.md` (frontmatter `output-type: log`, `produces: partner_identity_path`; sections `Purpose`, `Must Not`) forbids writing outside `.spec/shared/infrastructure/partner.yaml`, yet `output-type: log` still registers a direct-log write lane in `.claude/hooks/validation/validate-orchestrator-work.ts:264` and `.claude/hooks/validation/validate-write-lane-reachability.ts:163`. *Consequence if left unchanged:* frontmatter stays in contradiction with the skill's `Must Not` contract (a one-line change to `artifact` resolves it).

## Fork 3 · planned-pause (#739)

- **Disagree with 3a (A) and 3b (B); hold 3c (`WAITING`):**
  1. **3a violates #739's core requirement:** `INTAKE.md` (section `Source: Tamdoma/tamdoma-framework#739`, subsections `Expected behavior`, `Urgency`) states a planned wait must not read the same as a failed run while real halts (`REVIEW_EVIDENCE_MISSING`) still block. Under 3a, `.claude/hooks/posttool/skill-completion.ts:418-419` still emits `blocked: HALT`, identical to `REVIEW_EVIDENCE_MISSING`, and `.claude/workflow/orchestrator/halt.md` (sections `Missing-Input HALT`, `HALT Handling Flow`) treats every non-missing-input HALT as failure evidence routed to residue triage.
  2. **3a still writes a triage problem:** Skipping `recordLeftoverProblems` on a HALT leaves `readTriageProblems()` empty for that dispatch, so `.claude/hooks/posttool/skill-completion.ts:389-391, 532-552` (`recordUnattributedFailureProblem`) immediately records a `leftover` (`obligation: 'dispatch-failure'`) problem anyway; `:359-365` (`recordSkippedUnknowns`) also still records unrun-gate `unknown` problems on gated skills.
  3. **3a degrades real halting runs globally:** Moving `HALT` ahead of `LOG_RESIDUE` and dropping `recordLeftoverProblems` for *all* halting skills discards structured per-obligation and per-unit residue entries whenever a genuine failure emits both `HALT:` and a `PARTIAL` residue log.
  *Consequence if 3a is built as written:* planned pauses still report `blocked: HALT` and still create a `dispatch-failure` triage problem, while real halts lose structured residue tracking. (3b remains broken at `.claude/hooks/validation/validate-phase-sequence.ts:345-351`, which admits the next phase on a `DONE`/`complete` log.)

## Fork 4 · split

No disagreement.
