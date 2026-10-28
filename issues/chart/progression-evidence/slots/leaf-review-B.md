# Slot B leaf review: progression-evidence

Reviewed the supplied draft ISSUE.md and all four files for each leaf against HEAD `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c`, the fork's Taken decisions, and the named leaf/test rules on 2026-10-27. Disagreements only.

## pruned-child-terminal

### F1. The refusal criterion also rejects the successful-handback branch

Done-criterion 3 refuses when the child's “last assistant entry lacks end_turn.” A normal successful handback has exactly that shape: its last assistant entry is the SubagentHandback tool call with `stop_reason: null`, followed by a successful user tool result with `toolEndsTurn: true`. Criterion 4 requires accepting it. The architecture also requires a successful result at an index *before* the terminal entry, which excludes the successful result that is itself the terminal entry.

Qualify the end_turn requirement to the assistant-final-reply branch. Permit the correlated successful handback receipt at the terminal entry itself, or earlier for a later final reply. This preserves the binding decision's two terminal shapes without making existing handback recovery impossible.

**Evidence — better-than-training, inspected 2026-10-27:** `.claude/hooks/infrastructure/effort-evidence.ts`, `isHandbackResult`, `isSuccessfulHandbackResult` and `inspectWorkerTranscript`, recognize the terminal user result, not an assistant end_turn. The recorded `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-p6-child.jsonl` contains a SubagentHandback assistant call with null stop_reason followed by its successful terminal result. `.claude/hooks/tests/pruned-child-replay.test.ts:323` constructs the same supported handback shape. Draft sources: `pruned-child-terminal/brief.md`, **Done-criteria** 3–4, and `design.md`, **Leaf architecture → Offer obligation**.

## verify-fail-blocks

### F2. Hand-written successful producer output does not prove the changed model contract

The design explicitly substitutes hand-written logs and repair envelopes for the model writer, says the relevant consumer checks may pass before the change, and excludes any model call. Those tests prove that hooks block a FAILED log supplied by the test. They do not prove that the changed test-verify instructions produce FAILED for the reported non-repair FAIL, which is the actual defect. The new run-dir branch test cannot establish that producer behavior either.

Keep the small deterministic consumer and adapter checks. Add the smallest recorded real test-verify interaction through the changed instructions and real run-dir adapter, then feed its output to the real completion/close consumers. Because the model-facing instructions/output contract changes, an old recording is not automatically valid. Declare the necessary recording/grant instead of using hand-written positive model output. No fresh model call is required at every merge once the valid recording exists.

**Evidence — process rule, read 2026-10-27:** `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`, **Standing design lines**, requires model stages to replay output recorded from a real run with provenance, permits hand-written negative/edge inputs, and identifies changed instructions/output contracts as a reason for a fresh recording. **Leaf files** and **Preflight and validation** in `assets/shapes.md` require the leaf's proof to follow those forms. Draft source: `verify-fail-blocks/design.md`, **Standing design**, calls the positive model output a hand-written fixture and rules out model calls.

**Evidence — better-than-training, inspected 2026-10-27:** `test-verify/SKILL.md`, **Step 4: Write the Verification Log**, is the producer instruction being changed. `.claude/hooks/infrastructure/log-facts.ts` deliberately ignores verdict prose, and `.claude/hooks/posttool/skill-completion.ts:305` already blocks FAILED. Existing capture support is `.claude/workflow/scripts/lib/session-trace.ts`, `launchSkillSession`; `.claude/workflow/scripts/run-gate-receipts-live.ts` demonstrates capturing a real test-verify epilogue. The draft's empty `readiness.yaml` supplies no grant for a new recording. No model call was made during this review.

## worker-identity-replace

No findings.

## unrun-checkpoint-skip

No findings.

## analytics-record-update

### F3. The criteria prove write permission and instructions, but omit the promised record update

Criteria 1–2 establish admission and write-gate permissions. Criterion 3 checks instructional content. All can pass while no targeted run updates the existing null record, preserves unrelated fields, or gives the build a usable identifier. Those are binding Q5 behavior and the leaf's stated What. The gate does not enforce field preservation or identifier validity, so citing it as the writer's checker does not supply that proof.

Add an observable criterion for the sanctioned targeted update of an existing record, preservation of unrelated values, and successful consumption of the resulting public ID through the existing build validation boundary. Prove the model-written positive output with a real recorded targeted interaction under a covering grant, replayed through real consumers, rather than permission tests or instructions alone. The current “no model ... no live run” interpretation and empty grants need to account for that recording under the same standing rule as F2.

**Evidence — binding decision, recorded 2026-10-27:** `issues/chart/progression-evidence/forks/progression.md`, **Taken → Q5**, requires reading the existing YAML, changing only named fields, preserving the rest and validating identifiers. Draft sources: `analytics-record-update/brief.md`, **What** and **Done-criteria**, and `design.md`, **Standing design**.

**Evidence — better-than-training, inspected 2026-10-27:** `.claude/hooks/validation/business-write-gate.ts`, `decideBusinessWrite`, admits the exact declared path without inspecting YAML field changes or identifier validity. `arch-create-analytics-config/subroutines/targeted/apply-change.md`, **Domain Notes**, delegates editing to the shared model procedure. `_shared/subroutines/targeted/apply-change.md`, **Step 4: Apply One Bounded Edit**, instructs the model to perform the edit rather than invoking a deterministic record updater. `dev-build-astro/subroutines/analytics/apply-config.md`, **2. Resolve Public Analytics ID**, reads the resulting record and validates the provider ID against `scripts/analytics-id-rules.js`. The named **Standing design lines** require real recorded model-stage output for this proof.

## ISSUE.md, readiness and state records

No additional findings beyond the recording/grant gaps in F2 and F3.
