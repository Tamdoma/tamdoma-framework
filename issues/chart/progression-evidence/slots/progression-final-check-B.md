# Slot B final-shape check, round 1

Checked corrections C1–C6 against HEAD `4d6c1ff7f2976a467c036b3fe9afc8ec6ab3a56c` on 2026-10-27. One finding. No reopening of the origin-binding decision.

## F3 — C5/C6: unconditional blocked-outcome veto breaks accepted-residue replacement

**Finding:** C5 says a candidate with `completion_outcome: blocked` never replaces a break, whatever its failure evidence. C6 applies that veto to same-window candidates too. This contradicts the stated preservation of the current accepted-residue exception.

A run with residue finishes with a blocked completion outcome. Accepting its residue writes a separate acceptance record. It does not change the dispatch outcome to passed. The existing replacement reader deliberately allows that completed run to replace an older execution break when all its attributed residue is accepted and current. Rejecting its outcome before applying that exception leaves the older execution break blocking indefinitely despite the accepted replacement.

**Required correction:** refuse an explicit blocked outcome unless the existing attributed, current acceptance evidence independently establishes the sanctioned exception. A blocked candidate with no failure evidence or no attributable accepted problems must remain ineligible. Preserve the same-window accepted-residue behavior. This does not accept the original hard break.

**Evidence — better-than-training, inspected 2026-10-27:**

- `.claude/hooks/posttool/skill-completion.ts:305` classifies residue logs as `LOG_RESIDUE`, and `finalizeDispatchRecord` at `:916` persists the resulting blocked outcome through `finalizeDispatch`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts:743` (`finalizeDispatch`) records that outcome. `.claude/hooks/infrastructure/residue-triage.ts:211` (`applyAnswerToState`) records operator acceptance without changing the dispatch outcome.
- `.claude/hooks/infrastructure/residue-triage.ts:574` (`attemptEvidenceClear`) explicitly permits failed attempts whose attributed problems are all accepted-current, and `hardBreakReplaced` consumes it. `.claude/hooks/tests/residue-verdicts.test.ts`, test **a completed attempt with accepted residue replaces the break**, proves this supported same-window behavior, although that older fixture omits `completion_outcome`.

**Measured evidence — better-than-training, 2026-10-27, Bun 1.4.4:** one read-only probe constructed a completed blocked candidate with residue, applied acceptance using the existing in-memory `applyAnswerToState`, then called the existing eligibility/replacement functions. Results:

```json
{"afterAcceptanceOutcome":"blocked","acceptedEvidenceClear":true,"currentReplacement":true}
```

No repository file or hook state was written by the probe. It demonstrates why the unconditional C5/C6 veto removes an existing accepted-residue path. It does not test an implementation of the proposed corrections.
