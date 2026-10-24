# Merged notes: design-profiles

Sources: [map-A](map-A.md) (A's position), [B](design-profiles-B.md), [C](design-profiles-C.md).

## Q1 design source
- 1a profiles as renderer data, recorded per site, frozen (A,B,C). Reason: only option keeping deterministic rebuild, freeze and Q16 (A,B,C). Cost: authoring and proving a real pool; tokens schema grows and every tokens.yaml consumer moves together (C); profile data alone is not finished design until real content renders well (B).
- 1b rejected (A,B,C): per-site launches forever; a recorded model spec becomes 1a with an unreviewed author (C); `site-dist.ts:699-715` regenerates tokens and would overwrite an upstream file (B).
- 1c rejected (A,B,C): fail with no repair strands the gate.

## Q2 fonts
- 2a bundled OFL woff2 (A,B,C). Precedent `favicon-marks/draw.ts` font with license and sha (B,C). Preload only a face used above the fold (B). Cost: bytes, licensing, subset coverage, swap reflow on headers and pinned offsets (A,B,C).
- 2b rejected (A,B,C): differs per visitor OS while captures run on one OS; stacks can collapse two profiles into one default sans (C).
- Evidence: web.dev Optimize web fonts (B, read 2026-10-21); OFL webfonts and reserved names (B).
- Storage (A): the favicon font is read from `.claude/shared/favicon-marks/fonts/` at build and checked by sha, not copied into `renderers/<v>/`. Copying a font pool into every frozen version (17M across 25 versions today) multiplies bytes per freeze. A: append-only shared font store referenced by file and sha from profile data. C: fonts inside the closure so a pinned version carries its own files.

## Q3 spread
- 3a distinct profile per site (A,B,C). 3b is vacuous: the pair pre-pass already prevents both-shared pairs, so 3b allows one profile everywhere (B,C).
- Pool size: `package.size` enum 5/10/15 (C); B 16 for one spare. Extend `package-pool-size.test.ts` to the profile pool (C). Rotate by network seed like variant pairs (C). Recorded holders, including offline sites, reserve first (B,C). Profiles append-only per renderer line; unknown recorded profile on upgrade halts (C).
- Repair: `VariantAssignment` names exactly five slots; profile changes need writer, parser, reviewer and repair consumer updated together (B).

## Pitfalls with removal
- Profile never reaches CSS: per-profile fixture asserting computed font, spacing and radius equal the profile (B,C).
- Filler profiles: per-profile acceptance captures at 360 and 1440 on representative pages, reviewed when the profile enters the pool (B,C).
- `theme_mode: both`: each profile declares supported modes, unsupported pairing halts (C).
- Subset misses glyphs: choose a documented range checked against real content and names (B).
- Font bytes: subset, two weights per family, one preload, first-paint check (A,B,C).

## Open questions raised
- Palette source: does a profile replace persona-derived colour or sit beside it (C)?
- Who accepts the pool as finished before enforcement (B)?
- Weights per family budget (C).

## Where slots differ
- Font storage: A shared sha-referenced store; C inside each closure.
- Pool size 15 (C) vs 16 (B).
