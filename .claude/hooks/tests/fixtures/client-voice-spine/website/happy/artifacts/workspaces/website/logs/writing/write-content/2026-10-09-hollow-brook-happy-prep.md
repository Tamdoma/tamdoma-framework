---
skill: write-content
result: DONE
coverage: complete
status: success
inventory:
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/homepage.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/sports-injury.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/summit.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/contact.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/internal-links.yaml
  - /.spec/workspaces/website/context/writing/hollow-brook/unit-specs/_batch-assignments.yaml
  - /.spec/workspaces/website/deliverables/writing/pages/hollow-brook/manifest.yaml
local_plans:
  - prep/extract-unit-specs
  - prep/init-manifest
---

# Write Content Prep Log: hollow-brook

Handoff: website-happy-prep-001. Route: prep. Scope: LOCAL, PLB.

## Step 0: voice sources
- `brand/approved-copy.md` does not exist. Voice file `/.spec/shared/business/brand/voice.md` exists (approved by Dana Kessler, 2026-10-01, voice description, not exact wording).
- `inputs.voice.sources` = [voice.md]. `neutral_draft_approval` = null (not needed).

## Step 0b: customer words
- `check-voc-research.ts` on `/.spec/shared/business/voc/research.md` returned `usable`.
- Every spec carries `inputs.voc.research_path` and `no_customer_words_approval: null`.

## Units
Four units, one batch: homepage (core-homepage), sports-injury (service-page), summit (location-page), contact (core-contact).

## Batch fit and publish
- `batch-lane.ts fit` on the candidate: exit 0 (`batch=1 pages=3 size=70514`).
- Candidate renamed to `_batch-assignments.yaml`. Now immutable.

## Decisions
- Section lists come from the wireframes, including the homepage (contracts.md says null for core-homepage, Step 2.6 makes wireframes the single authority).
- Homepage testimonials, service details, hours, parking and contact details were extracted into the specs from business records so writers need no other reads.
- No legal pages in the IA, so no legal sources or privacy context were read. No `content_research` source was handed off, so it is null.
- Local-business framing (Step 2.6c) skipped: industry is physical therapy, not plumbing, hvac, electrical or roofing.

## Data gaps
- None from the depth-field scan (no product, category, guide, comparison, solution or industry units).
- Source USPs were all restated as customer-facing benefits. None omitted.
- Test-fixture note: business records mark testimonials and business info as fixtures that must never be published.
