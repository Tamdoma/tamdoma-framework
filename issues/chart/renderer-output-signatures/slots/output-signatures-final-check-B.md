# Slot B: final-shape defects

## F1. The EMPTY_SHA256 exception preserves the freshness defect for existing records

Item 2 excludes `chrome` whenever a package record contains EMPTY_SHA256. Existing package records were deliberately written with that value even when chrome.json existed. Consequently, changing their nav labels or not-found copy will remain undetected on every freshness check until some independent action rebuilds the site. This is a persistent exemption, not merely avoiding a one-time migration failure. It also cannot distinguish the old placeholder from an actual missing-file hash.

This conflicts with the split's unqualified claim that the host leaf fixes current-version nav-label staleness. Remove the exception and accept the one-time rebuild, or explicitly narrow the criterion to records written after a rebuild and state that existing records remain exempt until then. The renderer leaf must not rely on this exception as proof that changes to its authored 404 invalidate an existing build.

**Evidence:** primary code, inspected 2026-10-29. `.claude/skills/_shared/libraries/build-record.ts`, `currentBuildInputHashes` assigns EMPTY_SHA256 to package `chrome`; `hashFileBytes` also returns it for missing files; `staleBuildInputs` compares stored/current slots. `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`, `packageNav` and `renderSitePackage`, already consume chrome labels. The defect follows from the proposed exclusion applied to those existing record values.

## F2. A licence path's parent segment is not a family identifier

Item 1's added licence repair must not derive the output family scope from only the `licence_path` parent segment. The manifest permits multiple notices in one directory, such as `fonts/Inter-LICENSE` and `fonts/Lora-LICENSE`. Both would become `fonts-LICENSE` under the proposed example and the second would still overwrite the first. The repository's committed package already uses `fonts/OFL.txt`, so the parent-as-family assumption does not hold even for the existing layout.

Specify a deterministic collision-free mapping from the complete declared licence path, such as preserving that relative path, rather than the parent-segment example. Identical references to the same source notice can share an output. Dist and both preview destinations must use the same mapping.

**Evidence:** primary code and fixture, inspected 2026-10-29. `.claude/skills/_shared/libraries/site-design.ts`, `parseFont` accepts a nonblank `licence_path` independently of `family`, and `declaredFiles` tracks the full paths. `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`, `copyPackageFonts`, currently flattens paths with `path.basename`, causing the original collision. `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/manifest.json` declares family `Inter` with `licence_path: "fonts/OFL.txt"`.
