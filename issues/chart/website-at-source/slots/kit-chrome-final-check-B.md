# kit-chrome final-shape check, slot B

Read 2026-11-23. `FW/` = `.claude/skills/`, `SPEC/` = Buffalo `.spec/workspaces/website/deliverables/design/`. Five defects.

## X1 (2a) The membership check halts Buffalo's verified state

I ran the rule over all 16 Buffalo compositions against `SPEC/components/buffalo-exterminators/_component-map.json`. 16 of 181 sections fail. All 16 are `shape: hero`, on `comp-section-hero` (10) and `comp-section-hero-centered` (6). No map entry declares `hero`. Those two declare `section-intro, body-prose, cta` and one adds `stats`. The role exists (`FW/_shared/schemas/section-shape-contract.ts`, `hero`).

Consequence: a new walk halts at composition finalize on every template. The same leaf must make the components step declare `hero` on hero components.

## X2 (2a) The wrapper rule needs a scope

Over `SPEC/components/buffalo-exterminators/_component-library.html` (regex count, approximate):
- 33 `comp-section-*` wrappers. Exactly 2 have a first child that is not the `data-section` root: `comp-section-local-area` and `comp-section-location-details`. Those are the two known cases.
- 36 other wrappers. 26 have a first child that is not a root.

Consequence: the line "nothing sits between `comp-wrapper` and the `data-section` root" must say `comp-section-*` only. Unscoped, it halts most block and standalone components.

## X3 (1a) Three office fields have no source in `## Facts`

Buffalo `.spec/shared/business/locations/buffalo-ny/info.md` `## Facts` holds Address, Phone, Hours, a profile link and Coordinates.
- `office_type` is only in `facts/gbp-profiles.yaml` (`FW/admin-add-business-records/scripts/business-facts.ts`, `GbpOffice`).
- `name`: the profile's `name` is the id (`buffalo-ny`). The footer shows "Buffalo NY". The `info.md` heading says "Buffalo Office". No record holds the display name.
- `phone` sits in both files in different forms (`716-800-2847` and `+1716-800-2847`).

Consequence: "one shared `## Facts` parser" cannot write the listed fields. The script needs both readers. `recordRows` in `records.ts` already joins them through `recordSources`, so move that join, not only `factBullets`. The leaf must name the phone source and either drop `name` or name its record.

## X4 (3a) "Zero-specificity" must cover the container list only

A selector wholly inside `:where()` has specificity 0,0,0. Any carried `a { ... }` rule (0,0,1) in the same layer beats it, whatever the order. The verified rule keeps `a:not([class])` outside `:where()` (Buffalo `website/src/styles/variant.css:38`), which gives 0,1,1.

The line also removes the carried reset without naming who writes it. The mockup template has no `a` rule. The reset is model-written variant code.

Consequence: with the wording as written, the next site's reset silently wins and links take body color. State the selector form, and name the step that bars the reset.

## X5 (3a) One restoration must stay

"Per-component link restorations are deleted" would cover `prose-a:text-role-link`, taught in `FW/dev-build-astro/subroutines/phases/content-rendering-helpers.md` (the `proseClasses` example). The typography plugin's `.prose a` color is emitted in the utilities layer in Tailwind v4 and outranks a components-layer rule (model-knowledge, not verified in the repo).

Consequence: prose links fall back to the plugin's default color. Keep that one class, or confirm the layer with a probe.

## Checked, no defect

- `pageComposition` has no code reader. Its only readers are `FW/design-create-components/kit/contracts.md`, `kit/quickref.md` and `subroutines/phases/whole-skill-default.md`.
- `check-candidate-bindings.js` already takes the component map as its third argument, so reading `mount` needs no new flag.
