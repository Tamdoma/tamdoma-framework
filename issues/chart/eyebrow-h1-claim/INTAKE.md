# Intake: eyebrow-h1-claim

## Scope

A writer heading line can bind to a shown eyebrow when the SEO plan supplies the page H1. One destination: the framework repo.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1087
- Operator: door message 2026-12-18 (switch-on)

## Source: Tamdoma/tamdoma-framework#1087

# derive-page-data cannot bind an H1 writer line to an eyebrow when the SEO plan supplies H1

Source: Tamdoma/tamdoma-framework#1087
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1087

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

For the /kontakt/ hero, the SEO-plan H1 is supplied as the heading, while the writer section's separate `#` line (“Javite nam se”) is not assigned to a scalar field. Attempts to bind it to `eyebrow` by the source id, heading slug, heading-suffixed slug, or `subheadline` produce `SECTION_FIELD_EMPTY shown:eyebrow`. The run consequently records the eyebrow as a literal rather than a writer ref.

## Location

`dev-build-astro` `data-extraction-prep` / `derive-page-data` for the custom page hero, with a shown `eyebrow` prop; evidence in the `design-create-compositions` run log `dabe42e1`.

## Reproduction

Use a bound SEO plan that supplies the hero H1 and a writer section containing the separate eyebrow line `# Javite nam se`. Bind the section as the source for the `eyebrow` prop and try the source id, `source#heading-slug`, `source#heading-slug@heading`, or `subheadline`; each tested form fails with `SECTION_FIELD_EMPTY shown:eyebrow`. The 2026-12-17 log records all four experiments and the literal workaround. Frequency beyond this page: Not provided.

## Expected behavior

A separate writer heading line intended as an eyebrow can resolve to the shown eyebrow prop when the SEO plan supplies the page H1, rather than being unclaimable by the derivation.

## Urgency

The writer line cannot be bound as a ref, so the composition uses a duplicated literal that must be kept synchronized manually if the writer changes. Workaround used: literal `eyebrow` value.

## Suspected cause

Supported hypothesis: `derive-page-data` supplies the H1 from the SEO plan and therefore does not claim the writer's level-1 heading unit. The scalar extraction path for eyebrow/subheadline first selects free claimable text, but its `claimableText` predicate allows paragraphs, list lines, table rows, quotes, group labels and (for custom pages) headings at level 3 or deeper—not a level-1 heading. Thus the separate writer heading remains unavailable to the eyebrow ref and the shown field is empty.

Whose view: reporter and agent.
Files read: consumer log `.spec/workspaces/website/logs/design/design-create-compositions/2026-12-17-dabe42e1-add2-40a5-a3c4-efe162f9af70.md`; installed consumer copies `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` (scalar-prop `claimableText` and eyebrow selection) and `writer-units.ts` (writer heading units), not the destination source.
Not inspected or would disprove: upstream framework source/current implementation and whether another supported mapping path lets an eyebrow ref claim the H1 line when the SEO plan supplies the page heading; a successful non-literal ref extraction in that condition would disprove the current scope.
Related reports: Tamdoma/tamdoma-framework#1071 (closed; design composition refs using `#list-N` cannot resolve in `derive-page-data`, a different unit-id mismatch and not this plan-supplied-H1/eyebrow claimability defect). Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `SECTION_FIELD_EMPTY eyebrow`, limit 8. #1071 appeared in the author results but does not cover this defect; no open covering report found.

## Source: operator door message 2026-12-18 (switch-on)

Pull the latest issues and chart them. Full autopilot mode. slot b: pi gpt 6.3 astra high effort. When done with each chart, run akrogon next

## Agent findings

Read at framework origin/main 5d3503b963 (2026-12-18), the shared opening map issues/chart/shared-promotion-path/slots/merged/map.md M17-M20 and its rebuttal (B: no disagreement on #1087).

- Cause: under a bound SEO plan the hero `heading` prop takes the plan H1 and claims no writer unit (`.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts:572-580`). Scalar props claim only paragraphs, list lines, table rows, quotes, group labels and, on custom pages, headings of level 3 or deeper (`derive.ts:744-747`). A `#` line is neither, so `eyebrow` stays empty and `shownErrors` raises `SECTION_FIELD_EMPTY shown:eyebrow` (`derive.ts:1143-1144`). The reporter's hypothesis holds.
- The input is off-contract: "Writer pages carry no `#` H1 line anywhere: the H1 lives in the SEO plan and the build reads it from there" (`.claude/skills/write-content/kit/contracts.md:264`, also `:295`). B checked the current producers (website blueprints, write-batch, writer-brief, core-contact, custom-page); none writes a `#` line.
- Working path, free local probe `bun issues/chart/eyebrow-h1-claim/direct/eyebrow-probe.ts` at 5d3503b963, identity: local checkout, no outside call, 2026-12-18. Input: hero section, `pageKind: custom`, `planH1: Kontakt`, props `heading` and `eyebrow` bound by source ref, `shown: [heading, eyebrow]`. Result: `# Javite nam se` gives `eyebrow: null` with `SECTION_FIELD_EMPTY shown:eyebrow` (the report reproduced); the paragraph `Javite nam se` gives `heading: Kontakt`, `eyebrow: Javite nam se`, no codes. Cleanup: none needed, read-only. Limits: in-memory derivation only, not a full consumer build or the composition gates.
- Building a claim for the displaced H1 would give the forbidden `#` line a meaning and silently render obsolete titles (map M19). Under signpost 4a the report is closed with the reason and the working path.
- Different mechanism, filed: binding prop order alone moves both hero paragraphs into `body` and leaves a shown `eyebrow` blank with no error (`bun issues/chart/eyebrow-h1-claim/direct/order-probe.ts`), Tamdoma/tamdoma-framework#1089.
