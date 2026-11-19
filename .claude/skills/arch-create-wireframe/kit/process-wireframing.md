---
version: "3.0.0"
skill: arch-create-wireframe
purpose: Scope-agnostic wireframing process (local, national, e-commerce)
---

# Wireframing Process

Wireframing runs as three blueprint phases, all `checkpoint: false`:

| Phase | Skill | Route | Work |
|---|---|---|---|
| `wireframing-prep` | arch-create-wireframe | `prep` | `prep/plan-units` |
| `wireframing` | arch-template-build-batch | batch | `patterns/topic-card`, one card per read |
| `wireframing-finalize` | arch-create-wireframe | `finalize` | `finalize/pool-stems`, `finalize/section-traceability`, `finalize/wireframe-merge` |

Route `default` runs prep, then every unit inline, then finalize, in one session.

Scripts write every evidence file, brief and stem list. The model writes only the cards (one per read) and the sidecars (one per stem). Shapes are in `kit/contracts.md`.

## Prep

Follow `prep/plan-units`:

1. Build the evidence: parse list, content parsing, digests, evidence check.
2. `plan-units.ts` writes `E/route-facts.yaml`, `E/units/<read>.yaml`, the manifest and `_batch-assignments.yaml`.
3. `batch-lane.ts fit` checks the batches.
4. The log records `coverage: complete` when every prep file was written. The blocking `prep-evidence` gate runs with the run's gates. Its `DISCLOSURE_TEXT_MISSING` findings reach operator triage as gate findings (`fix` or `good enough`), never as log residue. `OVERRIDE_STALE` halts.

Units are reads, whatever their usable page-1 count. `READ_NOTE` lines carry that count as a note. Pages sharing a read share one card. CAPTCHA-skipped, unread and read-less pages are facts-only and never gate findings.

## Units

Each `read-card` unit reads its unit input and writes `E/cards/<read>.yaml` per `patterns/topic-card`: the evidence call `{use: sections | facts_only, rationale}`, one topic per distinct subject in the digest headings on a `sections` call, one topic per lock.

## Finalize

Follow `finalize/pool-stems`, then `finalize/section-traceability`, then `finalize/wireframe-merge`:

1. `pool-cards.ts` writes `E/topic-map.yaml`. `count-topics.ts` writes `E/counts.yaml`. `borrow-candidates.ts` prints the `BORROW_CANDIDATE` lines.
2. The model writes one sidecar per stem: routes, blocks, sections with hosted topics and resolution briefs, borrowed-ban picks with rationales, omission waivers. Stems whose pages have no read with a `sections` call follow `definition/section-skeleton`.
3. `assemble-wireframes.ts` writes stem lists, stem briefs and page briefs, applying overrides, lock outcomes and borrowed bans.
4. `verify-section-traceability.ts` must PASS.
5. `_wireframe-notes.md` is written once.

## Validation

### Structure

- [ ] Every stem list is a numbered `## Sections` list of kebab-case ids with no embedded metadata
- [ ] No element lists, word counts or paragraph mandates in any stem list
- [ ] A `home` stem exists

### Evidence

- [ ] Every read has one card with a `call`, every card topic hosted or waived
- [ ] Every page with a read or route facts has one page brief naming one stem
- [ ] Every kept lock names a host section, every dropped lock has its waiver or operator entry
- [ ] Every stem holding a `city_service` page or a page with an area holds `local-area`

### Scope

- Local: location and service stems hold location and service sections (`location-details`, `service-intro`, `cta-banner`).
- National: solution stems hold capability sections, resource stems hold body sections.
- E-commerce: product stems hold `product-detail`, category stems hold browsing sections (`product-card-grid`, `category-sidebar`).

### Traceability

- [ ] Every stem list has a sidecar, and its sections equal the sidecar's sections
- [ ] Every `source_tier` is in the closed list and every source resolves
- [ ] The traceability gate passed
