# Design: pinned-package-check

## Binding decisions, verbatim

From issues/chart/site-package-check/forks/pinned-acceptance.md, Taken:

A's pick under full autopilot, 2026-11-04, not operator words.

- 1a. Reason: one resolver shared with the build (systems thinking); a flag moves the bug to the caller. Rejected 1b.
- 2c. The save check keeps every live check and also runs the resolved renderer's frozen bundle in `prepare` mode on a byte copy of the site root (excluding `06-images` and `07-build`, never hardlinks), with `stagePersonasFor` applied to the copy, and fails with the bundle's SITE_PACKAGE_* (or other halt) message naming the version and where it came from (upgrade file, build record or default). It runs for every resolved version, including the current one (B F4). Resolution failures (malformed upgrade file, version below `PACKAGE_MIN_RENDERER`, untested runtime) print a violation line naming version and source, never fall back to live rules. The real site root is never written. Decided by signpost 4a: the pin decides acceptance and nothing that passes today starts passing. Accepted cost (B F1, F2): on old pins some packages their own renderer would accept are still refused by live rules, and for profiles missing name, email or message no form passes both, so the check reports the pin conflict at save time and repinning stays the operator's step. Rejected 2a (every older pin red at each freeze, forcing full rebuilds), 2b (needs build inputs the save check lacks and drops live-only rules, widening what passes), 2d (decays every freeze). B's standing preference: full render for 404 coverage; recorded, not taken.
- 3a. Reason: removing over adding; auto-repin changes what network-build renders and belongs to the design round. Rejected 3b.

Corrections after the combined check (A's, 2026-11-04): resolution failures name source and failure, version when available; a floor gate (SITE_PACKAGE_VERSION_UNSUPPORTED) for any resolved version below `PACKAGE_MIN_RENDERER` before any bundle runs; one exported prepare runner added to render-sites.ts; the current renderer must be frozen before the check runs.

Signposts carried (issues/chart/site-package-check/forks/signposts.md, Taken): 2a reading-layer fix; 4a the pin decides and a fix never widens what passes; 5a frozen renderer bundles are never edited, framework code and framework fixtures only, never client `.spec`.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation here: a bug fix, so criterion 1 fails on the base and passes after; proofs run the real `check-site-design.ts` CLI and the real frozen bundles on temporary site roots in the existing check-site-design tests; the bundle subprocess is the product's own path (no new machinery); no model or outside call.

## Leaf architecture

Owned surfaces:
- `.claude/skills/_shared/scripts/check-site-design.ts`: version resolution, the scratch byte copy (excluding `06-images` and `07-build`), `stagePersonasFor` on the copy, the frozen `prepare` run through `versionDirFor` and the new prepare runner, the floor gate before any bundle runs, mapping halts and resolution failures to violation lines, cleanup of the copy;
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts`: one exported prepare runner (request `mode: "prepare"`, the same stderr halt parsing as `runFrozenBundle`) (C);
- the existing check-site-design test files and fixtures where the proof cases land, chosen by the plan (fixtures with an upgrade file or build record must not leak into `package-output-signatures.test.ts` sig-c3).

Consumers of the changed state: the site-design unit's final gate (`site-design.md`) and design-prep repair loops call this check and read its exit code and violation lines; their contract (exit 0 silent, violation lines on failure) stays. `resolveRendererVersion`, `versionDirFor` and `stagePersonasFor` are reused unchanged; running the current version's bundle requires `renderers/<RENDERER_VERSION>/` frozen with the running Bun listed, so a version bump and its freeze land together (design-instructions, package-output-signatures and run-fixture-network all run this check) (C); their preconditions (bundle present, runtime tested, persona adapted) are exactly what criterion 4 maps to violation lines.

Exclusions: no edit to any frozen bundle; no auto-repin on save; photo-gate.ts live `prepareSiteDist` (recorded only); the 404 page and live page-emitter parity for old pins (B's preference, not taken).

Measured by C (2026-11-04): one prepare run takes about 40-55 ms on the fixture site; no bundle 1.12.0-1.15.0 reads `00-network`.
