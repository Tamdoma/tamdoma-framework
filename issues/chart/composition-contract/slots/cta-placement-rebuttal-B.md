## F1. Option 1b loses the task-relevance requirement

`cta-placement-merged.md:14` reduces B's option to any navigation link and says it proves only an escape route. B's actual option requires a task-appropriate next step. A relevant header/footer or recovery link can count, but relevance is judged by the agent. “Only an escape route” describes the weaker implementation where any navigation link counts, not the entire option (`cta-placement-B.md:13`). Restore that distinction and its cost: a universal requirement may force revisions to intentionally informational designs. A footer link cannot substitute for the promised campaign action (`cta-placement-B.md:39`).

## F2. The merged action check omits conditional applicability

`cta-placement-merged.md:8,22` needs B's conditional-action qualification: check an approved conditional action where applicable, and verify that a required page action is actually available after conditions resolve (`cta-placement-B.md:19`). A declaration cannot satisfy a required action when its condition removes it. Conversely, an approved optional action absent under its intended condition is not a missing-action defect.

This matters because HEAD explicitly rejects every conditional terminal CTA (`.claude/skills/design-create-compositions/scripts/verify-composition-rules-fixtures.js:60-61`), while atom conditions already distinguish `always` and `when_present` (`kit/contracts.md:312`). Removing the terminal rule should not recreate its unconditional requirement inside the replacement presence check.

## F3. “Actions work” needs the evidence and stage boundary carried from B

`cta-placement-merged.md:8,13,22` omits the distinction between non-empty values, rendered behavior and delivered submissions (`cta-placement-B.md:21-23,33`). Keep the actual rendered link activation check, not just target existence. For forms, retain existing structure/provenance/behavior/delivery stages rather than adding a provider probe to composition finalize.

HEAD's form validator checks structure at `.claude/skills/_shared/subroutines/validation/form-integration.md:24-32`, provenance at `:63-79`, and browser behavior at `:138-152`. Delivery needs its separate consented probe. Botpoison, declined consent or unavailable evidence can leave delivery unverified with WARN (`:81-123`). Those outcomes do not certify delivery, and they are not automatically the “unwired form” failure in merged line 22. Record what was proved and what remains unverified. Matching approved phone/email values likewise does not prove calls or mail are delivered (`cta-placement-B.md:21`).
