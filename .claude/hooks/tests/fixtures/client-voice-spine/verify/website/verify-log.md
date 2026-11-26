---
skill: test-verify
result: DONE
status: success
coverage: complete
units: []
local_plans:
  - verify/content-writing-coverage
  - verify/proper-noun-consistency
inventory:
  - /.spec/workspaces/website/logs/testing/test-verify/stage-6-website-verify-001/findings.json
  - /.spec/workspaces/website/logs/testing/test-verify/stage-6-website-verify-001/repairs.json
---

# Content Writing Verify (stage 6): hollow-brook

## Summary

The gate route carried no entries, so it was local-planned from the objective.

```yaml
execution_log_entry:
  chosen_plan: ["verify/content-writing-coverage", "verify/proper-noun-consistency"]
  rationale: "Objective asks for section coverage of the reviewed copy and proper nouns kept to business records."
```

Both checks pass. All 6 manifest pages carry every required section with real copy. Every person, credential and affiliation resolves to a business record.

## Deliverables Reviewed

- Write handoff: `/.spec/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json` (write-batch, 6 units)
- Previous phase handoff: `/.spec/workspaces/website/orchestrator/handoffs/review-website-001.json` (write-review-copy, same deliverable dir, edits in place)
- Manifest: `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`
- Unit specs: `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/*.yaml`
- Pages: `core-pages/homepage.md`, `core-pages/contact.md`, `custom-pages/services.md`, `custom-pages/new-patients.md`, `service-pages/sports-injury.md`, `location-pages/summit.md`
- Evidence: `/.spec/shared/business/` (business/info.md, team/overview.md, services/sports-injury.md, locations/summit/info.md, locations/summit/geo-areas.md, customers/google-reviews-by-page.md)

## Coverage Findings

### check-writing-pages.ts

`bun .claude/skills/test-verify/scripts/check-writing-pages.ts <gate handoff>` printed `{"findings":[]}`, exit 0.

### Required sections (unit spec `inputs.sections`)

| unit | required sections | present with real copy |
|---|---|---|
| homepage | hero, what-makes-us-different, services-overview, testimonials, cta | all |
| services | hero, intro, overview, body, cta | all |
| sports-injury | hero, service-intro, what-to-expect, faq, cta | all |
| summit | hero, location-details, areas-served, cta | all |
| new-patients | hero, intro, body, cta | all |
| contact | hero, contact-methods, visit-info | all |

`sports-injury` spec carries a `client-gallery` entry in its `sections` map that is not in `inputs.sections`. It is not a required section.

### Cross-page repeats

`bun .claude/skills/test-verify/scripts/find-repeated-passages.ts .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml` printed `{"candidates":[]}`, exit 0. No candidates to judge.

### Proper nouns

| surface | pages | source-record key |
|---|---|---|
| Hollow Brook Physical Therapy | all | business/info.md#Identity |
| Dana Kessler, PT, DPT, OCS (owner, orthopaedics and sports) | homepage, services, sports-injury | business/info.md#Owner, team/overview.md#Team |
| Maya Ortiz, PT, DPT (pelvic floor and vestibular) | homepage, services | team/overview.md#Team |
| Sam Whitfield (front desk and insurance) | services, new-patients, sports-injury | team/overview.md#Team |
| R.S. (Google review, Summit) | homepage | customers/google-reviews-by-page.md |
| Summit High School (athlete affiliation) | sports-injury | services/sports-injury.md |
| Summit, New Providence, Chatham, Berkeley Heights, Madison | summit | locations/summit/geo-areas.md |

No unresolved surface. The review phase edits the same deliverable in place, so both phases resolve to the same key set.

### Sanctions

No findings, so the sanctions resolver was not run.

### Out-of-scope observation (not a finding)

`service-pages/sports-injury.md` FAQ "What does it cost?" carries an `approved` block (Dana Kessler, intake call, 2026-09-30) stating self-pay $135 per visit. `business/info.md` line 24 (owner's words, same intake call) states $145, which `services.md` and `new-patients.md` use. Price is outside both subroutines' checks. No write-review-copy log exists under `/.spec/workspaces/website/logs/writing/write-review-copy/`, so this approved-text conflict is not flagged anywhere.

## Final Verdict

PASS
- [check-writing-pages.ts] `{"findings":[]}`, exit 0 across 6 manifest pages
- [unit-specs/*.yaml `inputs.sections`] 25 of 25 required sections present with real copy
- [find-repeated-passages.ts] `{"candidates":[]}`
- [/.spec/shared/business/] all 7 proper-noun surface groups resolve to source records

Repairs epilogue: `run-dir` printed `.spec/workspaces/website/logs/testing/test-verify/stage-6-website-verify-001`. `findings.json` written with verdict `pass`. `emit` printed `WRITTEN .../repairs.json 0`.

## Coverage Basis

coverage_basis: scope=census; surface=every required unit-spec section on all 6 manifest pages plus every person/credential/affiliation surface on the write and review phases; renditions=written content deliverable markdown and business evidence records
