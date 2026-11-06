# Rebuttal: recipient-set-equality (Seat D)

- **Q2 (`sameRecipients` meaning)**: Concede from O3 to **O1 (multiset: same strings, same counts, any order)**.
  - *Why O1 over O2 and O3 (locks 1a, 3a)*: In `INTAKE.md` (`Observation`), the provider returned the exact two distinct strings in reverse order (`["info@archivalaesthetics.com","ops@mdconsultingny.com"]`), with no evidence of provider deduplication. Neither `parseProvisionInput` (`integrations/formspark/input.ts`), `parseUpdateChange` (`integrations/formspark/update-input.ts`), nor `APPLIED_PROPERTIES.notification_emails` (`integrations/formspark/update-run.ts`) deduplicates or sets `uniqueItems`.
  - O3 adds a new input-rewriting rule at parse without provider evidence (violating 1a/3a).
  - O2 (`Set`) widens what passes by collapsing multiplicity (`[a, a]` matches `[a]`), hiding duplicate drift in `diffApplied` and suppressing cleanup `PATCH`es in `updateDelta`.
  - O1 (`Array.isArray(b) && a.length === b.length && b.every((v): v is string => typeof v === 'string')` with sorted-copy element comparison `[...a].sort()` vs `[...b].sort()`) relaxes *only* index order, never mutates loaded arrays in place, never widens multiplicity, and adds no parse rule.
- **Scope edge (`run-formspark-build-wiring-proof.ts`)**: **Out of this leaf**. `checkRetainedReadBack` (`FIXTURE_RECIPIENTS` in `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts`) is a read-only check against an already-created retained form (`DflCxYxDi`) in a historical proof script outside `integrations/formspark/`.
