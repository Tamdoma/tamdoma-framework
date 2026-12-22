# Intake: scalar-claim-order

## Scope

Which writer text a hero's shown scalar fields (eyebrow, body and their siblings) receive must not depend on the order of the binding props, and a shown field left blank must be reported. One destination: the framework repo.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1089
- Operator: door message 2026-12-19 (switch-on)

## Source: Tamdoma/tamdoma-framework#1089

# derive-page-data allocates hero paragraphs by binding prop order: heading/body/eyebrow puts both paragraphs in body and leaves a shown eyebrow blank with no error

Source: Tamdoma/tamdoma-framework#1089
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1089

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

A hero section bound to one writer source holding two paragraphs ("Javite nam se", "Pišite nam ili nazovite."), with shown fields `heading`, `body`, `eyebrow` and a plan-supplied H1 ("Kontakt"), gets different values depending only on the order of the binding props:

- Order `heading`, `eyebrow`, `body`: `eyebrow` = "Javite nam se", `body` = "Pišite nam ili nazovite.".
- Order `heading`, `body`, `eyebrow`: `body` = "Javite nam se\n\nPišite nam ili nazovite.", `eyebrow` empty.

In the second order no misfit and no `SECTION_FIELD_EMPTY shown:eyebrow` is reported, although `eyebrow` is in `shown`.

Found while charting Tamdoma/tamdoma-framework#1087 (issues/chart/eyebrow-h1-claim); a different mechanism from that report.

## Location

`dev-build-astro` page-data derivation: `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` (`deriveBoundEntry` Phase 6 scalar claims, `shownErrors`) and `.claude/skills/_shared/libraries/binding-resolution/index.js` (`blankShownCovered`).

## Reproduction

At framework 5d3503b963, from the repo root: `bun issues/chart/eyebrow-h1-claim/direct/order-probe.ts`. It calls `parseWriterSections` → `deriveBoundEntry` → `shownErrors` with role `hero`, `pageKind: 'custom'`, `planH1: 'Kontakt'`, one source `hero` with the two paragraphs, `shown: ['heading', 'body', 'eyebrow']`, and the two prop orders above. Output:

```
{"label":"heading-eyebrow-body","heading":"Kontakt","eyebrow":"Javite nam se","body":"Pišite nam ili nazovite.","codes":[]}
{"label":"heading-body-eyebrow","heading":"Kontakt","eyebrow":null,"body":"Javite nam se\n\nPišite nam ili nazovite.","codes":[]}
```

Frequency in consumer runs: Not provided.

## Expected behavior

Not provided beyond the observation: the reporter observed that prop order alone changes which writer text a shown field receives, and that a shown field left blank this way reports nothing.

## Urgency

A composition can render a hero with its eyebrow missing and the eyebrow text merged into the body, with no gate finding. Workaround: order the binding props `eyebrow` before `body`.

## Suspected cause

Supported hypothesis. `deriveBoundEntry` builds `bound` in `Object.entries(props)` order (`derive.ts:483`) and Phase 6 claims scalar props in that order, first claim wins (`derive.ts:714-716,749-775`). With no collection items, `body` (`prose`) takes the `mid` window, which is every free unit, so when it runs before `eyebrow` it claims both paragraphs and `eyebrow` (`lead`) finds nothing free. `shownErrors` then asks `blankShownCovered` (`derive.ts:1143`), which treats a blank shown prop as covered when another ref-bound prop renders non-heading body text of the same source (`binding-resolution/index.js:164-204`); `body` does, so the blank `eyebrow` raises no `SECTION_FIELD_EMPTY`.
Whose view: agent.
Files read: `derive.ts:478-490,708-720,744-776,1120-1148`; `binding-resolution/index.js:160-206`. Destination source at 5d3503b963.
Not inspected or would disprove: whether the composition gates (Gate 12/13) or other callers fix prop order before derivation; a consumer run where the gate sorts props would narrow the reach.
Related reports: Tamdoma/tamdoma-framework#1087 (open; displaced `#` H1 line cannot fill the eyebrow, a different mechanism found in the same chart); Tamdoma/tamdoma-framework#1075 (closed; slice selection from props.eyebrow/heading ignoring refs, a different defect). Searched Tamdoma/tamdoma-framework, states all: author `@me` created >= 2026-12-16 limit 50; `blankShownCovered` limit 8; `eyebrow binding order` limit 8; `SECTION_FIELD_EMPTY shown` limit 8. No covering report found.

## Source: operator door message 2026-12-19 (switch-on)

chart 1089 on full autopilot. Reopen the consultant because I closed it.

## Agent findings

Read at framework origin/main da9868f2db (2026-12-19). Full trace in slots/merged/map.md, decision in forks/ownership.md.

- Cause confirmed and wider than reported: Phase 6 of `deriveBoundEntry` claims scalar text in binding key order (`.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts:483,712-776`); Phase 3 link-label claims are not reserved (`:600-648`); parity ties follow leaf order. The blank is hidden by the shared `blankShownCovered` (`.claude/skills/_shared/libraries/binding-resolution/index.js:186-276`).
- Reach: hero eyebrow/body and eyebrow/subheadline, hero and cta label/body, body-prose body/content and intro/body; a recorded spine fixture and three extract-template-family goldens already render the CTA link inside body with no label.
- Probe `issues/chart/scalar-claim-order/direct/permute-probe.ts` (free, local, 2026-12-19): six cases, two results each across key orders, no finding.
