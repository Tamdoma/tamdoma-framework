---
skill: write-content
result: DONE
coverage: complete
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

# Prep log: hollow-brook (no customer words, operator approved)

Route: prep. Handoff: website-no-voc-approved-prep-001. Scope: LOCAL, PLB.

## Voice (Step 0)

- `brand/approved-copy.md` does not exist. `brand/voice.md` exists.
- Every spec carries `inputs.voice.sources: ["/.spec/shared/business/brand/voice.md"]` and `neutral_draft_approval: null`.

## Customer words (Step 0b)

- `check-voc-research.ts` on `/.spec/shared/business/voc/research.md` exited 1 with `FILE_MISSING`.
- The handoff carries `no_customer_words_approval`, so prep continued instead of halting with `NO_CUSTOMER_WORDS`.
- Approval used: "operator, 2026-10-09, approved drafting without customer words for the website fixture run".
- Every spec has `inputs.voc.research_path: null` and that approval string in `inputs.voc.no_customer_words_approval`.
- Manifest `source_paths` hold the voice file only.

## Units

| unit_id | unit_type | route | batch |
|---|---|---|---|
| homepage | core-homepage | / | 1 |
| sports-injury | service-page | /services/sports-injury/ | 1 |
| summit | location-page | /locations/summit/ | 1 |
| contact | core-contact | /contact/ | 1 |

No legal pages in the IA, so no legal sources were read.

## Batching

- 4 units, `units_per_agent_per_round: 8`, so 1 batch.
- `batch-lane.ts fit` returned exit 0 (`batch=1 pages=3 size=70306`).
- The candidate was renamed to `_batch-assignments.yaml`.

## Decisions

- Homepage `inputs.sections` uses the HOME wireframe sections instead of null, because the wireframe is the structural authority (Step 2.6).
- Homepage carries the three sourced testimonials verbatim in `inputs.testimonials`, because the HOME wireframe has a testimonials section and no customer-words research exists.
- Homepage service facts are in free-text `inputs.value_proposition`, not a structured services array, to avoid duplicating IA-owned entities (Step 2.6b).
- Source USPs were restated as customer benefits from `business/info.md`. No USP was omitted.
- `primary_service` and `primary_location` come from IA page names ("Sports Injury Rehabilitation", "Summit").

## Data gaps

- No depth-field gaps for the unit types present.
- `content_research` is null on all specs because no `content_research_path` was supplied.
- The sports injury spec has no recorded treatment steps beyond evaluation, same-therapist one-on-one visits and return-to-sport testing before discharge. The what-to-expect and FAQ writers must not invent more.
