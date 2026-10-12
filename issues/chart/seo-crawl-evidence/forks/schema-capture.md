# Schema capture

## Question
Q1. Capture structured data through an approved, versioned Screaming Frog profile and detailed exports, or a separate structured-data collector?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md) Taken 2a (writer outputs paired with readers on one shared schema, checked before merge), 3a (fakes of pinned outside tools replay recorded real answers; what a recording cannot prove gets a real test at its owning chart), 4a (check what exists outside the route before any real change)
- Human-only prerequisite if a setting has no CLI option: operator saves and installs the profile (owner pending)

## Findings
- Live crawl sets `structuredDataExtraction` to `not_captured` unconditionally `integrations/seo-spider/shared.ts:590`, `:690`; ingest suppresses schema findings unless captured `spider-findings-ingest.md:86`, `:109` (A,B).
- Exports include only the structured-data summary tab `shared.ts:144` (B).
- better-than-training: Screaming Frog configuration guide, 2026-10-12: extraction is off by default and configured per format (JSON-LD, Microdata, RDFa) (B).
- better-than-training: Screaming Frog general guide, 2026-10-12: settings without CLI options need a GUI-saved profile transferred to the machine (B).
- Flipping the manifest label alone would invent evidence (B). Distinguish disabled, enabled with zero schema, and schema present (B).
