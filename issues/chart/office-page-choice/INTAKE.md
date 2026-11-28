# Intake: office-page-choice

## Scope

Destination and grouping are written by A after the shared opening map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#882
- Operator: door message 2026-11-25 (switch-on), door t1xr

## Source: Tamdoma/tamdoma-framework#882

# Local multi-office keyword research gives every service an office page in every office, with no way to limit office pages to chosen services

Source: Tamdoma/tamdoma-framework#882
URL: https://github.com/Tamdoma/tamdoma-framework/issues/882

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

On a local-business-website run for a 4-office med spa with 29 services, the information-architecture phase produced 167 pages, of which 116 are service-in-office pages (29 services x 4 offices). The project's scope of work caps the site at 80 pages.

The operator decided at the information-architecture checkpoint to keep every service's main page but give office pages only to the 7 most-searched services, which would be 79 pages. There is no supported way to express that decision:

- `arch-research-keywords` writes a `city/<city>/<service>` page key for every plan offering in every office whenever there is more than one office.
- `facts/services.yaml` offers only `always_page`, `never_page` and `aliases`. `never_page` removes the service entirely; it is read only in `arch-create-wireframe/scripts/wireframe-evidence.ts`.
- `arch-create-ia`'s page plan check refuses any page key from `phrases.yaml` that no route holds (`PAGE_UNCOVERED`).
- `arch-create-ia` merges service pages only pairwise, by shared competitors.

Hand-editing `phrases.yaml` to drop the unwanted office page keys was considered and rejected: `arch-extract-competition-data` had already read 10 services per office (`read_services_per_office: 10`), so `report.yaml` reads would point at page keys that no longer exist.

## Location

Blueprint `local-business-website`, phases `keyword-research` → `competition-research` → `information-architecture`:

- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts` (page list build, around lines 834-841)
- `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts` (`planReads`, around lines 191-205)
- `.claude/skills/arch-create-ia/scripts/ia-plan.ts` (`PAGE_UNCOVERED`, around line 454)
- `.claude/skills/admin-add-business-records/scripts/business-facts.ts` (`ServicesFacts`)

## Reproduction

1. Business records with more than one office and many services (here 4 offices, 29 service records).
2. Run `keyword-research`, `competition-research` and `information-architecture`.
3. The IA holds one service-location page per service per office. No input reduces that set while keeping each service's hub page.

Frequency: every multi-office local run.

## Expected behavior

The operator can choose which services get office pages (for example a list, or a cap by grouped volume), and keyword research, competition read planning and the IA page plan check all honor that choice, so a local IA can fit a page cap without dropping services.

## Urgency

Blocks approving the IA for this project: the plan breaks the contracted 80-page cap, and the agreed 79-page version cannot be produced. Known workaround: none supported. The IA checkpoint is held open until this exists.

## Suspected cause

Supported hypothesis (agent): the local page list is built unconditionally. `keyword-research.ts` maps every `entry.phrases.services` item to a `city/<city>/<service>` page for every city office, with no filter from `facts/services.yaml` or settings. `competition-reads.ts` `planReads` plans reads from those page keys, and `ia-plan.ts` treats every `phrases.yaml` page key as mandatory (`PAGE_UNCOVERED`). Contributing condition: the only per-service controls in `facts/services.yaml` are whole-service (`always_page`, `never_page`), not per office page.
Whose view: both (reporter observation, agent code reading).
Files read: `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`, `.claude/skills/arch-research-keywords/data/settings.yaml`, `.claude/skills/arch-extract-competition-data/scripts/competition-reads.ts`, `.claude/skills/arch-create-ia/scripts/ia-plan.ts`, `.claude/skills/admin-add-business-records/scripts/business-facts.ts`, `.claude/skills/arch-create-wireframe/scripts/wireframe-evidence.ts` (installed copies in a consumer checkout of this framework).
Not inspected: whether `arch-create-wireframe` and `test-audit-technical-seo` (seo-planning) also assume a service-location page for every service and office.
Related reports: Tamdoma/tamdoma-framework#703 (local IA rigidity in the other direction: operator-added pages fail `check-page-plan`). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-23 (none), "city pages keyword-research" (limit 10), "PAGE_UNCOVERED" (limit 10, none), "page cap office pages" (limit 10).

## Source: operator door message 2026-11-25 (switch-on)

"Let's do all of them. Full autopilot mode. Slot b consultant: agy neon high effort, slot c consultant: pi muse wonder full 1.0. Default lifecyle slots. Full autopilot mode. w-framework watcher agent is ready so nudge as you hand off. Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Answering A's offer in the door (t1xr, 2026-11-25): (1) check the seven open reports no leaf owns (#649, #650, #787, #818, #819, #832, #863), close the delivered ones and chart the rest; (2) chart the seven new reports #876 to #882; (3) the operator's yes or no on #780 and #781. A's reading: "all of them" hands all three; option 3 needs the operator's own yes or no, so it is needs row N1, not an A pick. Reports #883 to #911, pulled at 2026-11-25T10:36:12Z after the offer, are not handed; A asked the operator whether to add them.

## Agent findings

