# Readers, SEO planning and leaf split

## Question

### Q1. Which downstream readers change, and how does each read the new fields?

S6/S16: every reader reads only the new format; mid-build projects rerun wireframing. Known readers (forks/wireframe-unit.md Findings): the section-contract hook, write-content unit-spec prep (pseudocode Step 2.6, no script), and by grep design-create-components section extraction, design-create-compositions, dev-build-astro, arch-template-build-batch, design-compose-batch, write-draft-landing-copy, write-review-copy `check-review-edit.ts`, design-satellite-homepage, test-audit-deliverable architecture rules, test-verify. ia-skill-revamp leaves IA's Page Summary, per-page sections, Page Details and `business-type` values (`PLB`/`SAB`) for the wireframing leaf to move (`issues/open/ia-revamp/ia-skill-revamp/design.md` Leaf architecture). Which readers must change, which only need a check, and is a shared parse script (framework pattern) the way readers take the fields?

### Q2. What does SEO planning become?

Intake: SEO planning never adds, deletes or renames wireframe sections; it produces titles, H1, meta, schema plans, media SEO for wireframe image slots and a core internal link map. URL slugs stay on the landed URL Rule (operator, ia-revamp intake). Today `test-audit-technical-seo` planning reads only IA and writes `meta-mapping.md`, `schema-recommendations.md`, `content-cluster-map.md`. FAQ rich results no longer show (Google search updates, May 2026, map W13). Options: read wireframes for schema and media; stay IA-only with H1 added; leave as is.

### Q3. What old pieces go, and how is the work split into leaves?

Map W15: replace WebSearch competitor discovery and the 3-per-template cap, degraded/domain-only success, expert citations as section sources, the homepage exclusion, IA Sections extraction, `ia-sections.yaml`, the `ia_extraction` tier, `ia_gap`; keep ids, hook, sidecar, waivers, traceability script and fixtures, batch model, targeted route, pattern libraries as id vocabulary. S12: fewest leaves with one checkable outcome each, parallel where independent; last step an end-to-end test on all three site types (S20) including one page added through IA's `targeted/apply-change`. The IA spine (`issues/chart/ia-revamp/CHART.md` `## Spine`) leaves a wireframing stage to this chart. Propose the leaves, their order and which own the spine stage.

### Carries

- Same carries as forks/wireframe-unit.md.
- Merged map W12-W15.
- Operator lifecycle note: lifecycle slot A `claude-opus-5-5` high; slot B "Sol 6.1" for the whole epic.

## Findings

Exchange 2026-11-15: blind notes slots/forks-{A,B,C,D}.md, merged slots/forks-merged.md, rebuttals slots/forks-rebuttal-{B,C,D}.md. Today write-content globs `wireframes_path/*.md` without recursion while the producer writes `output_path/wireframes/<stem>.md` (D M2). `content-cluster-map.md` has no skill reader; write-content prep emits `internal-links.yaml` from IA (`extract-unit-specs.md` Step 6) (C,D). Image slots are assigned in design, after seo-planning in every blueprint (C,D).

## Taken

A's pick 2026-11-15 (autopilot; S6, S11, S12, S16):

- Q1 one shared reader: `_shared/libraries/wireframe/` plus a thin CLI in `_shared/scripts/`, precedent `_shared/libraries/landing-census` + `_shared/scripts/read-landing-census.ts` (C,D). It owns the path layout and the join of stem list, briefs, sidecar and locks. Deterministic readers call it; prose readers get the joined view through the unit spec (B). Must change: write-content prep Step 2.6 and Step 5b and the homepage unit, `check-writing-pages.ts`, write-review-copy review criteria, compositions `page-planner` and `check-candidate-bindings.js`, dev section root id, the test-audit-deliverable architecture rule pack, `skill-dependencies.yaml`, IA Page Summary / per-page sections / Page Details and the `business-type` value move, the role enum. Check only: the hook, design-create-components, dev extract and assemble, `check-review-edit.ts`, landing and satellite skills. A grep criterion refuses `## Sections` parsing outside the shared reader and the hook. Standing dissent: B wants the reader only where several deterministic readers need it.
- Q2 SEO planning reads the page plan and, through the shared reader, the wireframes. It writes per page title, H1 and meta, and schema tied to sections and facts that exist; no FAQPage for display (FAQ rich results stopped 2026-05). It never writes sections or slugs (URL Rule stands). Pick against the intake: no media SEO (wireframes hold no image slots; design assigns slots after SEO planning) and no link map (IA's plan and navigation own links, write-content's `internal-links.yaml` consumes them, `content-cluster-map.md` has no reader) (A,D; C rebuttal). Standing dissent: B wants a media plan completed after design and a core link map.
- Q3 removals: WebSearch competitor discovery and its tool, the 3-per-template and 15-page caps, degraded and domain-only success, expert citations as sources, the homepage exclusion, IA Sections extraction, `ia-sections.yaml`, `ia_extraction`, `ia_gap`. Kept: ids and markers, hook, sidecar, waiver shape, traceability script and fixtures, batch model, `targeted`, pattern libraries as id vocabulary. Tiers become `consensus`, `rare`, `lock`, `client_fact`, `default` (D). Leaves, in D's R3 order (A,C,D; B dissent: two leaves): trust-facts-record; wireframe-evidence (scripts, no model); wireframe-skill-revamp (brief schema, shared reader, subroutines, gate, three-phase blueprint split, spine stage), blocked-by both; wireframe-readers-move and seo-planning-narrow, both blocked-by the skill leaf; serp-wireframe-e2e last. The producer lands first safely because the public markdown does not change.
- Answers to raised questions: parse cap per read is a named default and the run log states omitted ranks at the cap; "not offered" = absent from the record service list; a rerun voids unit outcomes through existing input revisions (`unit-outcomes.ts`), so downstream phases rerun (S16); the IA checkpoint screen and blocked-winner paid retries are recorded only (handed-off IA; no retry: removing over adding); the e-commerce blueprint body order is fixed by the skill leaf's blueprint split.

Final-shape fill 2026-11-15 (A, autopilot; check slots/forks-final-check-{B,C,D}.md; D weighted). Pending a focused re-check (slots/forks-fill-check-{B,C,D}.md) because K2, K3 and K5 add or move a mechanism.

- K14 (D F11): the `core-homepage.md` edit moves to wireframe-readers-move; the skill leaf adds the fixed homepage list to the pattern library only. Split stems sharing a `template_type` break today's write-content Step 2.6 until the readers leaf lands, so the skill leaf claims producer output only and downstream correctness is first claimed by serp-wireframe-e2e.
- K6 lands in readers-move: `target_word_count` stays null; per-section ceilings come through the shared reader.
