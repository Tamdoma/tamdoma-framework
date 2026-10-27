# Brief: accent-safe-slugs

## What

Satellite sitemap slugs fold accented letters to their base letter before the existing ASCII rule, so "Arōe Health" draws `aroe-health` instead of `ar-e-health`. One slug function, exported from `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts`, serves every slug and the new-site id in `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` and the city part of `geoKey`. generate-sitemap.ts keeps no slug function of its own.

## Why

Any non-ASCII letter becomes a dash today, so names with é, ō, ñ or ü get split public URLs. Operators hand-rename those pages, and the renamed disk sitemap then disagrees with the fit preview, which halts the predeploy dilutor swap with `PLAN_FIT_STALE` (Tamdoma/tamdoma-framework#402). Folding accents at draw time removes the need for the rename.

## Done-criteria

1. A sitemap drawn for a provider named "Arōe Health" has the provider_review slug `aroe-health`. Service city, topic and geo scope names containing é, ñ or ü fold to their base letters the same way.
2. `geoKey` for a city with an accented letter returns the folded city slug, and generate-sitemap.ts and `geoKey` produce their slugs from the one exported function.
3. Names made only of ASCII characters draw exactly the slugs, site ids and geo keys they drew before this change.
4. A letter with no Unicode decomposition (ø, ß, ł) still becomes a separator as today, so "Søren Clinic" draws `s-ren-clinic`. (A,B)
