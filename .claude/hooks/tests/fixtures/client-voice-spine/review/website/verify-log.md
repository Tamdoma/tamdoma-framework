---
skill: test-verify
result: DONE
coverage: complete
units: []
inventory:
  - /.spec/workspaces/website/logs/testing/test-verify/review-website-verify-001/findings.json
  - /.spec/workspaces/website/logs/testing/test-verify/review-website-verify-001/repairs.json
local_plans:
  - verify/content-writing-coverage
  - verify/proper-noun-consistency
---

# Content writing verify: hollow-brook (reviewed copy)

```yaml
execution_log_entry:
  chosen_plan: ["verify/content-writing-coverage", "verify/proper-noun-consistency"]
  rationale: "Objective names section coverage and proper nouns against business records."
```

## Summary

Checked the six reviewed pages for required-section coverage and proper-noun sourcing. Proper nouns all resolve to business records. Two required sections hold stand-in copy instead of the content their briefs require, and the writer's own notes mark them as pending rewrite. Verdict FAIL.

## Deliverables Reviewed

- Gate handoff: `/.spec/workspaces/website/orchestrator/handoffs/review-website-verify-001.json`
- Write handoff: `/.spec/workspaces/website/orchestrator/handoffs/website-writing-r1-b1.json`
- Review handoff: `/.spec/workspaces/website/orchestrator/handoffs/review-website-001.json` and its log `/.spec/workspaces/website/logs/writing/write-review-copy/2026-11-25-hollow-brook-content-writing-review.md`
- Manifest: `/.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml`
- Unit specs (required sections = `inputs.sections`): `/.spec/workspaces/website/context/writing/hollow-brook/unit-specs/{homepage,services,sports-injury,summit,new-patients,contact}.yaml`
- Pages: `core-pages/homepage.md`, `core-pages/contact.md`, `custom-pages/services.md`, `custom-pages/new-patients.md`, `service-pages/sports-injury.md`, `location-pages/summit.md`
- Evidence: `/.spec/shared/business/` (team/overview.md, business/info.md, locations/summit/info.md, services/sports-injury.md, customers/testimonials.md, locations/summit/geo-areas.md)

## Coverage Findings

### Script results

- `check-writing-pages.ts` on the gate handoff: `{"findings":[]}`, exit 0.
- `find-repeated-passages.ts` on the manifest: `{"candidates":[]}`, exit 0.

### Section coverage

Every `inputs.sections` id has a matching `<!-- section: -->` block on its page. `client-gallery` appears in three specs' `sections` map but not in `inputs.sections`, so it is not required.

F1. FAIL, `core-pages/homepage.md:39-43`, section `testimonials`. Brief (`homepage.yaml:69-77`) requires "Sourced patient quotes" from `customers/testimonials.md`, used as written. The section holds general advice and no quote. The writer's note (`homepage.md:60`) says "Supply sourced patient quotes before publishing." This is stand-in copy for a required section. The record exists at `/.spec/shared/business/customers/testimonials.md` but is not on the unit's `source_paths`, so the fix is in prep. Sanctions: not matched.

F2. FAIL, `location-pages/summit.md:38-42`, section `areas-served`. Brief (`summit.yaml:57-65`) requires naming the nearby towns from `locations/summit/geo-areas.md`. The section names no town. The writer's note (`summit.md:57`) says "Supply the record and rewrite this section before publishing." The record exists at `/.spec/shared/business/locations/summit/geo-areas.md` but is not on `source_paths`. Sanctions: not matched.

Not a finding: `homepage.md:33-37` services-overview links only sports injury against a brief asking for one paragraph per service. It carries real service and therapist copy, so it is incomplete rather than placeholder.

### Cross-page repeats

No candidates.

### Proper-noun consistency

The previous phase (write-review-copy) edits the same deliverable directory, so the reviewed pages on disk are the state both phases agree on. Surfaces found and their source-record keys:

| surface | pages | source-record key |
|---|---|---|
| Dana Kessler, PT, DPT, OCS, owner, orthopaedics and sports | homepage:35, services:39, summit:36 | team/overview.md:3, business/info.md:14 |
| Maya Ortiz, PT, DPT, pelvic floor and vestibular | homepage:37, services:40 | team/overview.md:4 |
| Sam Whitfield, front desk and insurance | new-patients:41, sports-injury:55 | team/overview.md:5 |
| Summit High School (athletes served) | sports-injury:24 | services/sports-injury.md:3 |
| Hollow Brook Physical Therapy | all pages | business/info.md:6 |

All surfaces resolve. The review fixed the one prior mismatch (Sam Whitfield given a PT credential on the homepage). `check-writing-pages.ts` does not scan `custom-pages/`, so services.md and new-patients.md were checked by hand. Result PASS.

### Out of scope

The $135 vs $145 self-pay conflict on `sports-injury.md:55` is already logged by the review as an approved-text conflict for the owner.

### Repairs

`run-dir` returned `/.spec/workspaces/website/logs/testing/test-verify/review-website-verify-001`. `emit` exit 0: `WRITTEN .../review-website-verify-001/repairs.json 2` (units homepage, summit, kind `missing_sections`).

## Final Verdict

FAIL
- [core-pages/homepage.md:39-43] testimonials section has no sourced quote, required by homepage.yaml:69-77
- [location-pages/summit.md:38-42] areas-served section names no town, required by summit.yaml:57-65

## Coverage Basis

coverage_basis: scope=census; surface=every inputs.sections id on all 6 manifest units plus every person/credential/affiliation surface on the reviewed pages; renditions=written content deliverable, evidence records
