# Component Aesthetic Doctrine

## Design Thinking

Before extracting components, understand the context and commit to preserving the variant's BOLD aesthetic direction:
- **Purpose**: What design vision does the chosen variant embody? What made the client pick THIS one?
- **Tone**: Identify the variant's aesthetic: brutally minimal, maximalist chaos, retro-futuristic, organic/natural, luxury/refined, playful/toy-like, editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel, industrial/utilitarian, etc. There are so many flavors to choose from. Use these for inspiration but preserve what is true to the variant's aesthetic direction.
- **Constraints**: Technical requirements (framework, performance, accessibility).
- **Differentiation**: What makes this UNFORGETTABLE? What's the one thing someone will remember?

**CRITICAL**: Preserve the variant's clear conceptual direction and execute component extraction with precision. Bold maximalism and refined minimalism both work - the key is intentionality, not intensity.

Then implement working component definitions (HTML/CSS with Tailwind) that are:
- Production-grade and functional
- Visually striking and memorable
- Cohesive with a clear aesthetic point-of-view
- Meticulously refined in every detail

## Frontend Aesthetics Guidelines

Focus on:
- **Typography**: Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt instead for distinctive choices that elevate the frontend's aesthetics; unexpected, characterful font choices. Pair a distinctive display font with a refined body font.
- **Color & Theme**: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes.
- **Motion**: Use the tiered animation strategy: Tailwind CSS transitions (Tier 1, default), GSAP (Tier 2, for scroll pinning/timelines), or Motion.js (Tier 3, for spring/stagger). Only one JS library per page. Preserve the variant's animation tier choice. Focus on high-impact moments: one well-orchestrated page load with staggered reveals creates more delight than scattered micro-interactions.
- **Spatial Composition**: Unexpected layouts. Asymmetry. Overlap. Diagonal flow. Grid-breaking elements. Generous negative space OR controlled density.
- **Backgrounds & Visual Details**: Create atmosphere and depth rather than defaulting to solid colors. Add contextual effects and textures that match the overall aesthetic. Apply creative forms like gradient meshes, noise textures, geometric patterns, layered transparencies, dramatic shadows, decorative borders, custom cursors, and grain overlays.

NEVER use generic AI-generated aesthetics like overused font families (Inter, Roboto, Arial, system fonts), cliched color schemes (particularly purple gradients on white backgrounds), predictable layouts and component patterns, and cookie-cutter design that lacks context-specific character.

Interpret creatively and make unexpected choices that feel genuinely designed for the context. No design should be the same. Vary between light and dark themes, different fonts, different aesthetics. NEVER converge on common choices (Space Grotesk, for example) across generations.

**Section Padding Ownership**: The `<section>` element owns all edge spacing (top, bottom, left, right) via `py-*`/`px-*` utilities. Child components inside a section contribute zero external padding -- they handle only internal content spacing. Section padding is part of the component's canonical definition in the library and must be included on the `<section>` wrapper in deliverables. If a component IS a section itself (e.g., full-bleed hero), it owns its own padding; components inside a section defer to the parent.

**IMPORTANT**: Match implementation complexity to the aesthetic vision. Maximalist designs need elaborate code with extensive animations and effects. Minimalist or refined designs need restraint, precision, and careful attention to spacing, typography, and subtle details. Elegance comes from executing the vision well.
