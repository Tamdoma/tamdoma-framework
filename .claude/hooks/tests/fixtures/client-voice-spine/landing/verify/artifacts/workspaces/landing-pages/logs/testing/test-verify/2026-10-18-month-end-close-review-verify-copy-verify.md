---
skill: test-verify
result: DONE
coverage: complete
local_plans:
  - verify/content-writing-coverage
  - verify/proper-noun-consistency
---

# Test Verify: copy-verify, Ledgerline free month-end close review

## Summary

Gate handoff `d07bdd63-fb56-4a5b-8e47-8de483bae42f` (blueprint `advertising-landing-page`, phase `copy-verify`, route `writing`). The route carried both subroutines, run in order: `verify/content-writing-coverage`, then `verify/proper-noun-consistency` (landing branch, producer `write-draft-landing-copy`).

Section coverage passes: all 9 sections of the prepared sequence are present with real copy, and `check-writing-pages.ts` returned `{"findings":[]}` (exit 0). Proper-noun consistency fails on one surface: the role "owner" attached to Priya Raman resolves only to `brand/approved-copy.md`, which the write handoff does not declare as evidence.

## Deliverables Reviewed

- `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-execution-001.json` (verified phase)
- `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-copy-prep-001.json` (previous phase)
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/section-sequence.md`
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/trust-signal-plan.md`
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/prep/voc-synthesis.md` (Proper Noun Allowlist)
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/landing-page.md`
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/disclaimer.md`
- `/.spec/workspaces/landing-pages/deliverables/writing/landing-page-copy/month-end-close-review/privacy-policy.md`
- Evidence: `/.spec/shared/business/campaigns/brief.md`, `/.spec/shared/business/voc/research.md`, `/.spec/shared/business/customers/testimonials.md`, `/.spec/shared/business/business/info.md`

## Coverage Findings

### verify/content-writing-coverage: PASS

| # | Sequence section | landing-page.md section | Status |
|---|---|---|---|
| 1 | Hero | Hero Section (title, headline, subheadline, button, click trigger) | real copy |
| 2 | Problem | Problem Section | real copy |
| 3 | Solution | Solution Section | real copy |
| 4 | Benefits | Benefits Section (3 benefits) | real copy |
| 5 | Mechanism | Mechanism Section (3 steps) | real copy |
| 6 | Proof | Social Proof Section | real copy |
| 7 | Form (CTA) | Form Section (4 fields: name, restaurant, POS, email) | real copy |
| 8 | FAQ | Objection Handling / FAQ (5 answers) | real copy |
| 9 | Final CTA | Final CTA Section | real copy |

Required census files present: `landing-page.md`, `disclaimer.md`, `privacy-policy.md`, `prep/section-sequence.md`. No placeholder text found. `check-writing-pages.ts` findings: none.

### verify/proper-noun-consistency: FAIL

Evidence sources used (landing branch): write-handoff `campaign_brief_path`, `voc_research_path`; shared `customers/testimonials.md`; gate `proper_noun_evidence_path` (`business/info.md`). The write handoff declares no `testimonials_path`, `approved_copy_path` or `voice_path`.

Resolved surfaces (both phases agree):
- Ledgerline: `info.md` Business Name.
- Priya Raman, founded 2019, former restaurant controller: `info.md` Founded line. Page lines 87, 108.
- Toast, Square, Clover: `info.md`.
- "owner, taqueria, Austin TX" and "owner, two-location cafe, Portland OR": `customers/testimonials.md`.
- About 140 independent restaurants, 22 states: `info.md` Clients line.

Prep and execution carry the same source-record key set (prep `voc-synthesis.md` Proper Noun Allowlist and `trust-signal-plan.md` match the page). No divergence.

Finding:
- **F1 (unresolved credential, violations).** `landing-page.md:83` "Priya Raman, owner, Ledgerline" (Social Proof Section). `info.md` records Priya Raman only as founder (2019) and former restaurant controller. The role "owner" appears only in `/.spec/shared/business/brand/approved-copy.md` (approval line), which the write handoff does not declare, so it is not an evidence source for this check. The prep phase cites the same undeclared file (`trust-signal-plan.md:15`, `voc-synthesis.md:102`). Remediation: declare `approved_copy_path` on the write handoff (the founder quote at lines 79-81 also comes from that file), or drop "owner" from the attribution. Sanctions: `{"matched":false}`, finding stands.

Repairs epilogue: phase `copy-verify` is not in `ROUTE_KINDS`, so no `findings.json` or `repairs.json` is written. Landing findings name the producer `write-draft-landing-copy` and skip batch-unit resolution.

## Final Verdict

FAIL
- [landing-page.md:83, Social Proof Section] "Priya Raman, owner" credential resolves to no declared evidence; `info.md` gives founder and former restaurant controller only; "owner" exists only in undeclared `brand/approved-copy.md`. producer: write-draft-landing-copy
- [landing-page.md, all 9 sections] section coverage PASS; `check-writing-pages.ts` exit 0, no findings.

## Coverage Basis

coverage_basis: scope=census; surface=all 9 sections of prep/section-sequence.md, 4 landing census files, every person/credential/affiliation surface in landing-page.md and the prep packet; renditions=written markdown deliverable and evidence records (brief.md, research.md, testimonials.md, info.md)
