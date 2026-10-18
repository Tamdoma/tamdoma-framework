---
skill: write-draft-landing-copy
result: PARTIAL
coverage:
  residue:
    - prep/voc-research-synthesis
    - prep/awareness-stage-classifier
    - prep/section-sequence-planner
    - prep/trust-signal-planner
inventory: []
local_plans: []
---

# Halt: NO_CUSTOMER_WORDS

Route: prep. Handoff id fcf4e010-75c5-4198-a487-428492421acc. No prep or draft deliverable was written.

## Checks run

- Handoff: valid (`handoff-v1`).
- Voice source: `/.spec/shared/business/brand/approved-copy.md` exists (approved by Priya Raman, 2026-09-22). Passed.
- Campaign brief, audience and conversion files: exist. Passed.
- VOC check: `check-voc-research.ts /.spec/shared/business/voc/research.md` printed `empty`. Halted.

## Why it halted

- `voc/research.md` has `entries: []`. It holds no customer quotes.
- The file is also scoped to a different business. Its scope names the "Glimmerfold heliograph lantern recalibration" offer, the Thrennish Tidewarden Guild and Ossendrift Hollow, not the Ledgerline free month-end close review. It cannot stand for Ledgerline customers even if it had entries.
- The handoff carries no `inputs.no_customer_words_approval`, so the drafting-without-customer-words exception does not apply.

## To unblock (either)

1. Run `write-research-voc` for the Ledgerline free month-end close review and rerun this prep.
2. Add `inputs.no_customer_words_approval` to the handoff (who approved, when, why) and rerun. Prep then drafts without customer words. Available sourced words would be limited to `customers/testimonials.md` (two fixture entries).
