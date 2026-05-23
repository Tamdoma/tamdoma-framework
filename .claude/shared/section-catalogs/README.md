# Section Catalogs

Section catalogs define picker-visible section families for the industries accepted by `design-pick-from-pool`.

The canonical local-business section entries are:

| Section | Component ID | Reference template | Scope |
|---|---|---|---|
| `ClientGallery` | `comp-section-client-gallery` | `.claude/skills/design-create-components/libraries/canonical-sections/client-gallery.md` | `plumbing`, `hvac`, `electrical`, `roofing` |
| `ServiceAreaGrid` | `comp-section-service-area-grid` | `.claude/skills/design-create-components/libraries/canonical-sections/service-area-grid.md` | `plumbing`, `hvac`, `electrical`, `roofing` |

These entries are framework contracts for component coverage and composition wiring. They do not provide prebuilt Astro components; `design-create-components` still derives project-specific HTML/Tailwind from the selected variant aesthetic.
