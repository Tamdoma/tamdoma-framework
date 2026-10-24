# Hub unit, merged notes (A, B), 2026-10-19

Sources: A notes in `../forks/hub-unit.md` `## Findings`; B notes in [hub-unit-B.md](hub-unit-B.md).

## Q1 Unclaimed CUSTOM pages

- 1a `custom-page` unit, TYPE-keyed CUSTOM row after URL rows, all scopes, output `custom-pages/`, artifact `page_type: custom` (A,B). Reason: the producer deliberately emits CUSTOM in every scope template and downstream compositions need written content per CUSTOM page; the consumer already uses the name `custom-page`, so its specs keep working. Cost: one unit file plus updates to every unit_type list (dispatch table, write-batch registry, contracts lists, quickref, init-manifest dirs, output_relpath list).
- Unit writes editorial framing from sourced facts and wireframe/IA inputs; canonical child listings stay in composition `dataSource`, never a second inventory (B).
- 1b reuse service-page/resource/category (A,B reject): their contracts require service process, topics, taxonomy; a `/locations/` or `/gallery/` hub would invent promises.
- 1c change IA TYPE values (A,B reject): CUSTOM is intended upstream and compositions key on it.
- 1d default every unknown TYPE to custom-page (B reject): hides unsupported types.

## Q2 Unmapped page

- 2a prep halts with fixed code `UNMAPPED_IA_PAGE` listing each unmatched row (TYPE, route, scope) before manifest or batch assignments publish (A,B). Cost: sites with a currently skipped non-legal SECONDARY page now stop prep until the IA or a mapping is fixed.
- 2b warn and continue (A,B reject): run looks complete with a page missing.

## Q3 Proof

- Points where slots differ:
  - A: move the Step 4 table into a script (`write-content/scripts/map-unit-types.ts`, same pattern as `allocate-area-facts.ts`) that prep runs; prove scope coverage and the halt with bun tests that read the real arch-create-ia templates and assert every TYPE they emit resolves or is URL-claimed, plus one unsupported TYPE exiting 1 with `UNMAPPED_IA_PAGE`. Prove the model stages with one fresh recapture of the existing `capture-website.ts` happy case after adding one CUSTOM hub row to its fixture IA, replayed through real consumers (`client-voice-spine.test.ts`), under an operator-approved paid-launch grant. Recorded happy case today: $1.76, about 4.5 minutes (`.claude/hooks/tests/fixtures/client-voice-spine/website/happy/meta.json`).
  - B: keep mapping in prose; fresh recorded prep captures for Local, National and Ecommerce plus an unsupported-TYPE prep capture plus a writer capture, then replay. Rejects a mapper-shaped test as bypassing real agent prep (R9).
- Agreed: changing prep and writer instructions is a model-facing input change, so at least one fresh capture through existing helpers is needed and needs a covering grant (A,B); no fresh call on every merge (A,B); no hand-written model output (A,B); missing capture machinery would be a prerequisite leaf (A,B).

## Evidence

- better-than-training, `extract-unit-specs.md` `### Step 4`, inspected 2026-10-19/20: no CUSTOM row, no unmatched rule (A,B).
- better-than-training, `arch-create-ia/kit/architecture-template-*.md`: CUSTOM hubs in every scope (A,B).
- better-than-training, `design-create-compositions/SKILL.md`: composition per CUSTOM page from written content (A).
- better-than-training, `capture-website.ts` cases and `capture-shared.ts` `runSession`/`recordSession` exist (A,B).

## Pitfalls

- CUSTOM steals core pages: URL-first resolution kept, regression cases for core routes (A,B).
- Writer invents details: scoped editorial contract, sourced facts only (A,B).
- Unit not loadable by write-batch: registry update proven by the real context render in the capture (A,B).
- Stale prep recordings stay green after the prompt change: fresh capture at the implementation head (A,B).

## Open questions

- Display title source and section selection for hubs without wireframes (B Q4).
- Exact capture invocation and grant (B Q6).
