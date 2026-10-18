---
skill: test-verify
result: PARTIAL
status: partial
coverage:
  residue:
    - "verify/content-writing-coverage: check-writing-pages.ts census (exit 2, inputs.output_path missing on the copy-execution handoff)"
local_plans:
  - verify/content-writing-coverage
  - verify/proper-noun-consistency
inventory: []
---

# test-verify: copy-verify (month-end close review)

Gate handoff `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-verify-001.json` (id `c66a2ab0-7e9d-433d-88e4-80e2e33c3017`, schema `handoff-v1`). Route entries: `verify/content-writing-coverage`, then `verify/proper-noun-consistency`, run in that order.

## Summary

The manual section cross-reference passes: all 9 sections of the prepared sequence are in the landing page with real copy. The proper-noun cross-reference passes. The required script `check-writing-pages.ts` exited 2, so `verify/content-writing-coverage` ends as a HALT and the run is partial.

## Deliverables Reviewed

- `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-execution-001.json` (verified phase)
- `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-prep-001.json` (previous phase)
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/section-sequence.md` (required sections)
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md` (written copy)
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/trust-signal-plan.md`, `prep/voc-synthesis.md` (upstream proper-noun surfaces)
- `/.spec/shared/business/business/info.md` (proper-noun evidence), `/.spec/shared/business/brand/approved-copy.md`, `/.spec/shared/business/customers/testimonials.md`

## Coverage Findings

### verify/content-writing-coverage

Script run:

```text
bun .claude/skills/test-verify/scripts/check-writing-pages.ts "/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-verify-001.json"
check-writing-pages: inputs.output_path: missing field: .../.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-execution-001.json
exit=2
```

Cause: the script reads `inputs.output_path` and a `manifest.yaml` (write-content batch shape). The copy-execution handoff is a `write-draft-landing-copy` handoff. It declares `outputs.deliverable_dir` and no `inputs.output_path` or `inputs.manifest_path`, and the deliverable dir has no `manifest.yaml`. Per the subroutine, exit 2 is a HALT outcome.

Manual cross-reference (section-sequence.md vs landing-page.md):

| # | Required section | Written section | Real copy |
|---|---|---|---|
| 1 | Hero (title, headline, subheadline, CTA, text under button) | `## Hero Section` | yes, all five parts |
| 2 | Problem | `## Problem Section` | yes |
| 3 | Solution | `## Solution Section` | yes |
| 4 | Benefits | `## Benefits Section` | yes, 3 benefits |
| 5 | Mechanism | `## Mechanism Section` | yes, 3 steps |
| 6 | Proof | `## Social Proof Section` | yes, About paragraph, stats, 2 testimonials |
| 7 | Form (CTA) | `## Form Section` | yes, 4 fields, button |
| 8 | FAQ (objections) | `## Objection Handling / FAQ` | yes, 5 answers |
| 9 | Final CTA | `## Final CTA Section` | yes |

No section is missing, empty, or placeholder. Order matches the sequence.

### verify/proper-noun-consistency

`proper-noun-core.ts` loads one record (`info|business`) from `info.md` and extracts no candidates from the copy, so the comparison was done by hand.

| Surface | Writing phase | Upstream (prep) | Evidence |
|---|---|---|---|
| Ledgerline | landing-page.md throughout | voc-synthesis.md, trust-signal-plan.md | info.md:5 |
| Priya Raman, founder 2019, former restaurant controller | landing-page.md:87, :108 | voc-synthesis.md:102, trust-signal-plan.md:14 | info.md:7 |
| Priya Raman, owner | landing-page.md:83 | trust-signal-plan.md:15, :28; voc-synthesis.md:102 | approved-copy.md:3 |
| Toast, Square, Clover | landing-page.md Solution, Mechanism, Form, FAQ | trust-signal-plan.md:45 | info.md:10 |
| Testimonial attributions (owner, taqueria, Austin TX; owner, two-location cafe, Portland OR) | landing-page.md Proof | trust-signal-plan.md:27 | testimonials.md:5-6 |

Both phases resolve to the same source-record keys. No unresolved name, credential mismatch, or affiliation mismatch. Note: the "owner" credential resolves to `approved-copy.md:3`, not to the named evidence file `info.md`.

### Sanctions

No findings were collected, so the sanctions resolver was not run.

### Repairs epilogue

Not applicable. Phase `copy-verify` is not a key in `ROUTE_KINDS` (`.claude/skills/_shared/scripts/gate-repairs.ts:20`). No findings.json or repairs.json written.

## Final Verdict

HALT: check-writing-pages.ts exit 2 (inputs.output_path missing on `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-execution-001.json`). Manual section coverage: 9/9 present with real copy. Proper-noun consistency: PASS.

## Coverage Basis

coverage_basis: scope=census; surface=every section in prep/section-sequence.md (9) and every person/credential/affiliation surface on prep and execution deliverables; renditions=landing-page.md markdown, evidence records in info.md, approved-copy.md, testimonials.md
