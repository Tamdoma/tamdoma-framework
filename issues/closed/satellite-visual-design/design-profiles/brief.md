# Brief: design-profiles

## What

Each satellite site renders with its own complete design profile, held by `dev-render-satellite` as data and frozen with the renderer.

1. A profile pool of at least 16 profiles. Each profile sets the font pair, type scale, spacing, radius, border and shadow style, surface rhythm, and section, card and hero treatment, and declares its supported theme modes. Profiles use the existing semantic colour roles. The persona seed keeps picking colours with today's contrast solver.
2. Fonts are OFL woff2 files inside each frozen renderer closure, taken from pinned `@fontsource/*` devDependencies, with licence and sha recorded. Subset, `font-display: swap`, one preloaded above-the-fold face, regular and bold to start, and only the faces a site's profile uses are emitted.
3. Each site records one profile beside its variant slots. Every site in a network gets a different profile, rotated by network seed. Recorded holders, including offline sites, reserve first. Profiles are append-only per renderer line. An unknown recorded profile halts on upgrade. Exhaustion halts loudly, like `VARIANT_SPREAD_EXHAUSTED`. An unsupported profile and theme-mode pairing halts.
4. Tokens and CSS (`tokens-css.ts`, `templates/styles.ts`) consume the profile in place of the fixed `system-ui` stack and fixed spacing and radius.
5. A pool check refuses a profile that matches another profile on every visual axis.
6. A new frozen renderer version holds the change.

Blocked by `phone-chrome-fit`: this leaf consumes its wrapping header, reachable toggle, phone header measurements and pinned-offset behaviour, applies every profile without regressing them and re-measures pinned offsets with each profile's fonts (B).

## Why

Tamdoma/tamdoma-framework#344: every site uses `font-family: system-ui, sans-serif` (`styles.ts`) and a fixed stylesheet where only colour tokens change, so sites look plain and alike even when their module ids differ. `generateSatelliteTokens` emits empty font families and `tokens-css.ts` reads colours only.

## Done-criteria

1. Every profile, rendered on the fixture site at 360 and 1440 in each theme mode it declares, has computed heading and body font family, spacing and radius equal to the profile's values, with its font files loaded from the site's own dist.
2. A fresh network of the largest package size gets a different profile on every site, the same seed gives the same profiles, and a re-run keeps every recorded holder's profile, including offline sites.
3. Assignment halts loudly when the pool cannot cover the network, when a site's recorded profile is unknown to the target renderer version, and when a profile does not support the site's theme mode.
4. Each built site's dist holds only the font files its profile uses, each with its licence and recorded sha, with `font-display: swap` and exactly one preload. The subset renders every glyph in the fixture business names and content.
5. A profile that matches another on every visual axis is refused by the pool check.
6. The implementation report shows each profile at 360 and 1440 and a contact sheet of one fixture network.
7. With every profile, the phone header and menu outcomes of `phone-chrome-fit` hold at 320, 360 and 390, and pinned offsets match the measured header height (B).
8. The change ships as a new frozen renderer version. Sites recorded on older versions render byte-identical.
