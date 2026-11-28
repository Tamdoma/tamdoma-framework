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

### 2026-11-25 correction after the re-audit against main (A, under autopilot; signposts 2a and 3a of 2026-11-25)

Main moved since the 2026-11-22 drafts (HEAD bc8ea67550; extract-unit-specs.md changed in 0b6dec6a4b, b7f09f8b08, 48a475a66d, c426298bef; writers-write-the-spec-sections landed). A's corrections, each keeping the result locked above:

- `trust_facts` is not a spec key (extract-unit-specs.md writes `trust_signals`); the named keys are the ones prep writes today: `business.*`, `team`, `location_details`, `offices`, `primary_service`, `primary_location`, `support_contact`, the legal-page record fields `business_address` and `contact_email`, `purchase_facts`, and every `seo.*` key (`seo.keywords` included: the model copies it from `meta-mapping.md` like `title` and `description`). Path keys `product_record_path` and `legal_source_path` stay: they point at the home and copy nothing.
- write-content units have no `context_paths` (init-manifest.md writes `source_paths` only; batch-lane.ts writes none), so "never `context_paths`" is dropped as moot. `unit-outcomes.ts` `inputPathsOf` hashes `spec_path` and `context_paths`; criterion 2 holds as long as record paths stay out of that list.
- writers-write-the-spec-sections moved the hero form into `write-content/libraries/writer-brief.md` § 4 ("the H1, which is `inputs.seo.h1` word for word") and added `check-writing-pages.ts` `heroH1Issues` (commit 3724e308af). Both join Owned; the hero keeps its other fixed lines.
- `PRODUCT_RECORD_MISSING` has no script emitter: prep emits it from extract-unit-specs.md prose. It stays there.
- The read gate admits exactly the union of the handoff work items' `source_paths` (`hook-state-tracking.ts` declared-output authority, `read_business_paths`), and repair units already carry `source_paths` (batch-lane.ts), so criterion 3 needs only the `batch.reads.repair` read list and the new record entries. Charting proof 2026-11-25: `bun test ./.claude/hooks/tests/business-read-guard.test.ts` 4 pass, including "subagent Read of a listed source_paths file is allowed".
- The recordings and their recapture commands are listed in each fixture README (`client-voice-spine/website/README.md`, `local/README.md`, `ecommerce/README.md`) with the files whose change triggers a recapture; the leaf re-records every case whose trigger it touches. Ecommerce captures run on a clean committed tree, one after another (ecommerce README).
- N2 is a `by: standing` grant entry under the 2026-11-23 3b answer (report-owner-sweep/forks/signposts.md `## Needs`, door's reading).

### 2026-11-25 correction after the leaf review (../slots/leaves-2026-11-25-review-B.md B5 to B8, slots/leaves-2026-11-25-review-C.md C4 to C6)

A's corrections under autopilot (signpost 3a):

- Keys (B5, C4): `primary_service` and `primary_location` are IA display labels the writer may not derive itself (`kit/contracts.md` Forbidden Reads, `writer-brief.md` §§ 4 and 5 town pages), not record copies, so they stay. The legal-page copies go: `legal_source` (the legal file verbatim), `privacy_context`, `effective_date`, `business_address`, `contact_email`; `legal_source_path` set and listed in `source_paths` becomes the verbatim signal, `LEGAL_SOURCE_EMPTY` stays at prep. Criterion 1's fixture includes a legal unit.
- One path list (B6): prep writes the unit's record paths as one pointer list in the spec; `init-manifest.md` and `batch-lane.ts` `reconcile --add` (which reads only the spec) both copy it into `source_paths` after the voice sources. `batch-lane.ts` create and rewrite forward manifest rows and need no change. `carrySpec` stops requiring `inputs.seo` as well as writing `h1`.
- No `meta-mapping.md` in `source_paths` and no fit criterion (C6, supersedes the 2026-11-22 leaf-review bullet that added them): after both leaves the writer page carries no H1, the spec holds no `seo.h1`, and `heroH1Issues` and rule 11 are gone, so the writer has no output that needs the H1 text, while `write-batch` Turn 1 reads every `source_paths` file whole (the fixture plan is 39,888 bytes). `batch-size-fit.ts` `fitSlot` measures rendered handoff bytes, not files read, so the fit criterion could not catch the read growth it was meant to bound.
- Model-facing instructions and tests that state the old contract join Owned (B6, B7): `writer-brief.md` §§ 5 and 7, `write-batch/SKILL.md` `## Work`, `targeted/{missing-sections,violations,rendered-review}.md`, `lanes/website.md` `## Input`; `capture-website.ts` `rewrite` case (reads `inputs.seo.title`), `website-rewrite.test.ts`, `website-writer-voice.test.ts`, `website-writer-context.test.ts`, and the `client-voice-spine.test.ts` stage 3 `source_paths` and `WEB_UNDECLARED` assertions (the negative read uses a business file outside `source_paths`).
- Captures (B8, C5): `capture-verify.ts` (`verify/website`) joins the re-record, since stage 6 requires `review/website`, `verify/website`, `website/refine` and `website/repair` recorded no earlier than `website/happy`. Every driver refuses a dirty worktree (`createReplayConsumer` `DirtyWorktreeError`) and writes its recording back, and refine, repair, review and verify read the new happy recording, so the captures run one after another in README order, each committed before the next: the independent cases, then the refine and repair inputs rebuilt from the new happy homepage, then refine+repair and the website review, then verify. "Side by side" is withdrawn.
