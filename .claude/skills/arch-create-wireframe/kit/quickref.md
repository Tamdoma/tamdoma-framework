---
version: "4.0.0"
skill: arch-create-wireframe
bindings:
  - path: libraries/section-patterns.md
  - path: libraries/national-section-patterns.md
  - path: libraries/ecommerce-section-patterns.md
---

# Wireframe Quick Reference

Default-loaded context. The three libraries are injected for the definition, finalize and targeted subroutines and the `full` target.

## What This Skill Produces

- **Stem lists** `W/wireframes/<stem>.md`: an ordered list of kebab-case section ids per stem. Nothing more.
- **Briefs** `W/wireframes/briefs/<stem>.yaml` and `W/wireframes/briefs/<stem>/<route-key>.yaml`: per section what it must resolve, its required topics with sources and its word ceiling, plus per page prohibited topics, prohibited sections and lock outcomes.

Section ids use the format from `/.claude/skills/_shared/constants/section-markers.json`.

## Flow

1. Prep (`prep/plan-units`): scripts write route facts, one unit input per read with its usable page-1 count as a note, the manifest and batch assignments. The `prep-evidence` gate checks missing disclosure text and stale overrides.
2. Units (`patterns/topic-card`): one card per read with the evidence call and its rationale, one topic per subject and per lock, or lock topics only on a `facts_only` call.
3. Finalize (`finalize/pool-stems`, `finalize/section-traceability`, `finalize/wireframe-merge`): scripts pool and count the topics and list borrow candidates, the model writes one sidecar per stem with its borrowed-ban and `punished_bans` picks, a script assembles briefs and stem lists, the gate checks them.

## Stems

`/` is `home`. CUSTOM pages use their route key. Other types, geo pages included (`SERVICE-AREA` is `service-area`, `SERVICE-AREA-COMBO` is `service-area-combo`), use `BASE_STEMS` in `.claude/skills/_shared/libraries/wireframe/wireframe.ts`. Split stems `<base>-<suffix>` declare `base_stem`. Full rule in `kit/contracts.md` §Stems.

## Section Pattern Library Routing

| Scope | Pattern Libraries |
|-------|----------------|
| Local (PLB/SAB) | `libraries/section-patterns.md` |
| National (B2B/B2C) | `libraries/section-patterns.md` + `libraries/national-section-patterns.md` |
| E-commerce | `libraries/section-patterns.md` + `libraries/ecommerce-section-patterns.md` |

`libraries/section-patterns.md` also holds the fixed homepage list and the closed `blocks` list.

## Section ID Guidelines

- Kebab-case (`hero`, `service-intro`, `faq`, `cta-banner`)
- Same id for the same concept across stems
- Library ids where one fits
- Specific (`service-benefits`, not `content-area`)

## Never

- Write a brief, stem list or evidence file by hand
- Put a position, rank or competitor name in a card or sidecar
- Write `W/overrides.yaml` (operator only)
