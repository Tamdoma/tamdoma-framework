# Intake: custom-page-unit

## Scope

arch-create-ia CUSTOM page type and write-content unit_type mapping.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#301
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#301

# write-content has no unit_type for the CUSTOM hub/landing pages that arch-create-ia local templates emit

Source: Tamdoma/tamdoma-framework#301
URL: https://github.com/Tamdoma/tamdoma-framework/issues/301

Origin repo: MDConsultingNY/skinsation-aesthetics-website

Unverified intake.

## Observation

The local IA templates in arch-create-ia list a `CUSTOM` page type for hub/landing pages ("5-7 max"). write-content has no `unit_type` those pages can map to.

In `write-content/subroutines/prep/extract-unit-specs.md` Step 4, CUSTOM pages only reach a unit through the URL-keyed rows (`/`, `/about/`, `/contact/`, `/privacy/`, `/terms/`, `/pricing/`). No TYPE-keyed row exists for `CUSTOM`, and there is no `units/custom-page.md` subroutine. Hub pages such as `/services/injectables/` or `/gallery/` therefore resolve to no unit_type, and write-content cannot write them.

This consumer project had to add its own `custom-page` unit type to get those pages written: `units/custom-page.md`, plus `custom-page` in the `unit_type` list in `write-content/kit/contracts.md`. The factory updater flags those edits as local framework changes and reverts them on every release. This is the third time it has happened, most recently on release `2b0ad8e45457ba5224cc7efc555d29a84f352805`.

## Location

- `.claude/skills/arch-create-ia/kit/architecture-template-physical-location-business.md` (line 25: `CUSTOM (hub/landing pages, 5-7 max)`)
- `.claude/skills/arch-create-ia/kit/architecture-template-service-area-business.md` (line 25, same)
- `.claude/skills/arch-create-ia/SKILL.md` Step 3.5 (`When uncertain` → `CUSTOM`)
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 4 mapping table
- `.claude/skills/write-content/kit/contracts.md` `unit_type` enum
- `bun run framework:update` (admin-factory-update)

## Reproduction

1. Run local-business-website with an IA that has a CUSTOM hub page, for example a services category hub at `/services/injectables/`.
2. Run write-content prep. No Step 4 row maps the page to a unit_type.
3. Add a local `custom-page` unit to work around it, then run `bun run framework:update`. The updater stops, lists the edited files and asks for `--overwrite`, which removes the workaround.

This happens every time for any local site with CUSTOM hub pages.

## Expected behavior

Every page type that arch-create-ia can emit for a scope maps to a write-content unit_type, so no consumer edits to the framework are needed.

## Urgency

Every framework update wipes the workaround, so the project has to re-apply it by hand each time (three times so far). Until it is re-applied, write-content cannot write the site's hub pages.

## Suspected cause

The pageType vocabulary in arch-create-ia (`CUSTOM` for hubs and as the default when uncertain) and the write-content Step 4 mapping table were never aligned for CUSTOM pages other than the core URL-keyed pages.

Whose view: agent.

Files read: the upstream release copies at `2b0ad8e45457ba5224cc7efc555d29a84f352805` of `extract-unit-specs.md` (Step 4), `arch-create-ia/SKILL.md` (Step 3.5), both local architecture templates, and the `write-content/subroutines/units/` listing. Also the consumer's local `units/custom-page.md` and unit specs that use `unit_type: custom-page`.

Not inspected: whether a downstream phase, such as the composition or extraction lanes, handles CUSTOM hub pages through another path that write-content is expected to defer to. Finding such a path would disprove this report.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, for "extract-unit-specs CUSTOM" (limit 10), "custom-page" (limit 10) and the filing account's issues since 2026-10-17 (limit 30). #157 (CUSTOM N:1 slicing) and #187 (service copy quality) touch nearby areas but cover different defects.

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

Opening map `issues/chart/satellite-audit-blockers/slots/map-merged.md` `## C7 custom-page-unit` (A,B): confirmed and wider than local; B2B, B2C and ecommerce templates also emit CUSTOM hubs. Inspected 2026-10-19 at 5ee9b5236: no downstream path writes hub copy instead of write-content; `design-create-compositions/SKILL.md` builds each CUSTOM composition from written content, which disproves the report's open alternative. Details in [forks/hub-unit.md](forks/hub-unit.md).
