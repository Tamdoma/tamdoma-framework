# Naming Convention

Components use a prefix that identifies their role in the container + block pattern. The root name is the shape type from content-shape-extraction -- this root never changes across pipeline stages.

| Type | Design ID | Astro File | data-section |
|---|---|---|---|
| Standalone | `comp-{root}` | `{PascalRoot}.astro` | `{root}` |
| Section container | `comp-section-{root}` | `Section{PascalRoot}.astro` | `{root}` |
| Block | `comp-block-{root}` | `Block{PascalRoot}.astro` | `{root}` |

Image variants append `-image` to the design ID:
`comp-section-{root}-image` -> `Section{PascalRoot}Image.astro`

Blocks do NOT have separate `-image` variants. They receive an optional `image` prop from the section container.

An agent at any pipeline stage can derive all other names from the root. No lookup table is needed.

| Library HTML | Astro Component |
|-------------|----------------|
| `id="comp-section-hero"` | `data-section="hero"` |
| `id="comp-block-team-card"` | `data-section="team-card"` |
| `id="comp-cta-banner"` | `data-section="cta-banner"` |

The `comp-section-`, `comp-block-`, or `comp-` prefix is stripped (in that specificity order) when mapping to `data-section`. This naming convention is enforced by `verify-mockup-fidelity.js`.
