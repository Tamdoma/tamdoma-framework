# Spec fact copies

## Question

Q1. What happens to record facts copied into unit specs (#819), and to the writer page's H1 copy (#832 end state)?
- (a) Specs stop holding record facts and the writer reads the record paths; writer page carries no H1; one paid leaf.
- (b) Keep copies; prep re-specs from records before every write.
- (c) Free groundwork leaf plus a paid re-record leaf.

### Carries

- Signposts 1a ("stored downstream copies (unit-spec fact copies, H1 copies) are deleted"), 5a (paid re-record in its own leaf), need N2.
- forks/h1-home.md `## Taken`.

## Findings

Merged notes F3; rebuttals B (M3, 1, 3), C (1, 3).

- Spec fact keys are model-written free form (`extract-unit-specs.md` Steps 2, 3, 5; `location_details.google_rating` in no contract) (B). Re-deriving by script is impossible (B,C).
- `businessReadDecision` admits reads listed in `read_business_paths`, built from `work.items[].source_paths` (B M3, C 3). No hook change is needed for writers to read records.
- `unit-outcomes.ts` `inputPathsOf` hashes `spec_path` and `context_paths`, never `source_paths` (C 3), so a record change does not mark every unit pending.
- Routes that read a spec without prep: `write-content/subroutines/targeted/` `missing-sections.md`, `violations.md`, `rendered-review.md`, write-batch `repair` (B 3).
- Buffalo `lockport.yaml` leaked "Rated 5.0 on Google" through `inputs.seo.description` (C 3).
- Model-facing inputs changed: `extract-unit-specs.md`, `kit/contracts.md`, unit templates, `write-batch/SKILL.md`, `lanes/website.md`; recordings that go stale: client-voice-spine website, local and ecommerce prep, write and review stages (B,C).

## Taken

A's pick under autopilot, 2026-11-22, by signposts 1a and 5a. Proposed final shape, checked by B and C before it stands.

- Q1 (a), one paid leaf behind need N2, blocked by the H1 leaf of forks/h1-home.md. Specs stop holding model-written record facts (`business.*`, `team`, `location_details`, `trust_facts` and any other free-form fact key) and `seo.title`, `seo.description`, `seo.h1`; the record paths a unit needs go into its `source_paths`, never `context_paths`. Script-carried blocks with a literal source stay (`area_facts`, `reviews`, `purchase_facts`, `offices`). The writer page carries no `#` H1; `carrySpec` stops writing `h1`; review rule 11 and the hero-H1 line in `check-writing-pages.ts` `structureIssues` go. The client-voice-spine stages whose model-facing input changes are re-recorded once under the leaf's grant. Rejected: (b) leaves stale copies that the no-prep routes read and contradicts 1a; (c) the groundwork itself changes recorded-stage input.
- Open for the leaf's plan: `init-manifest.md` `REWRITE_SOURCES_CHANGED` compares `inputs.voice.sources` with `source_paths`; record paths must not trip it (B LC). Writer input grows by about 7 to 10 KB per unit; `batch-lane.ts fit` must pass on a Buffalo-sized batch (B,C).

### 2026-11-22 correction after the final-shape check (../slots/final-shape-B.md D7, ../slots/final-shape-C.md 3)

A's corrections under autopilot:

- `offices` and `purchase_facts` are model-written too (B D7, C 3), so they go with the other fact copies; their records join `source_paths`. `check-purchase-facts.ts` (a copy comparison) is deleted; the `PRODUCT_RECORD_MISSING` admission halt stays. Only `area_facts` and `reviews`, written by scripts, stay in specs. Review rule 10 and the `ecommerce/*/03-review` recordings join the re-record.
- `write-batch/SKILL.md` `batch.reads.repair` adds `source_paths`, and `batch-lane.ts` `reconcile --add` copies a unit's record paths into `source_paths` (C 3).

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md S2 to S4, ../slots/leaves-review-C.md specs-hold-no-copies)

A's corrections under autopilot:

- The writer reads its page's H1 from the plan, its one home: `meta-mapping.md` joins each website unit's `source_paths`, and the fit criterion includes it (B S4).
- `REWRITE_SOURCES_CHANGED` is prose in `init-manifest.md` only, so no criterion rests on it. The prose stops counting record paths as voice sources, and the reviewing seat reads it (B S2).
- The fit criterion names its size: 133 units, each with its record reads and `meta-mapping.md` (B S3).
- Owned widens to the `From Unit Spec`, `Forbidden Reads` and `Step 1` sections of `subroutines/units/*.md`, `init-manifest.md` and `ia-spine.test.ts` stage 8 (C).
