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
  - /.spec/workspaces/website/logs/testing/test-verify/review-website-verify-001/findings.json
  - /.spec/workspaces/website/logs/testing/test-verify/review-website-verify-001/repairs.json
---

# Content Writing Verify (reviewed copy): hollow-brook

## Summary

The gate route carried no entries, so it was local-planned from the objective.

```yaml
execution_log_entry:
  chosen_plan: ["verify/content-writing-coverage", "verify/proper-noun-consistency"]
  rationale: "Objective names required-section coverage and proper nouns kept to business records, checked on the copy after write-review-copy."
```

All 6 reviewed pages carry every required section with real copy. Every person, credential and affiliation on the pages resolves to a business record. No findings, so the sanctions resolver did not run.

## Deliverables Reviewed

- Gate handoff: `/.spec/workspaces/website/orchestrator/handoffs/review-website-verify-001.json`
- Phase handoff: `/.spec/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json` (write-batch, 6 units)
- Previous phase handoff: `/.spec/workspaces/website/orchestrator/handoffs/review-website-001.json` (write-review-copy)
- Review log: `/.spec/workspaces/website/logs/writing/write-review-copy/2026-11-25-hollow-brook-content-writing-review.md`
- Manifest: `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`
- Unit specs: `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/{homepage,services,sports-injury,summit,new-patients,contact}.yaml`
- Pages: `core-pages/homepage.md`, `custom-pages/services.md`, `service-pages/sports-injury.md`, `location-pages/summit.md`, `custom-pages/new-patients.md`, `core-pages/contact.md`
- Evidence: `/.spec/shared/business/` (team/overview.md, business/info.md, services/sports-injury.md, customers/google-reviews-by-page.md, customers/testimonials.md, locations/summit/info.md, locations/summit/geo-areas.md)

## Coverage Findings

### Scripts

- `check-writing-pages.ts` on the gate handoff: `{"findings":[]}`, exit 0.
- `find-repeated-passages.ts .spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`: `{"candidates":[]}`, exit 0.

### Required sections (unit spec `inputs.sections`)

| unit | required sections | present with real copy |
|---|---|---|
| homepage | hero, what-makes-us-different, services-overview, testimonials, cta | all |
| services | hero, intro, overview, body, cta | all |
| sports-injury | hero, service-intro, what-to-expect, faq, cta | all |
| summit | hero, location-details, areas-served, cta | all |
| new-patients | hero, intro, body, cta | all |
| contact | hero, contact-methods, visit-info | all |

`sports-injury.yaml` lists `client-gallery` in its `sections` map but not in `inputs.sections`, so it is not a required section.

### Cross-page repeats

No candidates.

### Proper nouns

| surface | pages | source record |
|---|---|---|
| Hollow Brook Physical Therapy | all | business/info.md (Identity) |
| Dana Kessler, PT, DPT, OCS, owner, orthopaedics and sports | homepage, services, sports-injury | team/overview.md, business/info.md (Owner) |
| Maya Ortiz, PT, DPT, pelvic floor and vestibular | homepage, services | team/overview.md |
| Sam Whitfield, front desk and insurance | services, new-patients, sports-injury | team/overview.md |
| R.S. (review) | homepage | customers/google-reviews-by-page.md (`/`) |
| Summit High School | sports-injury | services/sports-injury.md |
| 41 Maple Street, Summit train station | homepage, summit, contact, sports-injury | locations/summit/info.md |
| Summit, New Providence, Chatham, Berkeley Heights, Madison | summit | locations/summit/geo-areas.md |

Upstream comparison: the pre-review homepage credited "Sam Whitfield, PT, DPT" with pelvic floor and vestibular care. The review phase replaced it with Maya Ortiz, PT, DPT (review log, Edits row 2). The reviewed copy now matches team/overview.md. No surface is unresolved and no credential or affiliation diverges.

### Out of scope, noted only

The approved span on `service-pages/sports-injury.md` states self-pay $135. `business/info.md:24` and the services and new-patients pages say $145. This is a price, not a proper noun or section, so it is not a finding here. The review log already lists it as an approved-text conflict for the owner.

## Final Verdict

PASS
- [check-writing-pages.ts] 0 findings across 6 manifest units
- [find-repeated-passages.ts] 0 candidates
- [unit-specs/*.yaml inputs.sections] 26 of 26 required sections present with real copy
- [team/overview.md, business/info.md, services/sports-injury.md, customers/google-reviews-by-page.md, locations/summit/*] every proper-noun surface resolves

Repairs epilogue: `run-dir` printed `/.spec/workspaces/website/logs/testing/test-verify/review-website-verify-001`. `findings.json` written with verdict `pass`. `emit` printed `WRITTEN .../review-website-verify-001/repairs.json 0`.

## Coverage Basis

coverage_basis: scope=census; surface=every required unit-spec section on 6 manifest pages plus every person/credential/affiliation surface on the reviewed copy and the pre-review edits; renditions=written content deliverable markdown and business evidence records
