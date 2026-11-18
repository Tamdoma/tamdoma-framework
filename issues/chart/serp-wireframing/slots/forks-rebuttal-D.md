# Slot D rebuttal: serp-wireframing merged notes

Read 2026-11-15: `slots/forks-merged.md` and the cited sources.

## Positions I change

- R1. Punish defaults. I drop my "at most 1 winner" tolerance and back B's set: at least 5 usable pages on each side, 0 winners in positions 1-10, at least 60% of usable page-2 pages. Reason: a drop removes a GBP category topic from the page the profile links to, and practitioner guidance is to mention every service there (sterlingsky.ca/google-business-profile-landing-pages/). The test should be as strict as S1's wording, "absent from the winners". The drop record's four counts go in the run log for the operator.
- R2. Hero directive. I move from "none" to a narrower rule: the hero section keeps its `resolution_brief` (what the subhead and first screen must resolve) and carries no `heading_directive`, because the exact H1 lives in `meta-mapping.md`. The gate rejects a `heading_directive` on the H1 section. This gives B and C the hero brief without a second H1 owner.
- R3. Leaf order. B's point stands: readers that require briefs must not land before the producer writes them. I keep 6 leaves but reorder. The brief schema and shared reader move into `wireframe-skill-revamp`. The producer lands first, which is safe because the public markdown format does not change, so today's readers keep working. `wireframe-readers-move` and `seo-planning-narrow` then land in parallel, both blocked-by the skill leaf. Cost: readers no longer run in parallel with evidence.

## Points I think are wrong

- W1. Manifest unit status `stopped` (A,B,C). `batch-lane.ts sync` rewrites every unit's `status:` to `complete` or `pending` from the outcome evaluator (`.claude/workflow/orchestrator/parallel.md`, section Batch Scripts (Fixed Contract); `_shared/scripts/unit-outcomes.ts` `unitStatus` returns only `'complete' | 'pending'`). A hand-written `stopped` is erased at the next sync, or needs a change to the shared evaluator every batch lane uses, which the operator's "not invent new mechanisms" rules out. Do instead: my residue route. If the door's proof shows a never-dispatched unit cannot close with accepted residue, dispatch the unit and let its worker run the thin check and return `units[].result: failed` with the `THIN_READ` finding (`_shared/log-facts-contract.md`). Both stay inside existing vocabulary.
- W2. Winners as top 5 (A,C). After removing non-competitors and unusable parses, positions 1-5 often leave 2 or 3 pages. Zero of 2 is not evidence. A topic present at position 7 still ranks on page 1, so it is not punished. Do instead: winners are usable pages in 1-10 (R1).
- W3. B's per-page conditional section membership. `test-verify/scripts/check-writing-pages.ts` compares each page's markers to its spec `inputs.sections` for missing and unexpected sections, and compositions are one per template (`design-create-compositions/subroutines/prep/page-planner.md`). Conditional membership adds an optional-section state to the writer, checker, composition and build. Do instead: variation stays inside sections, and a page needing another shape uses the existing split-stem row.
- W4. C's `verified` flag on trust facts. It puts unverified claims in a file writers read, so every reader must filter. Do instead: the file holds confirmed facts only.
- W5. Parse list variants. A's "all 1-20" doubles calls against N3's 500 and parses directories. B's "model separating comparable pages" is a second classification, against the agreed single one from IA's marks. C's forum parsing duplicates `write-research-voc` (SKILL.md description). I back marked competitors in 1-20, capped in settings.

## Competing options I back now

- Depth: `word_ceiling` only. A minimum invites padding, and Google states word count is not used for ranking. C's coarse hint cannot be traced to saved counts (S5), and the unit-spec slot `target_word_count` is numeric.
- Parse list: see W5.
- Punish defaults: B's set (R1, W2).
- Stopped pages: the existing residue route (W1).
- Homepage stem: always a `home` stem. `sections: null` keeps a second format alive in `check-writing-pages.ts` and `core-homepage.md`, against S16.
- Hero directive: brief yes, heading directive no (R2).
- Shared reader home: `_shared/libraries/wireframe/` with a thin CLI, the home the framework uses for multi-reader parsers (`_shared/libraries/meta-slice`, `schema-plan`, `landing-census`). Low stakes: a skill-owned script also has precedent (`parseIaRows`).
- Media SEO: no. All four slots dropped media counts, so wireframes hold no image slots for SEO planning to map. Slots are assigned in design, after seo-planning in every blueprint, and alt text must describe an image that is unknown at that phase (Google image guidance, from memory, not opened today). Alt rules belong where the slot gets its photo.
- Link map: none. `content-cluster-map.md` has no skill reader, and write-content's `internal_links` come from IA (`extract-unit-specs.md`). Extra contextual links belong in the IA page plan, not in a second owner.
- Leaf split: 6, in the R3 order. B's 2 leaves hold several outcomes each (S12).

## Missing pitfalls

- M1. Phase ids after the three-phase split. Mid-build projects must rerun wireframing (S16) and their state names the phase `wireframing`. Removed by: keep `wireframing` as the run phase id and add `wireframing-prep` and `wireframing-finalize`, the pattern in `parallel.md` ("Every parallelizable blueprint phase is three phases").
- M2. Path layout mismatch that exists today. The producer writes `output_path/wireframes/<stem>.md` (`arch-create-wireframe/kit/process-wireframing.md` Step 6), while write-content globs `wireframes_path + "/*.md"` without recursion (`extract-unit-specs.md` Step 2.6). Removed by: the shared reader owns the path. Leaf criterion: a fixture in the producer's real layout passes write-content prep.
- M3. C's "named disclosure without text stops the page" needs a route. Under W1 it is a failed unit whose residue is recommended `fix`, never `harmless`. Without that, it becomes a second stop mechanism.
