# Design DNA
## A Multi-Dimensional Classification System for Modern Web Design

**Version:** 2.1  
**Last Updated:** January 2026

---

## Overview

Design aesthetics aren't a flat list of trends—they're **combinations of attributes across multiple dimensions**. This document provides a comprehensive framework for understanding, categorizing, and creating web design styles.

Think of it like ordering at a restaurant:

```
[LAYOUT] + [DEPTH] + [COLOR] + [TONE] + [ERA] + [MOTION] + [TOUCH] + [TYPE] + [IMAGERY]
```

Any named style (like "Neo-Brutalism" or "Glassmorphism") is simply a specific combination of choices from each dimension.

---

## Table of Contents

1. [The Nine Dimensions](#the-nine-dimensions)
2. [Dimension 1: Layout & Structure](#dimension-1-layout--structure)
3. [Dimension 2: Depth & Texture (The Morphisms)](#dimension-2-depth--texture-the-morphisms)
4. [Dimension 3: Color Mode](#dimension-3-color-mode)
5. [Dimension 4: Tone & Positioning](#dimension-4-tone--positioning)
6. [Dimension 5: Era & Nostalgia](#dimension-5-era--nostalgia)
7. [Dimension 6: Motion & Interaction](#dimension-6-motion--interaction)
8. [Dimension 7: Human Touch & Texture](#dimension-7-human-touch--texture)
9. [Dimension 8: Typography](#dimension-8-typography)
10. [Dimension 9: Imagery & Visual Content](#dimension-9-imagery--visual-content)
11. [Named Styles Reference](#named-styles-reference)
12. [Style Recipes](#style-recipes)
13. [Industry Fit Guide](#industry-fit-guide)
14. [Combining Dimensions](#combining-dimensions)
15. [Extending This Framework](#extending-this-framework)

---

## The Nine Dimensions

| # | Dimension | Question It Answers | Examples |
|---|-----------|---------------------|----------|
| 1 | **Layout/Structure** | How is content organized spatially? | Editorial, Bento Grid, Anti-Grid |
| 2 | **Depth/Texture** | How do elements relate to the surface? | Flat, Neumorphism, Glassmorphism |
| 3 | **Color Mode** | What is the dominant palette direction? | Light, Dark/Noir, Muted, Vibrant |
| 4 | **Tone/Positioning** | What emotional/market position does it convey? | Luxury, Playful, Corporate, Bold |
| 5 | **Era/Nostalgia** | What temporal aesthetic does it reference? | Y2K, Frutiger Aero, Futuristic |
| 6 | **Motion/Interaction** | How does the design move and respond? | Static, Parallax, Kinetic Type |
| 7 | **Human Touch** | What is the degree of polish vs. imperfection? | Polished, Scribble, Organic |
| 8 | **Typography** | What is the typographic personality? | High-Contrast Serif, Geometric Sans, Monospace |
| 9 | **Imagery** | What style of visual content is used? | Editorial Photography, Illustrated, Abstract |

---

## Dimension 1: Layout & Structure

*How content is organized spatially*

### Editorial
Magazine-inspired layouts where typography drives the hierarchy. Asymmetric grids, dramatic scale contrasts, and print-quality composition.

**Characteristics:**
- Typography as primary design element
- Asymmetric, magazine-inspired grids
- Dramatic headline/body scale contrast
- Strong visual hierarchy through type
- Image-text interplay
- Column-based thinking

**Best For:** Fashion, publishing, portfolios, luxury brands, content-heavy sites

---

### Bento Grid
Modular compartmentalized layouts inspired by Japanese lunchboxes. Organized sections of varying sizes create visual rhythm through intentional asymmetry.

**Characteristics:**
- Modular card-based compartments
- Varied card sizes (2x2, 1x2, 2x1, etc.)
- Clean gaps between modules
- Organized asymmetry
- Each module tells its own story
- Scannable, digestible content

**Best For:** Product features, dashboards, portfolios, tech companies, service businesses

---

### Card Play
Interactive card-based storytelling where each card becomes a tactical module—pressable, hoverable, or flippable.

**Characteristics:**
- Interactive cards with hover states
- Rounded corners, soft shadows
- Micro-animations on interaction
- Flip effects, press states
- Balance of order and play

**Best For:** E-commerce, portfolios, apps, feature showcases

---

### Classic Grid
Traditional 12-column layouts with symmetrical, predictable structure.

**Characteristics:**
- 12-column foundation
- Symmetrical alignment
- Predictable patterns
- Clear content zones
- Professional structure

**Best For:** Corporate sites, news sites, enterprise applications

---

### Anti-Grid / Broken Grid
Intentionally disrupted layouts that challenge conventional structure.

**Characteristics:**
- Overlapping elements
- Unconventional spacing
- Intentional misalignment
- Visual tension
- Dynamic energy

**Best For:** Creative agencies, art sites, fashion, disruptive brands

---

### Single Column
Linear, scroll-focused layouts that prioritize content flow.

**Characteristics:**
- One primary content column
- Strong vertical rhythm
- Reading-focused
- Minimal distractions
- Mobile-native thinking

**Best For:** Blogs, articles, landing pages, storytelling

---

### Masonry
Pinterest-style variable-height columns that create organic flow.

**Characteristics:**
- Variable card heights
- Columns fill vertically
- Organic, flowing arrangement
- Discovery-oriented
- Gallery-like presentation

**Best For:** Image galleries, portfolios, e-commerce, discovery platforms

---

### Full-Bleed / Immersive
Edge-to-edge visuals with minimal interface chrome.

**Characteristics:**
- Full-viewport imagery
- Minimal navigation
- Cinematic presentation
- Content takes center stage
- Dramatic impact

**Best For:** Photography, film, luxury brands, experiences

---

### Split Screen
50/50 or asymmetric divisions creating distinct content zones.

**Characteristics:**
- Two distinct halves
- Often image + content
- Clear visual separation
- Comparison-friendly
- Bold statements

**Best For:** Before/after, product + description, storytelling

---

### Scrollytelling
Narrative that unfolds through scroll position, section-based storytelling.

**Characteristics:**
- Scroll-triggered reveals
- Progressive narrative
- Fixed backgrounds with scrolling content
- Chapter-like sections
- Immersive journalism style

**Best For:** Longform content, reports, case studies, data journalism

---

## Dimension 2: Depth & Texture (The Morphisms)

*How elements relate to the surface plane*

### Flat Design
No shadows, no gradients, pure 2D elements.

**Characteristics:**
- Zero depth
- Solid colors only
- Simple iconography
- High readability
- Fast loading

**History:** Emerged early 2010s as reaction to skeuomorphism. Popularized by Windows 8, iOS 7.

---

### Skeuomorphism
Digital elements that mimic real-world objects and materials.

**Characteristics:**
- Realistic textures (leather, wood, metal, paper)
- Heavy shadows and highlights
- 3D bevels and depth
- Material imitation
- Familiar metaphors

**History:** Dominated early iOS/Mac design. Helped users understand new digital interfaces through familiar physical metaphors.

---

### Light Skeuomorphism
Subtle, refined return to tactile depth without heavy realism.

**Characteristics:**
- Soft shadows (0 4px 6px -1px rgba(0,0,0,0.05))
- Gentle gradients
- Pressable-looking buttons
- Subtle card elevation
- Tactile warmth without kitsch

**CSS Example:**
```css
.card {
  background: #FFFFFF;
  border-radius: 16px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05),
              0 2px 4px -1px rgba(0,0,0,0.03);
}
.card:hover {
  box-shadow: 0 10px 15px -3px rgba(0,0,0,0.07),
              0 4px 6px -2px rgba(0,0,0,0.04);
}
```

---

### Neumorphism (Soft UI)
Elements that appear extruded from the background using dual shadows.

**Characteristics:**
- Monochromatic color schemes
- Dual shadows (light + dark)
- Elements appear pushed out or pressed in
- Soft, pillowy appearance
- Low contrast

**CSS Example:**
```css
.neumorphic {
  background: #e0e0e0;
  border-radius: 20px;
  box-shadow: 8px 8px 16px #bebebe,
              -8px -8px 16px #ffffff;
}
```

**Caution:** Accessibility concerns due to low contrast.

---

### Glassmorphism
Frosted glass effect with transparency and layered depth.

**Characteristics:**
- Translucent backgrounds
- Background blur (backdrop-filter)
- Subtle borders
- Layered depth
- Vibrant backgrounds show through

**CSS Example:**
```css
.glass {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 16px;
}
```

---

### Claymorphism
3D clay or plasticine-like elements with rounded, playful appearance.

**Characteristics:**
- Rounded 3D shapes
- Soft, inflated look
- Playful colors
- Inner shadows for depth
- Toy-like quality

---

### Brutalist (Raw)
Exposed structure, no decorative depth, intentionally unpolished.

**Characteristics:**
- No shadows
- Sharp corners
- Thick borders
- Exposed grid/structure
- Raw HTML aesthetic
- Anti-decorative

---

## Dimension 3: Color Mode

*The dominant palette direction*

### Light Mode
Traditional white or cream backgrounds with dark text.

**Characteristics:**
- White (#FFFFFF) to cream (#FAFAF9) backgrounds
- Dark text (#1A1A1A to #333333)
- Familiar, default experience
- Good for reading
- Print-like quality

---

### Dark Mode / Noir
Black or charcoal backgrounds with light text.

**Characteristics:**
- Black (#000000) to charcoal (#1A1A1A) backgrounds
- Light text (#F5F5F5 to #FFFFFF)
- Reduced eye strain in low light
- Premium, sophisticated feel
- OLED battery savings

**Associations:** Power, luxury, sophistication, mystery, elegance, cinema

**Palette Example:**
```
Background:     #0A0A0A (near black)
Surface:        #1A1A1A (charcoal)
Border:         #2A2A2A (subtle separation)
Text Primary:   #F5F5F5 (off-white)
Text Secondary: #A0A0A0 (muted)
Accent:         Single brand color
```

---

### Muted / Earthy
Desaturated natural tones creating calm, grounded aesthetics.

**Characteristics:**
- Clay, sage, cream, terracotta
- Low saturation
- Nature-inspired
- Sustainable feeling
- Warm and approachable

**Palette Example:**
```
Background:     #FAF8F5 (warm white)
Primary:        #5C5346 (earth brown)
Secondary:      #8B9A7D (sage)
Accent:         #C9A87C (clay)
```

---

### Vibrant / Bold
Saturated, high-energy colors that demand attention.

**Characteristics:**
- High saturation
- Strong contrasts
- Energetic feeling
- Attention-grabbing
- Youthful, dynamic

---

### Monochrome
Single color family with value variations.

**Characteristics:**
- One hue, multiple values
- Sophisticated restraint
- Clear hierarchy through value
- Timeless quality

---

### High Contrast
Stark black and white with minimal color.

**Characteristics:**
- Pure black + pure white
- Maximum contrast
- Bold statements
- Graphic quality
- Single accent color (if any)

---

### Pastel
Soft, desaturated tints creating gentle aesthetics.

**Characteristics:**
- Light, airy colors
- Low saturation, high lightness
- Soft, welcoming
- Feminine associations
- Wellness/beauty common

---

### Neon / Electric
Glowing, saturated accents typically on dark backgrounds.

**Characteristics:**
- Bright, glowing colors
- Usually on dark backgrounds
- Futuristic feeling
- High energy
- Gaming/tech associations

---

## Dimension 4: Tone & Positioning

*The emotional and market positioning conveyed*

### Luxury / Luxe
Sophisticated, exclusive, aspirational positioning.

**Signals:**
- Thin, high-contrast serif typography (Didot, Bodoni, Playfair)
- Generous whitespace
- Restraint and subtlety
- Premium materials/photography
- Minimal elements, maximum impact
- Muted or monochrome palettes with single accents

**Typography:**
- Headlines: High-contrast serifs (Didot, Bodoni, Playfair Display)
- Body: Elegant sans-serif (Avenir, Lato) or refined serif
- Weight: Light to medium (rarely bold)
- Spacing: Generous letter-spacing in headlines

---

### Premium
High-quality but more accessible than luxury.

**Signals:**
- Quality photography
- Clean typography
- Professional polish
- Refined details
- Trust indicators

---

### Corporate
Professional, trustworthy, established positioning.

**Signals:**
- Blue color palettes
- Sans-serif typography
- Structured layouts
- Conservative design choices
- Clear hierarchy

---

### Playful
Fun, approachable, energetic positioning.

**Signals:**
- Bright colors
- Rounded shapes
- Bouncy animations
- Casual typography
- Illustrations over photos

---

### Friendly
Warm, welcoming, human-centered positioning.

**Signals:**
- Soft colors
- Organic shapes
- Real human photography
- Conversational copy
- Approachable typography

---

### Bold / Edgy
Confident, disruptive, attention-demanding positioning.

**Signals:**
- High contrast
- Unconventional layouts
- Oversized typography
- Breaking conventions
- Strong opinions

---

### Minimal
Restrained, essential, quiet positioning.

**Signals:**
- Maximum whitespace
- Limited elements
- Essential content only
- Subtle interactions
- Quiet confidence

---

### Maximalist
Abundant, expressive, "more is more" positioning.

**Signals:**
- Layered elements
- Pattern mixing
- Rich colors
- Abundant decoration
- Visual abundance

---

### Technical
Precise, expert, data-driven positioning.

**Signals:**
- Monospace typography
- Grid systems
- Data visualization
- Developer aesthetic
- Precision and accuracy

---

### Organic / Natural
Earthy, sustainable, calm positioning.

**Signals:**
- Earth tones
- Natural textures
- Sustainability messaging
- Organic shapes
- Nature photography

---

## Dimension 5: Era & Nostalgia

*Temporal aesthetic reference points*

### Contemporary / Modern
Current design trends without specific historical reference.

**Characteristics:**
- Current best practices
- No deliberate nostalgia
- Clean and current

---

### Futuristic / Sci-Fi
Forward-looking, technology-optimistic aesthetics.

**Characteristics:**
- Glowing elements
- Dark backgrounds
- Neon accents
- Geometric patterns
- Space/tech imagery

---

### Y2K (1998-2004)
Early 2000s digital aesthetic revival.

**Characteristics:**
- Chrome effects
- Bubble shapes
- Gradient meshes
- Tech optimism
- Metallic textures

---

### Frutiger Aero (2004-2013)
The Windows Vista/7 and early smartphone era aesthetic.

**Characteristics:**
- Glossy surfaces
- Nature imagery (skies, water, grass)
- Glass effects
- Lens flare
- Blue skies and bubbles
- "Humanized technology"

---

### 90s Web / Dial-Up Delight
GeoCities, early web nostalgia.

**Characteristics:**
- Pixel art
- Under construction GIFs
- Tiled backgrounds
- Visitor counters
- Experimental layouts
- "Ugly" aesthetic

---

### 80s Retro
Synthwave, neon, geometric patterns.

**Characteristics:**
- Neon colors
- Geometric shapes
- Grid patterns
- Synthwave aesthetics
- Purple/pink/cyan palette

---

### 70s Vintage
Earth tones, organic shapes, analog warmth.

**Characteristics:**
- Mustard, orange, brown, avocado
- Rounded typography
- Organic patterns
- Grainy textures
- Analog feeling

---

### Mid-Century (1950s-60s)
Atomic age, Eames-inspired modernism.

**Characteristics:**
- Geometric shapes
- Primary colors
- Optimistic futurism
- Clean lines
- Illustrated style

---

### Victorian / Baroque
Ornate, classical, decorative aesthetics.

**Characteristics:**
- Detailed ornamentation
- Serif typography
- Rich colors (burgundy, gold, navy)
- Symmetry
- Classical motifs

---

### Timeless / Classic
Deliberately era-neutral, enduring design.

**Characteristics:**
- No trend-chasing
- Proven patterns
- Classic typography
- Neutral palettes
- Longevity-focused

---

## Dimension 6: Motion & Interaction

*How the design moves and responds to user input*

### Static
No animation, print-like stillness.

**Recommended Tier:** 1 (Tailwind — no animation needed)

**Characteristics:**
- No movement
- Instant state changes
- Print-like quality
- Maximum performance
- Accessibility-friendly

---

### Micro-Interactions
Subtle hover states, button feedback, small responses.

**Recommended Tier:** 1 (Tailwind transitions + `hover:` classes)

**Characteristics:**
- Hover color changes
- Button press states
- Focus indicators
- Loading spinners
- Subtle feedback

**Timing:** 150-300ms, ease-out curves

---

### Parallax
Layered depth created through differential scroll speeds.

**Recommended Tier:** 2 (GSAP ScrollTrigger) or 3 (Motion.js `scroll` API)

**Characteristics:**
- Background moves slower than foreground
- Creates depth illusion
- Scroll-driven
- Cinematic feeling

**Caution:** Can cause motion sickness; provide reduced-motion alternatives.

---

### Kinetic Typography
Animated, reactive text as design element.

**Recommended Tier:** 2 (GSAP timeline + per-character control)

**Characteristics:**
- Moving headlines
- Letter animations
- Cursor-reactive type
- Morphing text
- Typography as motion graphic

---

### Scrollytelling
Narrative triggered by scroll position.

**Recommended Tier:** 2 (GSAP ScrollTrigger pin + scrub)

**Characteristics:**
- Scroll-driven narrative
- Progressive reveals
- Fixed elements with scrolling content
- Chapter-like sections
- Journalistic storytelling

---

### Immersive 3D
Full 3D environments using WebGL/Three.js.

**Recommended Tier:** 2 (GSAP) + WebGL (Three.js for 3D, GSAP for DOM animations)

**Characteristics:**
- 3D object manipulation
- Camera movement
- Interactive environments
- High technical complexity
- Performance-intensive

---

### Cinematic
Film-like transitions and pacing.

**Recommended Tier:** 2 (GSAP timeline) or 3 (Motion.js for simpler cinematic fades)

**Characteristics:**
- Smooth fade transitions
- Deliberate pacing
- Scene-like sections
- Dramatic reveals
- 400-800ms timing

---

### Playful / Bouncy
Springy, elastic, energetic animations.

**Recommended Tier:** 3 (Motion.js spring physics) or 2 (GSAP elastic easing)

**Characteristics:**
- Overshoot effects
- Bounce easing
- Energetic feeling
- Personality-driven
- Spring physics

---

## Dimension 7: Human Touch & Texture

*The degree of polish versus imperfection*

### Polished
Pixel-perfect, refined, professional execution.

**Characteristics:**
- Precise alignment
- Perfect spacing
- Refined details
- Professional quality
- No visible imperfection

---

### Human Scribble
Hand-drawn marks, doodles, sketchy overlays.

**Characteristics:**
- Hand-drawn underlines
- Doodle accents
- Sketch-like elements
- Handwriting fonts
- Intentional imperfection

**Use Cases:** 2-3 scribble elements per page maximum. Works as accent, not primary style.

**Purpose:** Counters AI-generated aesthetic, signals human authenticity.

---

### Organic
Imperfect shapes, natural variation, handmade feeling.

**Characteristics:**
- Wobbly lines
- Natural shapes
- Soft edges
- Variation and irregularity
- Craft feeling

---

### Creative Process
Visible making, collage, work-in-progress aesthetic.

**Characteristics:**
- Layered elements
- Visible construction
- Collage techniques
- Scanned textures
- Studio aesthetic

---

### Technical / Precise
Engineering aesthetic, mathematical exactness.

**Characteristics:**
- Grid perfection
- Mathematical relationships
- Technical diagrams
- Blueprint quality
- Precise measurements

---

### Grunge / Distressed
Worn, textured, deliberately aged.

**Characteristics:**
- Noise textures
- Worn edges
- Vintage film effects
- Degraded quality
- Punk aesthetic

---

## Dimension 8: Typography

*The typographic personality and voice*

### High-Contrast Serif
Dramatic thick-thin stroke variation creating elegance and sophistication.

**Characteristics:**
- Extreme contrast between thick and thin strokes
- Refined, sharp details
- Elegant hairline serifs
- Dramatic presence at large sizes
- Fashion and luxury associations

**Font Examples:** Didot, Bodoni, Playfair Display, Freight Display

**Best For:** Luxury, fashion, editorial, high-end hospitality, beauty

**Caution:** Can feel cold or intimidating; less readable at small sizes

---

### Traditional Serif
Classic, bookish serifs with moderate contrast and timeless appeal.

**Characteristics:**
- Balanced stroke contrast
- Readable at body sizes
- Scholarly, trustworthy associations
- Print heritage
- Warm and established feeling

**Font Examples:** Garamond, Baskerville, Caslon, Georgia, Libre Baskerville

**Best For:** Publishing, legal, finance, education, heritage brands

---

### Slab Serif
Bold, blocky serifs with minimal stroke contrast creating strength and stability.

**Characteristics:**
- Thick, block-like serifs
- Low stroke contrast
- Strong, confident presence
- Industrial heritage
- Works well in headlines and UI

**Font Examples:** Rockwell, Clarendon, Roboto Slab, Zilla Slab

**Best For:** Construction, manufacturing, startups wanting gravitas, editorial headlines

---

### Geometric Sans
Constructed from geometric shapes — circles, squares, triangles.

**Characteristics:**
- Perfect circles for O, C, G
- Uniform stroke weight
- Modern, clean feeling
- Bauhaus heritage
- Can feel cold at scale

**Font Examples:** Futura, Montserrat, Poppins, Circular, Proxima Nova

**Best For:** Tech, modern brands, fashion, architecture, startups

---

### Humanist Sans
Organic shapes inspired by calligraphy, warmer than geometric.

**Characteristics:**
- Subtle stroke variation
- Open apertures
- Friendly, approachable
- High readability
- Human warmth

**Font Examples:** Gill Sans, Lato, Open Sans, Source Sans Pro, Fira Sans

**Best For:** Healthcare, education, non-profits, family brands, service businesses

---

### Neo-Grotesque
Neutral, unassuming sans-serifs optimized for clarity.

**Characteristics:**
- Minimal personality
- Highly readable
- Professional neutrality
- Swiss design heritage
- Works everywhere

**Font Examples:** Helvetica, Arial, Inter, Roboto, SF Pro, Neue Haas Grotesk

**Best For:** Corporate, tech, UI/product design, any brand wanting neutrality

---

### Display / Statement
Attention-grabbing typefaces designed for headlines only.

**Characteristics:**
- High visual impact
- Often condensed or extended
- Not for body text
- Personality-forward
- Sets tone immediately

**Font Examples:** Bebas Neue, Oswald, Anton, Impact, Tusker Grotesk

**Best For:** Bold brands, posters, hero sections, campaigns, event sites

---

### Rounded Sans
Soft, approachable sans-serifs with rounded terminals.

**Characteristics:**
- Friendly, soft appearance
- Non-threatening
- Youthful associations
- Casual feeling
- Works for UI elements

**Font Examples:** Nunito, Varela Round, Quicksand, Comfortaa

**Best For:** Children's brands, apps, friendly tech, wellness, casual dining

---

### Monospace
Fixed-width characters creating technical, code-like aesthetics.

**Characteristics:**
- All characters same width
- Typewriter/terminal heritage
- Technical precision
- Developer associations
- Data visualization friendly

**Font Examples:** JetBrains Mono, IBM Plex Mono, Fira Code, Source Code Pro, SF Mono

**Best For:** Tech, developer tools, data-heavy sites, brutalist designs, technical brands

---

### Script / Handwritten
Calligraphic or casual handwriting styles.

**Characteristics:**
- Personal, human touch
- Ranges from formal calligraphy to casual marker
- Signature-like quality
- Use sparingly (accent only)
- Legibility concerns at small sizes

**Font Examples:** Playfair Script, Pacifico, Caveat, Satisfy, Great Vibes

**Best For:** Weddings, artisan brands, signatures, accent text, personal brands

**Caution:** Overuse feels unprofessional; reserve for accents and logos

---

### Typography Pairing Principles

| Approach | How It Works | Example |
|----------|--------------|---------|
| **Contrast** | Pair opposites (serif + sans) | Playfair Display + Lato |
| **Concordance** | Same family or similar traits | Roboto + Roboto Slab |
| **Hierarchy through weight** | Same typeface, different weights | Inter Light (body) + Inter Bold (headlines) |

### Typography × Tone Mapping

| Tone | Recommended Typography |
|------|------------------------|
| Luxury | High-Contrast Serif, Geometric Sans (thin weights) |
| Corporate | Neo-Grotesque, Traditional Serif |
| Friendly | Humanist Sans, Rounded Sans |
| Bold/Edgy | Display/Statement, Geometric Sans (heavy weights) |
| Technical | Monospace, Neo-Grotesque |
| Organic | Humanist Sans, Traditional Serif, subtle Script accents |
| Playful | Rounded Sans, Display, Handwritten accents |

---

## Dimension 9: Imagery & Visual Content

*The style and nature of visual content*

### Lifestyle Photography
Candid, contextual images showing real people in real situations.

**Characteristics:**
- People using products/services naturally
- Warm, relatable scenarios
- Aspirational but achievable
- Environmental context
- Emotional connection

**Best For:** E-commerce, hospitality, healthcare, family brands, service businesses

---

### Editorial Photography
Dramatic, artistic, high-production imagery with strong point of view.

**Characteristics:**
- Dramatic lighting and composition
- Fashion-influenced
- Strong art direction
- Emotion over information
- Magazine-quality production

**Best For:** Fashion, luxury, beauty, high-end hospitality, lifestyle brands

---

### Studio / Product Photography
Clean, controlled imagery focused on the product itself.

**Characteristics:**
- Neutral or branded backgrounds
- Crisp, detailed focus
- Controlled lighting
- Hero shots and detail shots
- E-commerce ready

**Best For:** E-commerce, product brands, tech hardware, CPG

---

### Abstract / Geometric
Non-representational visuals — shapes, gradients, patterns.

**Characteristics:**
- No literal imagery
- Color and form driven
- Gradient meshes, blobs, grids
- Supports rather than dominates
- Flexible, scalable

**Best For:** SaaS, tech startups, apps, brands without physical products

---

### Illustrated
Custom illustrations replacing or supplementing photography.

**Characteristics:**
- Unique brand expression
- Ranges from simple line art to complex scenes
- Can explain abstract concepts
- Differentiating
- Scalable style system

**Sub-styles:**
- Line art / outline
- Flat vector
- Isometric
- Hand-drawn / textured
- 3D rendered illustration

**Best For:** Tech, startups, explainers, brands wanting differentiation, children's products

---

### Iconography-Heavy
Minimal photography, communication through icons and symbols.

**Characteristics:**
- Icon-driven UI
- Minimal or no photography
- Clean, systematic
- Scannable information
- Consistent style system

**Best For:** SaaS dashboards, utility apps, documentation, data-heavy interfaces

---

### Data Visualization
Charts, graphs, and infographics as primary visual content.

**Characteristics:**
- Information as imagery
- Charts, graphs, maps
- Numbers made visual
- Analytical feeling
- Trust through transparency

**Best For:** Finance, analytics, reports, B2B, research, journalism

---

### Texture & Pattern
Surface treatments and repeating motifs as visual content.

**Characteristics:**
- Background interest without imagery
- Grain, noise, fabric, paper
- Subtle depth
- Brand pattern systems
- Supports other content

**Best For:** Background treatment for any industry, artisan brands, print-heritage brands

---

### User-Generated Content
Community-sourced, authentic imagery from real customers.

**Characteristics:**
- Authentic, unpolished
- Social proof built-in
- Variable quality (intentionally)
- Community feeling
- Instagram/social native

**Best For:** DTC brands, restaurants, travel, community-driven products

---

### AI-Generated Imagery
Synthetic visuals created through generative AI.

**Characteristics:**
- Ranges from photorealistic to surreal
- Scalable and customizable
- Emerging aesthetic category
- Can feel uncanny if misused
- Ethical considerations

**Best For:** Conceptual visuals, placeholder/development, surreal aesthetics, budget constraints

**Caution:** Authenticity concerns; disclose when appropriate; avoid for "real people" representation

---

### Video / Motion Content
Moving image as primary visual content.

**Characteristics:**
- Hero videos, background loops
- Higher engagement
- Storytelling capability
- Performance considerations
- Sound design opportunities

**Sub-styles:**
- Cinematic / brand films
- Product demos
- Ambient loops (silent backgrounds)
- Talking head / testimonial
- Animation / motion graphics

**Best For:** Luxury, hospitality, entertainment, complex products needing demonstration

---

### Imagery × Tone Mapping

| Tone | Recommended Imagery |
|------|---------------------|
| Luxury | Editorial Photography, Cinematic Video |
| Corporate | Studio Photography, Iconography |
| Friendly | Lifestyle Photography, Illustrated |
| Bold/Edgy | Editorial Photography, Abstract |
| Technical | Data Visualization, Iconography, Abstract |
| Organic | Lifestyle Photography, Texture, Hand-drawn Illustration |
| Playful | Illustrated, Lifestyle, User-Generated |

### Imagery × Industry Mapping

| Industry | Primary Imagery | Secondary |
|----------|-----------------|-----------|
| Fashion/Luxury | Editorial Photography | Video |
| Tech/SaaS | Abstract, Illustrated | Iconography, Product |
| Healthcare | Lifestyle Photography | Illustrated (for concepts) |
| Finance | Data Visualization | Studio, Iconography |
| Food/Restaurant | Lifestyle, Studio (food) | User-Generated |
| Real Estate | Lifestyle, Studio (property) | Video tours |
| E-Commerce | Studio Product | Lifestyle (in-context) |
| Home Services | Lifestyle Photography | Illustrated (process) |

---

## Named Styles Reference

### How Named Styles Map to Dimensions

| Named Style | Layout | Depth | Color | Tone | Era | Motion | Touch | Type | Imagery |
|-------------|--------|-------|-------|------|-----|--------|-------|------|---------|
| **Neo-Brutalism** | Anti-Grid | Flat/Brutal | High Contrast | Bold | Contemporary | Static/Micro | Technical | Display, Monospace | Abstract, Iconography |
| **Glassmorphism** | Any | Glass | Light or Dark | Premium | Futuristic | Micro | Polished | Geometric Sans | Abstract, Gradient |
| **Neumorphism** | Any | Neumorphic | Light (mono) | Premium | Contemporary | Micro | Polished | Rounded Sans | Iconography |
| **Frutiger Aero** | Classic Grid | Skeuomorphism | Light/Vibrant | Friendly | 2004-2013 | Micro | Polished | Humanist Sans | Lifestyle, Nature |
| **Y2K Futurism** | Broken Grid | Skeuomorphism | Vibrant | Playful | Y2K | Kinetic | Polished | Geometric Sans | Abstract, 3D |
| **Dark Minimalism** | Single Column | Flat | Dark | Minimal | Contemporary | Micro | Polished | Neo-Grotesque | Studio, Abstract |
| **Quiet Luxury** | Editorial | Light Skeu | Light/Muted | Luxury | Timeless | Micro | Polished | High-Contrast Serif | Editorial Photo |
| **Luxe Noir Editorial** | Editorial | Light Skeu | Dark | Luxury | Timeless | Cinematic | Polished | High-Contrast Serif | Editorial Photo |
| **Bento Shield** | Bento Grid | Light Skeu | Light | Friendly | Contemporary | Micro | Human Scribble | Humanist Sans | Illustrated |
| **Technical Mono** | Classic Grid | Flat | Dark | Technical | Futuristic | Static | Technical | Monospace | Data Viz, Iconography |
| **Human Scribble** | Any | Flat/Light | Muted | Friendly | Contemporary | Micro | Scribble | Humanist Sans, Script | Illustrated, Lifestyle |
| **Creative Process** | Anti-Grid | Flat | Muted | Playful | Contemporary | Micro | Creative | Display, Handwritten | Collage, Texture |
| **Cinematic Minimalism** | Full-Bleed | Light Skeu | Dark | Luxury | Timeless | Cinematic | Polished | Neo-Grotesque | Video, Editorial |

---

### Named Style Deep Dives

#### Neo-Brutalism (Neubrutalism)

**Recipe:**
```
Layout:    Anti-Grid or Broken Grid
Depth:     Flat with thick borders (2-4px)
Color:     High Contrast (black + white + single accent)
Tone:      Bold / Edgy
Era:       Contemporary
Motion:    Static or hard-cut transitions
Touch:     Technical / Raw
Type:      Display / Monospace
Imagery:   Abstract / Iconography
```

**Signature Elements:**
- No rounded corners (0px border-radius)
- Thick black borders
- No shadows (or harsh, offset shadows)
- High contrast colors
- Oversized typography
- Exposed structure
- Anti-polish aesthetic

---

#### Glassmorphism

**Recipe:**
```
Layout:    Any (often Card Play or Bento)
Depth:     Glass (backdrop-filter: blur)
Color:     Any (needs vibrant background)
Tone:      Premium / Futuristic
Era:       Contemporary / Futuristic
Motion:    Micro-interactions
Touch:     Polished
Type:      Geometric Sans
Imagery:   Abstract / Gradient backgrounds
```

**Signature Elements:**
- Semi-transparent backgrounds (rgba with 0.1-0.3 alpha)
- Background blur (8-20px)
- Subtle light borders
- Vibrant backgrounds showing through
- Layered depth

---

#### Dark Minimalism

**Recipe:**
```
Layout:    Single Column or Editorial
Depth:     Flat or Light Skeuomorphism
Color:     Dark / Noir
Tone:      Minimal
Era:       Contemporary
Motion:    Micro-interactions
Touch:     Polished
Type:      Neo-Grotesque
Imagery:   Studio Photography / Abstract
```

**Signature Elements:**
- Black or charcoal backgrounds
- Minimal elements, maximum impact
- Single accent color
- Clean typography (often sans-serif)
- Strategic use of whitespace
- Reduced eye strain for extended viewing

---

#### Quiet Luxury

**Recipe:**
```
Layout:    Editorial or Single Column
Depth:     Light Skeuomorphism
Color:     Light / Muted
Tone:      Luxury
Era:       Timeless
Motion:    Micro-interactions (subtle)
Touch:     Polished
Type:      High-Contrast Serif
Imagery:   Editorial Photography
```

**Signature Elements:**
- High-contrast serif typography
- Generous whitespace
- Muted, neutral color palette
- Restraint over ornamentation
- Quality imagery
- Subtle, refined details

---

## Style Recipes

### Template Format

```
[NAME]:
├── Layout:     [structure choice]
├── Depth:      [morphism choice]
├── Color:      [palette direction]
├── Tone:       [positioning]
├── Era:        [temporal reference]
├── Motion:     [interaction style]
├── Touch:      [polish level]
├── Type:       [typography style]
└── Imagery:    [visual content style]
```

### Example Recipes

**Fashion E-Commerce:**
```
Layout:     Editorial + Masonry (product grid)
Depth:      Light Skeuomorphism
Color:      Light or Dark (brand dependent)
Tone:       Luxury or Premium
Era:        Timeless
Motion:     Micro-interactions + Parallax
Touch:      Polished
Type:       High-Contrast Serif (headlines) + Geometric Sans (body)
Imagery:    Editorial Photography + Studio Product
```

**SaaS Dashboard:**
```
Layout:     Bento Grid
Depth:      Flat or Glassmorphism
Color:      Light with Dark option
Tone:       Technical + Premium
Era:        Contemporary
Motion:     Micro-interactions
Touch:      Polished
Type:       Neo-Grotesque or Humanist Sans
Imagery:    Iconography + Data Visualization
```

**Creative Agency:**
```
Layout:     Anti-Grid or Editorial
Depth:      Light Skeuomorphism or Flat
Color:      High Contrast or Vibrant
Tone:       Bold
Era:        Contemporary
Motion:     Kinetic Typography + Immersive
Touch:      Polished or Creative
Type:       Display (headlines) + Neo-Grotesque (body)
Imagery:    Editorial Photography + Video
```

**Artisan Food Brand:**
```
Layout:     Editorial or Single Column
Depth:      Light Skeuomorphism
Color:      Muted / Earthy
Tone:       Organic + Friendly
Era:        Timeless or 70s Vintage
Motion:     Micro-interactions
Touch:      Human Scribble or Organic
Type:       Traditional Serif + Humanist Sans
Imagery:    Lifestyle Photography + Texture
```

**Tech Startup:**
```
Layout:     Bento Grid
Depth:      Glassmorphism or Flat
Color:      Dark + Neon accent
Tone:       Technical + Bold
Era:        Futuristic
Motion:     Micro-interactions + Parallax
Touch:      Polished
Type:       Geometric Sans
Imagery:    Abstract + Illustrated
```

**Wellness Brand:**
```
Layout:     Single Column or Editorial
Depth:      Light Skeuomorphism
Color:      Muted / Pastel
Tone:       Organic + Friendly
Era:        Contemporary
Motion:     Micro-interactions (gentle)
Touch:      Organic
Type:       Humanist Sans + Script accents
Imagery:    Lifestyle Photography
```

**Local Service Business:**
```
Layout:     Bento Grid
Depth:      Light Skeuomorphism
Color:      Light + Brand accent
Tone:       Friendly + Premium
Era:        Contemporary
Motion:     Micro-interactions
Touch:      Human Scribble (accents)
Type:       Humanist Sans
Imagery:    Lifestyle Photography + Illustrated (process)
```

---

## Industry Fit Guide

### By Industry: Recommended Combinations

| Industry | Layout | Depth | Color | Tone | Type | Imagery | Avoid |
|----------|--------|-------|-------|------|------|---------|-------|
| **Fashion/Luxury** | Editorial | Light Skeu | Dark or Light | Luxury | High-Contrast Serif | Editorial Photo | Playful, Cluttered |
| **Tech/SaaS** | Bento Grid | Flat/Glass | Light+Dark | Technical | Neo-Grotesque | Abstract, Icons | Vintage, Ornate |
| **Healthcare** | Classic Grid | Light Skeu | Light | Friendly | Humanist Sans | Lifestyle | Dark, Bold, Edgy |
| **Finance** | Classic Grid | Flat | Light (blue) | Corporate | Neo-Grotesque | Data Viz, Studio | Playful, Grunge |
| **Food/Restaurant** | Editorial | Light Skeu | Muted | Organic/Friendly | Traditional Serif | Lifestyle, Food | Technical, Cold |
| **Real Estate** | Bento/Split | Light Skeu | Light | Premium | Geometric Sans | Property, Lifestyle | Playful, Loud |
| **Creative Agency** | Anti-Grid | Any | High Contrast | Bold | Display | Editorial, Video | Corporate, Boring |
| **E-Commerce** | Bento/Masonry | Light Skeu | Light | Premium/Friendly | Humanist Sans | Studio Product | Cluttered |
| **Home Services** | Bento Grid | Light Skeu | Light | Friendly | Humanist Sans | Lifestyle | Dark, Luxury |
| **Non-Profit** | Single Column | Flat | Muted | Friendly | Humanist Sans | Lifestyle | Luxury, Cold |
| **Legal** | Classic Grid | Flat | Light | Corporate | Traditional Serif | Studio, Icons | Playful, Edgy |
| **Beauty/Wellness** | Editorial | Light Skeu | Pastel/Muted | Friendly | Humanist Sans | Lifestyle | Technical, Dark |

### Styles to Avoid by Industry

| Industry | Avoid These Combinations | Why |
|----------|--------------------------|-----|
| **Healthcare** | Dark Noir, Neo-Brutalism, Edgy | Feels cold, clinical, unsafe |
| **Children's Products** | Dark, Luxury, Technical | Wrong emotional register |
| **Budget/Value Brands** | Luxury, Editorial | Contradicts positioning |
| **Home Services** | Luxury Noir, Maximalist | Too aspirational, overwhelming |
| **Family Businesses** | Dark, Cold, Technical | Lacks warmth and approachability |
| **Legal/Finance** | Playful, Grunge, Anti-Grid | Undermines trust and credibility |

---

## Combining Dimensions

### Compatibility Matrix

Some dimension choices naturally complement each other while others conflict.

#### High Compatibility Pairings

| Combination | Why It Works |
|-------------|--------------|
| Editorial + Luxury + High-Contrast Serif | All emphasize typography and restraint |
| Dark + Luxury + Editorial Photography | Sophistication reinforces across dimensions |
| Bento Grid + Friendly + Humanist Sans | Organization and warmth align |
| Light Skeuomorphism + Friendly + Lifestyle | Tactile warmth supports human connection |
| Glassmorphism + Futuristic + Abstract | Forward-thinking across visual language |
| Human Scribble + Friendly + Illustrated | Imperfection creates approachability |
| Flat + Technical + Monospace + Data Viz | Clean precision supports expertise |
| Anti-Grid + Bold + Display | All challenge conventions together |

#### Low Compatibility Pairings

| Combination | Why It Conflicts |
|-------------|------------------|
| Neo-Brutalism + Luxury + High-Contrast Serif | Raw aesthetic contradicts refinement |
| Neumorphism + High Contrast | Neumorphism requires low contrast |
| Dark + Playful + Rounded Sans | Darkness dampens energy (exceptions exist) |
| Human Scribble + Corporate + Neo-Grotesque | Imperfection undermines professionalism |
| Glassmorphism + Vintage + Traditional Serif | Technology aesthetic vs. nostalgia |
| Technical + Organic + Script | Precision vs. natural imperfection |

### The Spectrum Approach

Most successful designs don't sit at extremes but find positions along spectrums:

```
MINIMAL ←―――――――――――――――――――――――――――――――――→ MAXIMAL
LIGHT ←―――――――――――――――――――――――――――――――――――→ DARK
POLISHED ←―――――――――――――――――――――――――――――――→ RAW
STRUCTURED ←―――――――――――――――――――――――――――――→ CHAOTIC
COLD ←―――――――――――――――――――――――――――――――――――――→ WARM
TIMELESS ←―――――――――――――――――――――――――――――――→ TRENDY
```

---

## Quick Reference Card

### Dimension Summary

| # | Dimension | Key Options |
|---|-----------|-------------|
| 1 | **Layout** | Editorial, Bento, Card Play, Classic, Anti-Grid, Single Column, Masonry, Full-Bleed, Split, Scrollytelling |
| 2 | **Depth** | Flat, Skeuomorphism, Light Skeu, Neumorphism, Glassmorphism, Claymorphism, Brutalist |
| 3 | **Color** | Light, Dark/Noir, Muted, Vibrant, Monochrome, High Contrast, Pastel, Neon |
| 4 | **Tone** | Luxury, Premium, Corporate, Playful, Friendly, Bold, Minimal, Maximalist, Technical, Organic |
| 5 | **Era** | Contemporary, Futuristic, Y2K, Frutiger Aero, 90s Web, 80s Retro, 70s Vintage, Mid-Century, Victorian, Timeless |
| 6 | **Motion** | Static, Micro-interactions, Parallax, Kinetic Type, Scrollytelling, Immersive 3D, Cinematic, Playful |
| 7 | **Touch** | Polished, Human Scribble, Organic, Creative Process, Technical, Grunge |
| 8 | **Type** | High-Contrast Serif, Traditional Serif, Slab Serif, Geometric Sans, Humanist Sans, Neo-Grotesque, Display, Rounded Sans, Monospace, Script |
| 9 | **Imagery** | Lifestyle, Editorial, Studio/Product, Abstract, Illustrated, Iconography, Data Viz, Texture, UGC, AI-Generated, Video |

### Formula

Any design aesthetic can be described as:

```
[LAYOUT] + [DEPTH] + [COLOR] + [TONE] + [ERA] + [MOTION] + [TOUCH] + [TYPE] + [IMAGERY]
```

### Term Quick-Find

| Term | Lives In | Category |
|------|----------|----------|
| Luxe / Luxury | TONE | High-end positioning |
| Noir / Dark | COLOR | Dark backgrounds |
| Editorial | LAYOUT | Magazine-inspired |
| Bento | LAYOUT | Modular grid |
| Brutalism | DEPTH + TONE | Raw structure + Bold |
| Glassmorphism | DEPTH | Frosted glass |
| Minimalism | TONE | Restraint philosophy |
| Retro | ERA | Historical reference |
| Scribble | TOUCH | Hand-drawn imperfection |
| Serif | TYPE | Traditional letterforms |
| Sans-Serif | TYPE | Clean letterforms |
| Lifestyle | IMAGERY | Contextual photography |
| Abstract | IMAGERY | Non-representational |

---

## Extending This Framework

This taxonomy is designed to be extended. When you encounter or create a new named style, dimension option, or industry category, use the validation questions and checklists below to ensure consistency.

---

### Validation Questions

Before adding new content, ask these questions to ensure quality and prevent clutter.

**For New Named Styles:**
- [ ] Is this distinct from existing named styles, or is it a minor variation?
- [ ] Can I clearly define it across all 9 dimensions?
- [ ] Does it have recognizable, consistent signature elements?
- [ ] Is it appearing across multiple sources/sites, or is it one designer's experiment?
- [ ] Will this still be relevant in 12-18 months, or is it a micro-trend?

**For New Dimension Options:**
- [ ] Does this genuinely not fit any existing option in the dimension?
- [ ] Is the difference meaningful enough to affect design decisions?
- [ ] Can I write clear characteristics that distinguish it from adjacent options?
- [ ] Is there industry adoption, or is this purely theoretical?

**For New Industries:**
- [ ] Is this industry distinct enough to warrant its own recommendations?
- [ ] Are the design needs meaningfully different from existing industries?
- [ ] Do I have enough knowledge to recommend combinations AND what to avoid?

**If you answer "no" to two or more questions, consider:**
- Adding it as a sub-style or variant of an existing option instead
- Waiting to see if it gains traction before formalizing
- Noting it in a "Watch List" rather than the main document

---

### Cross-Reference Checklist

When adding new content, update all relevant sections to keep the document consistent.

**Adding a New Named Style:**
- [ ] Add row to **Named Styles Reference** table (all 9 dimensions)
- [ ] Add **Deep Dive** section (optional, for significant styles)
- [ ] Check **Style Recipes** — add example recipe if style is significant
- [ ] Check **Industry Fit Guide** — does it fit any industry recommendations?
- [ ] Check **Compatibility Matrix** — any notable pairings or conflicts?
- [ ] Check **Term Quick-Find** — add entry for major styles
- [ ] Update **Changelog** with version bump and description

**Adding a New Dimension Option:**
- [ ] Add entry to the appropriate **Dimension section** (name, characteristics, best for)
- [ ] Update **Quick Reference Card** → Dimension Summary table
- [ ] Check **Named Styles Reference** — do any existing styles use this option?
- [ ] Check **Industry Fit Guide** — is it recommended or avoided for any industry?
- [ ] Check **Compatibility Matrix** — high or low compatibility pairings?
- [ ] Check **Term Quick-Find** — add entry for significant terms
- [ ] **If adding a Typography option:** Update **Typography × Tone Mapping** table
- [ ] **If adding an Imagery option:** Update **Imagery × Tone Mapping** table
- [ ] **If it creates a new spectrum endpoint:** Update **The Spectrum Approach**
- [ ] Update **Changelog**

**Adding a New Industry:**
- [ ] Add row to **Industry Fit Guide** → Recommended Combinations table
- [ ] Add row to **Styles to Avoid by Industry** table (if applicable)
- [ ] Check **Imagery × Industry Mapping** — add row if relevant
- [ ] Check **Style Recipes** — add industry-specific recipe if significant
- [ ] Update **Changelog**

---

### Quick Locations Reference

| Content Type | Sections to Update |
|--------------|-------------------|
| Named Style | Named Styles Reference, Deep Dives, Style Recipes, Industry Fit, Compatibility Matrix, Term Quick-Find |
| Dimension Option | Dimension section, Quick Reference Card, Named Styles, Industry Fit, Compatibility Matrix, Term Quick-Find, Mapping Tables (if Type/Imagery), Spectrum Approach |
| Industry | Industry Fit Guide (both tables), Imagery × Industry Mapping, Style Recipes |

---

### Template for New Named Style

```
#### [Style Name]

**Recipe:**
Layout:    [choice]
Depth:     [choice]
Color:     [choice]
Tone:      [choice]
Era:       [choice]
Motion:    [choice]
Touch:     [choice]
Type:      [choice]
Imagery:   [choice]

**Signature Elements:**
- [Element 1]
- [Element 2]
- [Element 3]
```

---

### Template for New Dimension Option

```
### [Option Name]
[One-sentence description of what this option is.]

**Characteristics:**
- [Characteristic 1]
- [Characteristic 2]
- [Characteristic 3]
- [Characteristic 4]
- [Characteristic 5]

**Best For:** [Industries, use cases, or contexts where this works well]

**Caution:** [Optional — any accessibility, performance, or appropriateness concerns]
```

---

### Template for New Industry

```
| **[Industry]** | [Layout] | [Depth] | [Color] | [Tone] | [Type] | [Imagery] | [What to Avoid] |
```

And for Styles to Avoid:
```
| **[Industry]** | [Combinations to avoid] | [Why it doesn't work] |
```

---

## Changelog

- **v2.1** (January 2026): Enhanced "Extending This Framework" section with Validation Questions, comprehensive Cross-Reference Checklists, Quick Locations Reference, and templates for new dimension options and industries
- **v2.0** (January 2026): Added Dimension 8 (Typography) and Dimension 9 (Imagery & Visual Content); renamed to Design DNA; updated all tables and recipes to include new dimensions
- **v1.0** (January 2026): Initial release with seven-dimension framework

---

*End of Document*
