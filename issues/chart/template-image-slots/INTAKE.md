# Intake: template-image-slots

## Scope

Website composition template image slots: the audit drops the SECONDARY census and the template image model only knows decorative pool photos. Destination: framework repo, one standalone issue.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#441
- GitHub: Tamdoma/tamdoma-framework#442
- Operator: chart-framework door pane wA:pMT, 2026-10-27T19:03Z (autopilot switch-on, handed list = the 29 freshly pulled framework seeds)

## Source: Tamdoma/tamdoma-framework#441

# composition-maps-impeccable-audit reports every template image slot as a gap because secondary_path never reaches the gate, so assign fails membership with UNASSIGNED_PAGE on SECONDARY pages

Source: Tamdoma/tamdoma-framework#441
URL: https://github.com/Tamdoma/tamdoma-framework/issues/441

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `composition-maps-impeccable-audit` (route `composition-slots`), framework release 8e87f3ad. The project has 4 custom compositions and 4 templates (feature, hub, species, guide), plus one SECONDARY writer page (`kontakt`) that has no composition.

The audit reported 24 image-slot gaps, one `app-screen` `image` slot per template member page. The audit worker reported that `assign` could not expand the templates, because family resolution failed with `UNASSIGNED_PAGE: kontakt`. The finalize phase had written `_secondary-units.txt` listing `kontakt` into the compositions dir, but the phase handoff the gate reads does not declare `inputs.secondary_path`, so `assign` ran without `--secondary`. With templates unexpanded, every template slot shows as a gap, whatever the composition or the pool holds.

## Location

`.claude/skills/test-audit-design-impeccable/subroutines/phases/composition-slot-audit.md` (input table lines 54-56, assign call lines 103-106), `.claude/skills/_shared/scripts/image-slot-assignment.ts` `assignImageSlots` (lines 264-280), `.claude/skills/design-create-compositions` finalize (writes `_secondary-units.txt`).

## Reproduction

1. Walk `national-brand-website` with at least one SECONDARY writer page that has no composition, and at least one template with a declared image slot.
2. Run `composition-maps-finalize` (it passes), then `composition-maps-impeccable-audit`.
3. Every template image slot is reported as a gap. Seen on 3 consecutive audit runs on 2026-10-27.

## Expected behavior

The gate resolves template membership with the SECONDARY list the finalize phase already writes, so template slots are assigned or reported on their real state.

## Urgency

High for any project with a SECONDARY page and template image slots. The gate cannot pass, and a `design-compose-batch` repair cannot fix it, because the gap comes from the gate's own inputs. Workaround: none inside the contracts. Here the operator removed the image slots from the templates.

## Suspected cause

`composition-slot-audit.md` takes `secondary_path` only from the phase handoff's `inputs.secondary_path`. No skill manifest, blueprint phase input or resolver rule declares that key for the finalize handoff, so it is never present. `assignImageSlots` then gets no secondary ids, `resolveFamilies` returns not-ok on the unassigned SECONDARY page, and the `catch`/`resolved.ok` path leaves `templateEntities` empty (lines 270-279). `check` still walks template `pages[]`, so every slot is reported missing.
Whose view: agent and the audit worker.
Files read: `composition-slot-audit.md`, `image-slot-assignment.ts`, `design-create-compositions/SKILL.md` (inputs list has no `secondary_path`), and the `national-brand-website` blueprint (no `secondary_path` binding). These are the installed release 8e87f3ad in the consumer repo, not the destination source.
Not inspected: `family-membership.ts` `resolveFamilies` internals beyond its use here. The `UNASSIGNED_PAGE: kontakt` text comes from the audit worker's report and was not reproduced by hand.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, queries "secondary_path composition audit", "UNASSIGNED_PAGE", "image-slot-assignment template", limit 6, plus my reports since 2026-10-25.

## Source: Tamdoma/tamdoma-framework#442

# Template pages cannot show a page-specific product screenshot: template image slots fill only from the photo pool, and shared_identity fails a screenshot reused across pages

Source: Tamdoma/tamdoma-framework#442
URL: https://github.com/Tamdoma/tamdoma-framework/issues/442

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Klobuk is an app site, blueprint `national-brand-website`, release 8e87f3ad. The writer pages built from 4 templates (feature 5, guide 10, hub 3, species 6 members) each carry an `app-screen` section that names the app screenshot for that page. 20 of the 24 pages name one, from 8 files in `.spec/shared/business/brand/assets/screenshots/`. Several screenshots repeat across pages, for example `06-nalazi.png` on 6 pages.

`composition-maps-impeccable-audit` reported the template `app-screen` `image` slot as a gap on all 24 pages. A `design-compose-batch` repair that put the per-page screenshots in the template (a per-page map on the section) did not close any gap, and the code changed from `suggestion_only` to `missing`. The contract gives no way to bind a page-specific image on a template page.

## Location

`.claude/skills/_shared/scripts/image-slot-assignment.ts`: `assignImageSlots` (lines 291-355), `checkComposition` (lines 397-408) and `sharedIdentityGaps`. Template compositions from `design-create-compositions` / `design-compose-batch`.

## Reproduction

1. Have writer pages in one template family that each call for a different product screenshot in the same section.
2. Run the composition maps phases and `composition-maps-impeccable-audit`.
3. The slot can only be filled by a pool pick from `photo-map.json`, which is not the named screenshot. A template `media_path` is ignored as a placeholder. A screenshot used on two pages fails `shared_identity`.

## Expected behavior

Not provided. The reporter's need is for a template page to show the screenshot its own writer page calls for, and for one product screenshot to appear on more than one page.

## Urgency

Medium. App and product sites lose page-specific screens on every template page. Workaround used here: the 5 feature pages became custom compositions with reviewed `media_path` fills, and the other templates dropped the image from `app-screen`.

## Suspected cause

The template image model assumes decorative photos. Template slots are per-entity and filled only through the assignment manifest. `assign` fills them by pool pick from the photo map, "first unclaimed per slot name", so one source never repeats for a slot across entities. A `media_path` on a shared template section is "inert placeholder data" (lines 295-298 and 397-400). `sharedIdentityGaps` flags the same identity on the same slot across pages. Product screenshots are not in the photo pool, and repeating one is legitimate, so neither path fits. Contributing condition: the writer's per-page asset note (`<!-- asset: shot:NN.png | alt: ... -->`, from the unit spec's `shot=` source prefix) is not a framework contract, so nothing downstream reads it.
Whose view: agent.
Files read: `image-slot-assignment.ts`, `composition-slot-audit.md`, the unit spec `vodi-me.yaml` (the `shot=` prefix) and the writer pages. These are the installed release in the consumer repo, not the destination source.
Not inspected: whether `photo-intake-optimizer` can admit screenshots to the pool with a page affinity.
Related reports: Tamdoma/tamdoma-framework#441 (same gate. That one is about the secondary_path membership failure, which blocks expansion. This one is about binding even when expansion works). Searched Tamdoma/tamdoma-framework, all states, queries "image-slot-assignment template", "screenshot template slot", "shared_identity", limit 6.

## Source: operator 2026-10-27T19:03Z

I just pulled a new set off gh issues. Analyze them and use slot b consultant (active codex pane in this herdr tab) to help you. Think about them from a systems thinking perspective. Consolidate them together and see if the same systemic issue plagues multiple of those issues. Then consolidate them together and find the best most elegant solutions. Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality. Do it on autopilot and when you're done charting, tell the watcher (watch-framework tab) to start the lifecycle process.

## Agent findings

Opening map (A and B blind, merged): [map-merged.md](../satellite-design-lane/slots/map-merged.md). Chart-specific findings live in forks/.
