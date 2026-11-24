# Rebuttal B, thin-and-geo-templates, 2026-11-22

Read: forks-merged.md only. Prefixes: `S/` = `.claude/skills/`, `T/` = `.claude/hooks/tests/`, `FX/` = `.claude/hooks/tests/fixtures/`. Code read on framework main at HEAD today.

No disagreement: Baseline, Q1, Q5, Q7, the Proof lines, and every fork line not named below.

## Where slots differ

1. Q2, A's lender read (b): disagree. Once the stem is not shared, the borrowed read gives a geo page only a citation. Sections come from the stem. `S/arch-create-wireframe/scripts/plan-units.ts` `evidenceOf` copies `read` and `borrowed_from` and nothing else, and a borrowed read is never a unit (`ownRead` in the same file). Keeping it keeps `borrows`, the stamp, `borrowOf` and two mismatch checks for a citation of another page.

2. Q2, C's cost "geo pages lose borrowed `punished_bans`": overstated. `S/arch-create-wireframe/scripts/wireframe-scripts.ts` `borrowCandidates` only takes pages whose evidence is `facts_only` with reason `captcha_skipped` or `unread`. A geo page with a borrowed read has evidence kind `read`, so it gets no borrowed ban today. `S/arch-create-wireframe/subroutines/finalize/pool-stems.md` (the `punished_bans` rule) limits picks to "the stem's own-read pages". LOW: `assemble-wireframes.ts` `readOf` may still accept a pick on a borrowed-read route. If it does, the loss is a path the guidance tells the model not to use.

3. Q2, fixed geo list (C) vs model-picked skeleton (B): I keep the model pick.
   - A fixed list is what #797 is about: a section list that does not fit what the page has. Towns differ in fact count (PF6 in my map), so a list fixed for every site and town brings thin sections back.
   - "Which sections apply" is a model's choice under the standing design line on what a script may decide. The model sees each area's fact rows and records its reason in the sidecar.
   - No cost difference in proof. Both change model-facing text in `section-skeleton.md` or `section-patterns.md`, so both need the same stage 6 re-record.
   - Per walk, the pick is one stem inside the finalize session that already runs.
   - If the operator wants the same geo page on every site, that is the operator's list (my Q3), not the door's.

4. Q3, A's build-level swap (b): disagree with the build owning the switch, accept its saving.
   - The saving fits inside (a): a component's declared state may name the shared `section-note` component, so the library shows that specimen once.
   - Under (b) the count rule lives in two places: the build's swap and each overriding component. The walk already needed two overrides (trust-signals, one-question FAQ, `_component-notes.md:113-114`). The build would have to read each override from the map, which is option (a) with an extra step.
   - 6a says port from the walk. The walk put the fallback in the components: eight section components fall back to `SectionNote.astro`, and `SectionTrustSignals.astro` has its own.

5. Q4, no gate (A leaned): disagree. `S/_shared/scripts/family-membership.ts` `resolveFamilies` passed all 49 files (#805 Observation), 38 of them SERVICE-LOCATION, so the geo stem does not touch that case. A repair agent writes template files without the planner, so prose in `page-planner.md` `### Step 2b` cannot stop it. The check has one right answer and costs one comparison per member in a script that already loads both sides. Note: the seed's "fails the composition gate" is Expected behavior text, not the operator decision, so this stands on merit, not on a lock.

6. Geo leaf free (C) vs paid (B): the switch cannot land free with the spine green. `T/ia-spine.test.ts` `replayFrom` does three things on the Buffalo case:
   - runs the current `plan-units.ts` and expects `route-facts.yaml` to equal the recording. After the switch 16 geo pages change from `stem: location` to `stem: service-area`.
   - copies the recorded sidecars from `FX/ia-spine/wireframes/buffalo/`. They hold four stems (`home`, `location`, `service`, `service-location`).
   - assembles. Every route must sit in exactly one sidecar (`pool-stems.md`), so assembly fails for the geo routes.
   A script may regenerate `route-facts.yaml`. The sidecars are model output and are re-recorded, never hand-patched (standing design, recorded-output line). The resolver is shared code, so there is no frozen legacy input to keep the old stage on, unlike K1's free leaves. C's own split still has a `geo-and-thin-rerecord (N2)` leaf, so the only question is order: the re-record lands with the switch, not after it.

7. Review-reading as its own leaf (C) vs inside the thin leaf (B): I change my position and accept C's split, narrowed.
   - Reason: actual dependencies. The only part that depends on review-by-template is `data-state` joining `structure_signature` in capture code that review-capture-by-unit owns. Inside L4 it makes the whole thin leaf wait on that open leaf.
   - The separate leaf holds only that capture change. No change to `finished-site-review.md` inputs is needed (Q5a), so it adds no re-record of its own.
   - L4 then depends on N3, N2 and K1's `page-data-derivation` only. Until the small leaf lands, the review sample can miss thin members. L4 states that as unproven.

8. #818 one free leaf (C, A) vs script side plus paid guidance side (B): disagree with one free leaf.
   - Rule 13 and Rule 16 live in `S/design-create-compositions/kit/contracts.md`, which the composer model reads. `FX/composition-spine/recordings/finalize/output`, `landing/finalize` and `FX/apply-change-routes/recordings/compositions` quote `propsSource` text.
   - K1's own taken design says the same: "Model-facing guidance (... the `design-create-compositions` files) changes only in the paid switch leaf" (`issues/chart/page-data-by-script/forks/page-data-design.md`, `### 2026-11-22 correction after the final-shape check`, Q6 shape readers).
   - Free part: the schema's canonical binding kind and the list builder script, proven on K1's Buffalo snapshot. Paid part: the contract text and the removals of `propsSource`, `canonical_section_props` and `service-area-framing`.

## Merge wording

- Pitfalls, "composition stage 10 by K1's `page-data-spine-rerecord` (B)": my point was two different stage sets. K1's leaf re-records stage 10. This chart's guidance changes re-record stage 2, `page-planner`, `design-compose-batch` and `finalize`. They are paid once only if this chart's guidance leaf lands before K1's re-record.
- Q4 b, "Paid composition re-record": the recording it needs is `FX/composition-spine/recordings/page-planner/` (revision `f261f9b3`, 2026-11-17), since only `page-planner.md` `### Step 2b` changes.
- Q6 a, "Removes ... (B; A, C low confidence)": A's check at the top of the merge confirms no file under `S/dev-build-astro` names `propsSource` or `canonical_section_props`. My remaining low-confidence point is narrower: how framing reaches the built page today. I read it as props the composer copies by hand (`S/design-create-components/libraries/canonical-sections/service-area-grid.md` `## Purpose`: "hydrated into section `props` during composition-map creation").
