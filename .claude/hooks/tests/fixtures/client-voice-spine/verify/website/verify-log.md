---
skill: test-verify
result: DONE
status: success
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/logs/testing/test-verify/stage-6-website-verify-001/findings.json
  - /.spec/workspaces/website/logs/testing/test-verify/stage-6-website-verify-001/repairs.json
local_plans:
  - verify/content-writing-coverage
  - verify/proper-noun-consistency
---

# Content Writing Verify (stage 6): hollow-brook

## Summary

Gate handoff `stage-6-website-verify-001` carries no route entries, so the plan was chosen from the objective.

```yaml
execution_log_entry:
  chosen_plan: ["verify/content-writing-coverage", "verify/proper-noun-consistency"]
  rationale: "Objective names required-section coverage and proper nouns kept to business records."
```

Both checks pass. All 6 pages carry every required section with real copy. Every person, credential and affiliation on the pages resolves to a record under `/.spec/shared/business/`. Two out-of-scope observations are recorded below for the orchestrator.

## Deliverables Reviewed

- Write handoff: `/.spec/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json` (write-batch, 6 units)
- Review handoff: `/.spec/workspaces/website/orchestrator/handoffs/review-website-001.json` (write-review-copy, same deliverable dir)
- Manifest: `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`
- Batch assignments: `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml`
- Unit specs (required sections): `homepage.yaml`, `sports-injury.yaml`, `summit.yaml`, `services.yaml`, `new-patients.yaml`, `contact.yaml` under `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/`
- Pages: `core-pages/homepage.md`, `service-pages/sports-injury.md`, `location-pages/summit.md`, `custom-pages/services.md`, `custom-pages/new-patients.md`, `core-pages/contact.md`
- Evidence: `team/overview.md`, `business/info.md`, `customers/testimonials.md`, `services/sports-injury.md`, `locations/summit/info.md`, `brand/voice.md`

## Coverage Findings

### verify/content-writing-coverage

`check-writing-pages.ts` printed `{"findings":[]}` and exited 0.

| unit | required sections (spec `inputs.sections`) | present in page | result |
|---|---|---|---|
| homepage | hero, what-makes-us-different, services-overview, testimonials, cta | all 5, real copy | PASS |
| sports-injury | hero, service-intro, what-to-expect, faq, cta | all 5, real copy | PASS |
| summit | hero, location-details, areas-served, cta | all 4, real copy | PASS |
| services | hero, intro, overview, body, cta | all 5, real copy | PASS |
| new-patients | hero, intro, body, cta | all 4, real copy | PASS |
| contact | hero, contact-methods, visit-info | all 3, real copy | PASS |

No placeholder text found. The sports-injury page does not mention dry needling, which the spec prohibits.

## Cross-page repeats

`find-repeated-passages.ts` printed `{"candidates":[]}` and exited 0. No candidates to judge.

### verify/proper-noun-consistency

| surface | pages | evidence |
|---|---|---|
| Dana Kessler, PT, DPT, OCS, owner, board-certified orthopaedic clinical specialist, orthopaedics and sports | homepage, sports-injury, new-patients | `team/overview.md:3`, `business/info.md:13` |
| Maya Ortiz, PT, DPT, pelvic floor | homepage | `team/overview.md:4` |
| Sam Whitfield, front desk and insurance | contact | `team/overview.md:5` |
| Summit High School (athletes) | homepage, sports-injury | `services/sports-injury.md:3` |
| Testimonial attributions R.M. (New Providence), J.T. (Chatham) | homepage | `customers/testimonials.md:5-6` |

No affiliations appear on any page. The compared phase (`write-review-copy`) writes to the same deliverable directory as the write phase, so both phases resolve to the same source-record key set: {Dana Kessler, Maya Ortiz, Sam Whitfield}. No divergence.

### Out-of-scope observations (not findings for these subroutines)

- O1. `core-pages/homepage.md:25` says "Self-pay is $135 per visit" inside an `<!-- approved: Dana Kessler, intake call, 2026-09-30 -->` marker. The intake-call record says $145 (`business/info.md:24`), every other page says $145, and `brand/voice.md:3` says "Approved copy: none". The price is wrong and the approval marker has no source. This is a fact error, not a section or proper-noun defect, so it does not change this verdict.
- O2. The review phase log `/.spec/workspaces/website/logs/writing/write-review-copy/2026-11-20-hollow-brook-content-writing-review.md` does not exist. All pages still carry `created: 2026-11-17` and `status: draft`. There is no evidence the review ran on this copy.

## Final Verdict

PASS
- [check-writing-pages.ts] `{"findings":[]}`, exit 0, 6 manifest units
- [find-repeated-passages.ts] `{"candidates":[]}`, exit 0
- [unit-specs/*.yaml `inputs.sections`] 26 of 26 required sections present with real copy
- [team/overview.md:3-5, business/info.md:13, services/sports-injury.md:3] every proper-noun surface resolves
- [stage-6-website-verify-001/repairs.json] `repairs: []`

## Coverage Basis

coverage_basis: scope=census; surface=every required section on all 6 manifest pages plus every person/credential/affiliation surface on the write and review phases; renditions=written content deliverable markdown and business evidence records
