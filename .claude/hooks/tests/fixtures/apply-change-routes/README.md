# apply-change-routes fixtures

Committed fixture artifacts shared by the live apply-change proof runs and the
blocking leaf test. The runner copies `compositions/` and `writing/` into a
trusted consumer and hands it `composition_maps_path` / `content_path`.

## Files

- `compositions/composition-maps/custom/homepage.json` — a `composition-v1`
  CUSTOM page (`/`, "Home") with two sections. The order-2
  `comp-section-service-area-grid` section is an edit target: the live edit
  flips its `variant` prop (currently `base`).
- `compositions/composition-maps/_composition-notes.md` — notes file that
  proofs must never modify.
- `writing/pages/drain-cleaning.md` — content edit target; the named passage is
  its first paragraph ("Our licensed plumbers clear drains fast.").
- `writing/pages/water-heater-repair.md` — non-target sibling page; must stay
  unchanged through proof runs.

## Edit targets

1. `custom/homepage.json` — `variant` prop of the order-2 section.
2. `drain-cleaning.md` — the first paragraph.
