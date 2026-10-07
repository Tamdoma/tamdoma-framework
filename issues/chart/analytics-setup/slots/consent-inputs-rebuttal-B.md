## F1. A's 3b “nothing breaks” claim is unsupported

`consent-inputs-merged.md:22` treats absence of stored handoffs under `.claude/workspaces` and `.claude/skills` as proof that retiring `inputs.goals` breaks nothing. That search does not cover consumer-generated or direct-invocation handoffs. The advertised API accepts structured goals at `.claude/skills/arch-create-analytics-config/kit/contracts.md:30` and `SKILL.md:111–113`; `subroutines/prep/load-handoff.md:113` consumes them. Intake itself reports the Stopsol workaround supplying requirements and a goals array at `issues/seeds/148-analytics-config-cannot-ask-its-consent.md:9,17,23`.

Retirement is a deliberate public-contract change, even if normal blueprint use stops needing that workaround. Record its compatibility cost and disposition for existing supplied goals. Do not silently ignore that input. I retain 3a as my recommendation: automatic derivation for ordinary runs, with a recorded whole-array replacement for deliberate callers. The search can justify preferring fewer input mechanisms, but cannot establish that no caller breaks.

## F2. The merged overlay rule omits the confirmed-record conflict check

`consent-inputs-merged.md:20` allows supplied recognized fields to overlay requirements, but drops my rule that a handoff copy conflicting with the confirmed privacy record is an inconsistency (`slots/consent-inputs-B.md:31`). Q1 makes that record the shared input for analytics and legal prep. A competing consent-region or Clarity value must not silently win only in analytics.

HEAD accepts explicitly supplied regions directly at `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md:230–243`, and Clarity directly at `subroutines/decisions/clarity-decision.md:33–43`. Thus a saved record specifying one decision and a handoff specifying another can produce different legal and analytics inputs without any missing-field failure. Keep one authoritative confirmed answer. Amend that record for an intentional change, or report the conflict before configuration generation. Other supplied requirements fields can still use the proposed overlay rule.

## F3. “Derivation always runs” needs its planning qualifier

My recommendation applies to the plan/analyze path (`slots/consent-inputs-B.md:31`), not every invocation of the skill. The unqualified wording at `consent-inputs-merged.md:20` can require conversion-source reads and goal regeneration during unrelated targeted changes.

`.claude/skills/arch-create-analytics-config/SKILL.md:284` requires targeted dispatch to skip unrelated sequencing; `subroutines/targeted/apply-change.md:5–6,26–27` explicitly modifies existing artifacts without running the full analytics pipeline. Restore the qualifier: supplied consent/provider answers never bypass derivation when planning, while targeted edits and consumption of an already approved plan do not silently create a new goal plan.
