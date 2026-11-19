# Design: page-sources-follow-the-office

## Binding decisions, verbatim

Copied from the chart `issues/chart/place-pages/`. Seed-decision Taken sections are copied whole. A's picks and corrections are A's under the operator's full-autopilot grant, never operator words.

### Seed decision #710 (issues/chart/place-pages/forks/seed-decision-710.md, Taken)

#### Operator decision (Ivan Juras, 2026-11-19)

Operator constraint: the most elegant fix that does not complicate the process (no extra phases, steps, files, operator work or stem growth) while making every page's sources its own office's records and reads.

Implement O1: assembly derives each page brief's section source from the page itself, with two small script changes. The sidecar source becomes the stem's reason (stem brief only); a page brief source is computed, never copied:
1. `plan-units.ts` writes `office` for every local route: its own `office`, else its landing's `offices[0].office`, else its parent's.
   ```ts
   const officeOf = (e: PlanEntry): string | undefined =>
     e.office ?? e.offices?.[0]?.office ?? (e.parent === undefined ? undefined : officeOf(entryOf(e.parent.route)));
   ```
2. `assemble-wireframes.ts` `pageSection` (line 149), with the page's `office` passed in `PageView`:
   ```ts
   const pageSource: Source =
     section.source_tier === 'client_fact'
       ? { kind: 'client_fact', ref: view.office === undefined ? section.source_name : section.source_name.replace(/^locations\/[^/]+\//, `locations/${view.office}/`) }
       : section.source_tier === 'default' ? { kind: 'default', ref: section.source_name }
       : (required[0]?.source ?? { kind: 'default', ref: section.id });
   ```

Contract (`kit/contracts.md`): §Route Facts, `office` is set on every local page (rule above). §Briefs, new paragraph: assembly derives a page brief section `source` from that page (consensus/rare/lock: the source of the section's first required topic on that page, else `{kind: default, ref: <section id>}`; client_fact: the sidecar ref with the `locations/<segment>/` replaced by the page's office; default unchanged). §Local Area: the sidecar writes `locations/<office>/geo-areas.md` literally. §Source Tiers `default`: a library section id, or in a page brief the section's own id.

Gate: no new check, since the wrong state can no longer be produced. Two acceptance edits in `resolve`: page-brief `default` may resolve to the section's own id; a stem-brief ref with `<office>` resolves once per office of the stem's pages.

Tests: `.claude/hooks/tests/ia-spine.test.ts` stage 6, add a two-office-one-stem hand set asserting every page brief section names only its own read and `locations/<own office>/`. Recorded Buffalo replays (`wf-c1`, `wf-c5a`, `wf-c5b`) may need recapture if they compare `route-facts.yaml` (unverified).

Risks: R1 a landing with several offices makes `offices[0]` arbitrary (`ia-plan.ts:349` allows it; occurrence unverified). R2 `hasRouteFacts` (`wireframe-scripts.ts:84`) keys on `office`, so a read-less landing would newly get a brief. R3 existing projects must rerun `plan-units.ts` (effect on finished units unverified).

Not in scope: O2 (split stems by office) and O3 (gate-only check), and the follow-ups in R4: `assemble-wireframes.ts:138` stamps the stem tier on every page topic; topic waivers match text across all reads (`verify-section-traceability.ts:175`); a sidecar `resolution_brief` can name one office; write-content Step 5b picks "the location it serves" in prose (`extract-unit-specs.md:762`) and should read the page's office from the same route-facts field.

Done when: Per `kit/contracts.md:200`, each page's `local-area` source is its own office's `locations/<office>/geo-areas.md`, and pooled consensus/rare sources do not name another office's read.

seed decision from Tamdoma/tamdoma-framework#710, taken at import on 2026-11-19, not asked, decided by ivanjuras

Correction 2026-11-19 (A's, under the operator's grant of 2026-11-19T01:23:02Z "if you find holes in my decisions, you can fight it and come up with better solutions"; finding by B, C, D, forks/office-source.md): in `pageSource`, a `client_fact` section whose sidecar ref starts `locations/` on a page with no `office` stops assembly with `EVIDENCE_STALE` naming `plan-units.ts`, instead of copying the sidecar ref; other refs keep the locked fallback. A stem-brief ref with `<office>` on a stem whose pages hold no office reports `SOURCE_UNRESOLVED`. Reason: the locked fallback reproduces the wrong-office ref on stale route facts and the gate passes it.

### Office source joins (#710) (issues/chart/place-pages/forks/office-source.md, Taken)

A's picks under full autopilot, 2026-11-19, not operator words.

1. 1a, a correction to the #710 lock under the operator's grant (recorded in seed-decision-710.md Taken). Reason: the locked fallback reproduces the reported defect on the path that exists today (stale route facts); fail loud (signposts 7a). Rejected 1b.
2. 2a, lock as written. Reason: no shown case; 2b with 1a stops correct plans. B, C dissent kept.
3. 3a. Reason: 3b re-creates the literal-`<office>` stem fallback. D dissent kept (more local pages get facts-only briefs; recorded brief counts move by script output).
4. 4a. `PageBrief` gains `office`, written by assembly from route facts (the #710 leaf owns it); prep and carry read it from the joined route view. Rejected 4b: a new input file, or a second copy of `officeOf`.
5. 5a. Off route with B's consequence recorded; owner: the #710 Not in scope list, unseeded.

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B): the halt gets its own message naming `plan-units.ts`; the `staleEvidence` helper's "rerun pool-cards.ts and count-topics.ts" text does not fit it.

### Recordings and split (issues/chart/place-pages/forks/recordings-and-split.md, Taken)

A's picks under full autopilot, 2026-11-19, not operator words.

1. #710, #709 and #711 leaves regenerate script output by running the scripts (`plan-units.ts` route facts, assembly briefs) and make stage 6 formally stale by the README's literal trigger (plan-units output, kit/contracts.md and section-patterns.md prose). Effect on the model stage, investigated: pool-stems sees `office` on more pages and the §Local Area literal `<office>`; assembly maps any `locations/<segment>/` to the page's office, so recorded sidecars stay valid inputs; `child-links` is operator-only and no recorded case enables it. The re-record is deferred to claims-need-a-record, whose state gains blocked-by on the three leaves (C dissent kept). The #719 leaf re-records client-voice-spine local from S4 and SAB S2 under its own grant and waits for the operator's approval of that grant.
2. Four standalone issues, one leaf each: `page-sources-follow-the-office` (#710, no blocked-by); `page-briefs-name-their-area` (#709, blocked-by page-sources-follow-the-office: its topic takes the section source that leaf computes); `child-links-from-the-tree` (#711, blocked-by page-plan-carries-identity for `tree_parent`, `name`, `keyword`, and page-sources-follow-the-office for `PageBrief.office`); `area-facts-follow-the-place` (#719, blocked-by page-sources-follow-the-office and page-briefs-name-their-area for `office` and `area` on the brief).

Correction 2026-11-19 after the final-shape check (A's under autopilot; slots/final-check-{B,C,D}.md):
- 1 (B, C): client-voice-spine `local/inputs/wireframes/` and `sab-inputs/wireframes/` hold flat stem lists with no page briefs, route facts or page plan, and `capture-local.ts --from` only resumes an interrupted run (C). The #719 leaf rebuilds those wireframe inputs in the current layout by running the wireframe scripts on synthetic inputs (free), then recaptures both cases from S1 under its grant (paid, waits for the operator). D said M10 holds; this correction rests on the B and C file facts.
- 1 (C): when #710 and #709 regenerate Buffalo stage 6 script output, `wireframes/buffalo/first/` regenerates alongside `run/`, or the stage 6 and 9 first-round checks fail.

Correction 2026-11-19 after the second check (A's under autopilot; slots/final-check-2-{B,C,D}.md). These narrow or revert earlier corrections and add no mechanism:
- 1 (C): the #719 fixture rebuild covers `local/inputs` and `local/sab-inputs`. Each gets a tree-form `ia.md`, a stamped `page-plan.yaml`, synthetic sidecars and the wireframe script outputs, and `capture-local.ts` passes `page_plan_path` to both cases. Sidecars are hand-written synthetic inputs, never recordings (B).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the office join is mechanical with one right answer (plan entries and the locked `officeOf`), so it is proven by the leaf's own hand sets with deliberate breaks, red first. A missing office on a `locations/` ref stops loud (signposts 7a). `plan-units.ts` output and `kit/contracts.md` §Local Area are stage 6 model-facing inputs by the fixture README's literal trigger (`.claude/hooks/tests/fixtures/ia-spine/README.md` Stage 6), so stage 6 becomes formally stale. claims-need-a-record (wireframe-brief-control, waiting on its grant) re-records stage 6 for all three cases and is blocked by this leaf (forks/recordings-and-split.md 1, C's dissent held below). Recorded script outputs are regenerated by running the scripts (signposts 4a). No paid call.

## Held disagreements

- not a decision, the decision stands. Against forks/recordings-and-split.md 1. C: this leaf changes recorded `route-facts.yaml`, which the stage 6 replay compares by value, so it needs its own Buffalo stage 6 re-record rather than the deferral (slots/map-rebuttal-C.md K5). State: settled by A's pick, dissent standing.
- not a decision, the decision stands. Against seed decision #710 R1 (`offices[0]`). B, C: on a landing with two same-city offices, the second office's children cite the first office's `geo-areas.md` (slots/map-rebuttal-B.md K2 Q2). State: settled by A's pick (forks/office-source.md 2), dissent standing.
- not a decision, the decision stands. Against forks/office-source.md 3. D: keeping `hasRouteFacts` on `office` gives every local page a page brief and moves recorded brief counts (slots/map-rebuttal-D.md). State: settled by A's pick, dissent standing.

## Leaf architecture

Owned surfaces: `.claude/skills/arch-create-wireframe/scripts/plan-units.ts` (pages map, `officeOf`), `scripts/assemble-wireframes.ts` (`PageView`, `pageSection` source, the stale-office halt with its own message, the `PageBrief` literal), `scripts/verify-section-traceability.ts` `resolve` (the two locked acceptance edits and `SOURCE_UNRESOLVED` for a `<office>` stem ref on a stem with no office pages), `.claude/skills/_shared/libraries/wireframe/wireframe.ts` (`PageBrief` type and `PAGE_BRIEF` strict shape gain optional `office`), `kit/contracts.md` §Route Facts, §Briefs, §Local Area and §Source Tiers, stage 6 cases in `.claude/hooks/tests/ia-spine.test.ts`, and the regenerated script outputs under `.claude/hooks/tests/fixtures/ia-spine/wireframes/<case>/run/` and Buffalo `first/`.

Interfaces: route facts `office: string` on every local page. `PageBrief.office?: string`, equal to route facts `office`, absent when route facts have none. Page brief section `source` as the lock's `pageSource`, except a `client_fact` ref matching `^locations/` on a page with no office, which stops assembly.

Exclusions: `area` and the area topic (page-briefs-name-their-area); child links (child-links-from-the-tree); write-content Step 5b and the allocator (area-facts-follow-the-place); the lock's Not in scope items, O2, O3 and R4 (forks/seed-decision-710.md), and the one-office sidecar `resolution_brief` after #713 (CHART.md Off route).

State changes and consumers: `wireframe-scripts.ts` `hasRouteFacts` and `hasBrief` key on `office`, so every page with an office gains a page brief; a page with no own office, no `offices[]` and no `parent` keeps the stem brief (lock R2, kept by forks/office-source.md 3). `_shared/libraries/wireframe/wireframe.ts` `joinRoute` and `read-wireframes.ts` carry the page brief to write-content prep, and `write-content/scripts/carry-wireframe-briefs.ts` reads `view.page_brief ?? view.stem_brief`. Open for the plan: confirm the joined view exposes `office` to prep without a carry change. `ia-spine.test.ts` stage 6 compares recorded `route-facts.yaml` by value, and `[wf-c4a-recorded]` and `[e2e-c2]` seed assembly from Buffalo `first/`, so both sets regenerate. page-briefs-take-the-stem-brief (#713, at merge) and override-keys-name-sidecar-sections (#714) also edit `pageSection`: rebase only, no blocked-by. Open for the plan: which existing projects' finished units change when `plan-units.ts` reruns (lock R3).
